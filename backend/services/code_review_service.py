import os
import json
import uuid
import logging
from sqlalchemy.orm import Session
from models import ProjectFile, AnalysisReport
from services.ollama_client import review_code, generate_project_review

logger = logging.getLogger(__name__)

# Max file size to consider for AI review (e.g. 30 KB to avoid context overflow)
MAX_FILE_SIZE_FOR_REVIEW = 30 * 1024 

def run_code_review(project_id: str, db: Session) -> dict:
    # 1. Fetch project files from DB
    files = db.query(ProjectFile).filter(ProjectFile.project_id == project_id).all()
    
    if not files:
        raise ValueError("No files found for this project.")
    
    # Storage dir
    project_dir = os.path.join(os.path.dirname(__file__), "..", "storage", "projects", project_id)
    
    # 2. Select important files
    selected_files = []
    for f in files:
        # Ignore unsupported or too large files
        if not f.language:
            continue
        if f.size > MAX_FILE_SIZE_FOR_REVIEW:
            continue
            
        selected_files.append(f)
        
        # In a real-world scenario, you might want to limit the total number of files 
        # sent to a local LLM to avoid endless processing. Let's cap at 10 files for this phase.
        if len(selected_files) >= 10:
            break
            
    if not selected_files:
        raise ValueError("No suitable files found for review. Files might be too large or unsupported.")
        
    from services.settings_service import get_settings
    settings = get_settings(db)
    review_model = settings.get("code_review_model")
    base_url = settings.get("ollama_base_url")
    timeout = settings.get("review_timeout", 240)

    # 3. Review each file
    file_reviews = []
    for f in selected_files:
        full_path = os.path.join(project_dir, f.file_path)
        try:
            with open(full_path, "r", encoding="utf-8") as file_obj:
                content = file_obj.read()
                
            logger.info(f"Reviewing {f.file_path} using {review_model}...")
            review = review_code(content, f.language, f.file_path, model=review_model, timeout=timeout, base_url=base_url)
            file_reviews.append(review)
        except Exception as e:
            logger.error(f"Error reading file {f.file_path}: {e}")
            
    # 4. Generate overall report
    project_report = generate_project_review(file_reviews)
    
    # 5. Save to DB
    report_id = str(uuid.uuid4())
    db_report = AnalysisReport(
        id=report_id,
        project_id=project_id,
        report_type="code_review",
        overall_score=project_report.get("overall_score", 0),
        summary=project_report.get("summary", ""),
        report_json=project_report
    )
    
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    
    return {
        "id": report_id,
        "project_id": db_report.project_id,
        "report_type": db_report.report_type,
        "created_at": db_report.created_at,
        "overall_score": db_report.overall_score,
        "summary": db_report.summary,
        "report_json": db_report.report_json
    }
