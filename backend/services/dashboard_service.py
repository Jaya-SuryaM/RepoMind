from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from models import Project, ProjectFile, Task, AnalysisReport, WorkflowRun

def get_dashboard_metrics(db: Session) -> dict:
    total_projects = db.query(Project).count()
    total_files = db.query(ProjectFile).count()
    total_tasks = db.query(Task).count()
    completed_tasks = db.query(Task).filter(Task.status == "done").count()
    critical_tasks = db.query(Task).filter(Task.priority == "critical").count()
    
    # Latest Security Risk
    latest_security = db.query(AnalysisReport).filter(
        AnalysisReport.report_type == "security_scan"
    ).order_by(desc(AnalysisReport.created_at)).first()
    
    latest_security_risk = "N/A"
    if latest_security and latest_security.report_json:
        # Check overall risk
        latest_security_risk = latest_security.report_json.get("overall_risk", "N/A")

    # Latest Code Review Score
    latest_code_review = db.query(AnalysisReport).filter(
        AnalysisReport.report_type == "code_review"
    ).order_by(desc(AnalysisReport.created_at)).first()
    
    latest_code_review_score = "N/A"
    if latest_code_review:
        latest_code_review_score = f"{latest_code_review.overall_score}/100"

    # Latest Workflow Status
    latest_workflow = db.query(WorkflowRun).order_by(desc(WorkflowRun.started_at)).first()
    latest_workflow_status = latest_workflow.status if latest_workflow else "N/A"

    # Recent 5 Projects
    recent_projects = db.query(Project).order_by(desc(Project.upload_time)).limit(5).all()

    # Language distribution
    lang_dist_query = db.query(
        ProjectFile.language, func.count(ProjectFile.id)
    ).group_by(ProjectFile.language).all()
    
    language_distribution = {lang if lang else "unknown": count for lang, count in lang_dist_query}

    return {
        "total_projects": total_projects,
        "total_files": total_files,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "critical_tasks": critical_tasks,
        "latest_security_risk": str(latest_security_risk).title() if latest_security_risk != "N/A" else "N/A",
        "latest_code_review_score": latest_code_review_score,
        "latest_workflow_status": str(latest_workflow_status).title() if latest_workflow_status != "N/A" else "N/A",
        "recent_projects": recent_projects,
        "language_distribution": language_distribution
    }
