import logging
from sqlalchemy.orm import Session
from services.code_review_service import run_code_review
from services.security_scanner import run_security_scan
from services.readme_service import generate_readme
from services.task_service import generate_tasks_from_reports

logger = logging.getLogger(__name__)

def tool_code_review(project_id: str, db: Session) -> dict:
    logger.info(f"Running tool: code_review for project {project_id}")
    report = run_code_review(project_id, db)
    return {"status": "success", "report_id": report.id}

def tool_security_scan(project_id: str, db: Session) -> dict:
    logger.info(f"Running tool: security_scan for project {project_id}")
    report = run_security_scan(project_id, db)
    return {"status": "success", "report_id": report["report_id"], "risk": report["overall_risk"]}

def tool_generate_readme(project_id: str, db: Session) -> dict:
    logger.info(f"Running tool: generate_readme for project {project_id}")
    result = generate_readme(project_id, db)
    return {"status": "success", "report_id": result["report_id"]}

def tool_generate_tasks(project_id: str, db: Session) -> dict:
    logger.info(f"Running tool: generate_tasks for project {project_id}")
    tasks = generate_tasks_from_reports(project_id, db)
    return {"status": "success", "tasks_generated": len(tasks)}

# Registry mapping
TOOLS = {
    "code_review": tool_code_review,
    "security_scan": tool_security_scan,
    "generate_readme": tool_generate_readme,
    "generate_tasks": tool_generate_tasks,
}

def execute_tool(tool_name: str, project_id: str, db: Session) -> dict:
    if tool_name not in TOOLS:
        raise ValueError(f"Tool {tool_name} is not registered.")
    return TOOLS[tool_name](project_id, db)
