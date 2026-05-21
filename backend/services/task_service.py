import uuid
import datetime
import logging
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import Task, AnalysisReport
from schemas import TaskCreate, TaskUpdate

logger = logging.getLogger(__name__)

def create_task(project_id: str, task_data: TaskCreate, db: Session) -> Task:
    task_id = str(uuid.uuid4())
    db_task = Task(
        id=task_id,
        project_id=project_id,
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        status=task_data.status,
        related_file=task_data.related_file,
        source=task_data.source,
        suggested_fix=task_data.suggested_fix,
        created_at=datetime.datetime.utcnow(),
        updated_at=datetime.datetime.utcnow()
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def get_project_tasks(project_id: str, db: Session) -> list[Task]:
    return db.query(Task).filter(Task.project_id == project_id).order_by(desc(Task.created_at)).all()

def update_task(project_id: str, task_id: str, task_data: TaskUpdate, db: Session) -> Task:
    db_task = db.query(Task).filter(Task.id == task_id, Task.project_id == project_id).first()
    if not db_task:
        raise ValueError("Task not found")
        
    update_data = task_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
        
    db_task.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(db_task)
    return db_task

def delete_task(project_id: str, task_id: str, db: Session):
    db_task = db.query(Task).filter(Task.id == task_id, Task.project_id == project_id).first()
    if not db_task:
        raise ValueError("Task not found")
        
    db.delete(db_task)
    db.commit()

def generate_tasks_from_reports(project_id: str, db: Session) -> dict:
    # Get latest code_review
    code_review = db.query(AnalysisReport).filter(
        AnalysisReport.project_id == project_id, 
        AnalysisReport.report_type == "code_review"
    ).order_by(desc(AnalysisReport.created_at)).first()
    
    # Get latest security_scan
    security_scan = db.query(AnalysisReport).filter(
        AnalysisReport.project_id == project_id, 
        AnalysisReport.report_type == "security_scan"
    ).order_by(desc(AnalysisReport.created_at)).first()
    
    code_review_count = db.query(AnalysisReport).filter(
        AnalysisReport.project_id == project_id, 
        AnalysisReport.report_type == "code_review"
    ).count()

    security_scan_count = db.query(AnalysisReport).filter(
        AnalysisReport.project_id == project_id, 
        AnalysisReport.report_type == "security_scan"
    ).count()

    logger.info(f"Task Generation for project {project_id}")
    logger.info(f"Code Review reports found: {code_review_count}")
    logger.info(f"Security Scan reports found: {security_scan_count}")

    if not code_review and not security_scan:
        return {
            "created": 0,
            "message": "No reports found. Run AI Code Review or Security Scan first."
        }
        
    existing_tasks = db.query(Task).filter(Task.project_id == project_id).all()
    
    def is_duplicate(title, file_path):
        for t in existing_tasks:
            if t.title == title and t.related_file == file_path:
                return True
        return False

    new_tasks = []
    duplicates_skipped = 0
    
    # Process Security Scan
    if security_scan and security_scan.report_json:
        report = security_scan.report_json
        all_issues = []
        all_issues.extend(report.get("critical_issues", []))
        all_issues.extend(report.get("medium_issues", []))
        all_issues.extend(report.get("low_issues", []))
        
        for issue in all_issues:
            severity = issue.get("severity", "low").lower()
            if severity in ["critical", "high"]:
                priority = "critical"
            elif severity == "medium":
                priority = "high"
            else:
                priority = "low"
                
            title = f"Security: {issue.get('type', 'Vulnerability')} in {issue.get('file_path')}"
            file_path = issue.get('file_path')
            
            if not is_duplicate(title, file_path):
                desc_text = f"Line {issue.get('line', 'N/A')}: {issue.get('issue')}\nEvidence: {issue.get('evidence')}"
                task_data = TaskCreate(
                    title=title,
                    description=desc_text,
                    priority=priority,
                    status="todo",
                    related_file=file_path,
                    source="security_scan",
                    suggested_fix=issue.get('suggested_fix')
                )
                new_tasks.append(create_task(project_id, task_data, db))
                existing_tasks.append(new_tasks[-1])
            else:
                duplicates_skipped += 1

    # Process Code Review
    if code_review and code_review.report_json:
        report = code_review.report_json
        for file_review in report.get("file_reviews", []):
            for issue in file_review.get("issues", []):
                severity = issue.get("severity", "low").lower()
                if severity == "critical":
                    priority = "high"
                elif severity == "medium":
                    priority = "medium"
                else:
                    priority = "low"
                    
                title = f"Code Review: Fix {issue.get('type', 'issue')} in {file_review.get('file_path')}"
                file_path = file_review.get('file_path')
                
                if not is_duplicate(title, file_path):
                    desc_text = f"Line {issue.get('line', 'N/A')}: {issue.get('description')}"
                    task_data = TaskCreate(
                        title=title,
                        description=desc_text,
                        priority=priority,
                        status="todo",
                        related_file=file_path,
                        source="code_review",
                        suggested_fix=None
                    )
                    new_tasks.append(create_task(project_id, task_data, db))
                    existing_tasks.append(new_tasks[-1])
                else:
                    duplicates_skipped += 1
                    
        for rec_task in report.get("recommended_tasks", []):
            title = f"Recommended Task: {rec_task[:50]}..."
            if not is_duplicate(title, None):
                task_data = TaskCreate(
                    title=title,
                    description=rec_task,
                    priority="medium",
                    status="todo",
                    related_file=None,
                    source="code_review",
                    suggested_fix=None
                )
                new_tasks.append(create_task(project_id, task_data, db))
                existing_tasks.append(new_tasks[-1])
            else:
                duplicates_skipped += 1

    logger.info(f"Tasks created: {len(new_tasks)}")
    logger.info(f"Duplicates skipped: {duplicates_skipped}")

    if len(new_tasks) == 0 and duplicates_skipped > 0:
        return {
            "created": 0,
            "duplicates_skipped": duplicates_skipped,
            "message": "No new tasks created because matching tasks already exist."
        }
    
    msg = f"Successfully created {len(new_tasks)} tasks."
    if duplicates_skipped > 0:
        msg += f" Skipped {duplicates_skipped} duplicates."
        
    return {
        "created": len(new_tasks),
        "duplicates_skipped": duplicates_skipped,
        "message": msg
    }
