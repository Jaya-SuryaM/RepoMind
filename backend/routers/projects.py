import uuid
import os
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
import shutil

from database import get_db
import models
import schemas
from services.zip_handler import extract_project
from services.project_indexer import index_project, get_project_tree
from services.ollama_client import check_ollama_health
from services.code_review_service import run_code_review

router = APIRouter(
    prefix="/projects",
    tags=["projects"]
)

STORAGE_DIR = os.path.join(os.path.dirname(__file__), "..", "storage", "projects")
os.makedirs(STORAGE_DIR, exist_ok=True)


@router.post("/upload", response_model=schemas.ProjectResponse)
async def upload_project(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.zip'):
        raise HTTPException(status_code=400, detail="Only .zip files are allowed")

    project_id = str(uuid.uuid4())
    project_dir = os.path.join(STORAGE_DIR, project_id)
    zip_path = os.path.join(STORAGE_DIR, f"{project_id}.zip")

    try:
        # Save zip
        with open(zip_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Extract safely
        extract_project(zip_path, project_dir)

        # Create DB entry
        project = models.Project(
            id=project_id,
            name=file.filename.replace('.zip', '')
        )
        db.add(project)
        db.commit()
        db.refresh(project)

        # Index project
        stats = index_project(project_id, project_dir, db)
        
        # Update project stats
        project.file_count = stats["file_count"]
        project.total_size = stats["total_size"]
        project.detected_languages = stats["detected_languages"]
        db.commit()
        db.refresh(project)

        # Clean up zip
        os.remove(zip_path)

        return project
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("", response_model=list[schemas.ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    return db.query(models.Project).all()

@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    try:
        db.query(models.ProjectFile).filter(models.ProjectFile.project_id == project_id).delete()
        db.query(models.AnalysisReport).filter(models.AnalysisReport.project_id == project_id).delete()
        db.query(models.ChatMessage).filter(models.ChatMessage.project_id == project_id).delete()
        db.query(models.Task).filter(models.Task.project_id == project_id).delete()
        db.query(models.WorkflowRun).filter(models.WorkflowRun.project_id == project_id).delete()
        
        db.delete(project)
        db.commit()
        
        project_dir = os.path.join(STORAGE_DIR, project_id)
        if os.path.exists(project_dir):
            shutil.rmtree(project_dir, ignore_errors=True)
            
        return {"detail": "Project deleted successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete project: {str(e)}")

@router.get("/{project_id}", response_model=schemas.ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.get("/{project_id}/files")
def get_files(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    files = db.query(models.ProjectFile).filter(models.ProjectFile.project_id == project_id).all()
    # Also fetch content for the explorer
    result = []
    project_dir = os.path.join(STORAGE_DIR, project_id)
    for f in files:
        full_path = os.path.join(project_dir, f.file_path)
        content = f.content_preview
        if os.path.exists(full_path):
             # Try to read full file if it's small, otherwise just preview
             if f.size < 500 * 1024:
                 try:
                     with open(full_path, "r", encoding="utf-8") as file_obj:
                         content = file_obj.read()
                 except:
                     pass
        result.append({
            "id": f.id,
            "file_path": f.file_path,
            "language": f.language,
            "size": f.size,
            "content": content
        })
    return result

@router.get("/{project_id}/tree")
def get_tree(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_tree(project_id, db)

@router.post("/{project_id}/review", response_model=schemas.AnalysisReportResponse)
def trigger_code_review(project_id: str, db: Session = Depends(get_db)):
    # Check if project exists
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    try:
        report = run_code_review(project_id, db)
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Review failed: {str(e)}")

@router.get("/{project_id}/reports", response_model=list[schemas.AnalysisReportResponse])
def get_reports(project_id: str, db: Session = Depends(get_db)):
    reports = db.query(models.AnalysisReport).filter(models.AnalysisReport.project_id == project_id).all()
    return reports

@router.get("/{project_id}/reports/{report_id}", response_model=schemas.AnalysisReportResponse)
def get_report(project_id: str, report_id: str, db: Session = Depends(get_db)):
    report = db.query(models.AnalysisReport).filter(
        models.AnalysisReport.project_id == project_id, 
        models.AnalysisReport.id == report_id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

from services.report_service import generate_full_project_report

@router.get("/{project_id}/full-report", response_model=schemas.FullReportResponse)
def get_full_report(project_id: str, db: Session = Depends(get_db)):
    try:
        markdown = generate_full_project_report(project_id, db)
        return {"markdown": markdown}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from services.code_chat_service import chat_with_codebase

@router.post("/{project_id}/chat", response_model=schemas.ChatResponse)
def post_chat(project_id: str, request: schemas.ChatRequest, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    try:
        response = chat_with_codebase(project_id, request.question, db)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{project_id}/chat/history", response_model=list[schemas.ChatMessageResponse])
def get_chat_history(project_id: str, db: Session = Depends(get_db)):
    messages = db.query(models.ChatMessage).filter(models.ChatMessage.project_id == project_id).order_by(models.ChatMessage.created_at.asc()).all()
    return messages

from services.readme_service import generate_readme

@router.post("/{project_id}/generate-readme", response_model=schemas.ReadmeResponse)
def post_generate_readme(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        response = generate_readme(project_id, db)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from services.security_scanner import run_security_scan

@router.post("/{project_id}/security-scan", response_model=schemas.SecurityScanResponse)
def post_security_scan(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        response = run_security_scan(project_id, db)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from services.task_service import create_task, get_project_tasks, update_task, delete_task, generate_tasks_from_reports

@router.get("/{project_id}/tasks", response_model=list[schemas.TaskResponse])
def get_tasks_endpoint(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_tasks(project_id, db)

@router.post("/{project_id}/tasks", response_model=schemas.TaskResponse)
def create_task_endpoint(project_id: str, task_data: schemas.TaskCreate, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return create_task(project_id, task_data, db)

@router.patch("/{project_id}/tasks/{task_id}", response_model=schemas.TaskResponse)
def update_task_endpoint(project_id: str, task_id: str, task_data: schemas.TaskUpdate, db: Session = Depends(get_db)):
    try:
        return update_task(project_id, task_id, task_data, db)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.delete("/{project_id}/tasks/{task_id}")
def delete_task_endpoint(project_id: str, task_id: str, db: Session = Depends(get_db)):
    try:
        delete_task(project_id, task_id, db)
        return {"detail": "Task deleted successfully"}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/{project_id}/tasks/generate", response_model=schemas.TaskGenerateResponse)
def generate_tasks_endpoint(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return generate_tasks_from_reports(project_id, db)

from agent.agent_service import run_with_hermes, get_project_workflows, get_workflow_run

@router.post("/{project_id}/workflows/{workflow_name}/run", response_model=schemas.WorkflowRunResponse)
def run_workflow_endpoint(project_id: str, workflow_name: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        return run_with_hermes(workflow_name, project_id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{project_id}/workflows", response_model=list[schemas.WorkflowRunResponse])
def get_workflows_endpoint(project_id: str, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_workflows(project_id, db)

@router.get("/{project_id}/workflows/{workflow_run_id}", response_model=schemas.WorkflowRunResponse)
def get_workflow_run_endpoint(project_id: str, workflow_run_id: str, db: Session = Depends(get_db)):
    try:
        return get_workflow_run(project_id, workflow_run_id, db)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
