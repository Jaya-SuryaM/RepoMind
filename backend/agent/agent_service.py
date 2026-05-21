import uuid
import datetime
import logging
from sqlalchemy.orm import Session
from sqlalchemy import desc

from models import WorkflowRun
from agent.workflows import get_workflow_steps
from agent.tool_registry import execute_tool

logger = logging.getLogger(__name__)

def run_workflow_local(project_id: str, workflow_name: str, db: Session) -> WorkflowRun:
    """
    Local runner engine that sequentially executes tools based on the workflow definition.
    """
    try:
        steps = get_workflow_steps(workflow_name)
    except ValueError as e:
        raise ValueError(str(e))
        
    # Create WorkflowRun record
    run_id = str(uuid.uuid4())
    workflow_run = WorkflowRun(
        id=run_id,
        project_id=project_id,
        workflow_name=workflow_name,
        status="running",
        started_at=datetime.datetime.utcnow()
    )
    db.add(workflow_run)
    db.commit()
    db.refresh(workflow_run)
    
    results = {}
    try:
        for step in steps:
            logger.info(f"Workflow {workflow_name} ({run_id}) executing step: {step}")
            # In a true distributed async setup, these would be queued.
            step_result = execute_tool(step, project_id, db)
            results[step] = step_result
            
        workflow_run.status = "completed"
        workflow_run.result_json = results
        
    except Exception as e:
        logger.error(f"Workflow {workflow_name} ({run_id}) failed at step: {e}")
        workflow_run.status = "failed"
        workflow_run.error_message = str(e)
        
    finally:
        workflow_run.completed_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(workflow_run)
        
    return workflow_run


def run_with_hermes(workflow_name: str, project_id: str, db: Session) -> WorkflowRun:
    """
    Hermes Agent Workflow Orchestration Placeholder.
    
    TODO (Phase 6b): 
    - Instead of running 'run_workflow_local' synchronously, this function should:
      1. Trigger Hermes via CLI or its API (e.g., passing workflow instructions).
      2. Set WorkflowRun status to 'pending'.
      3. Return immediately so the UI isn't blocked.
      4. A webhook or background worker will later listen for Hermes to complete 
         and update the WorkflowRun status to 'completed'.
         
    For the MVP, we fallback to our synchronous local runner engine.
    """
    logger.info(f"Fallback to local runner for workflow: {workflow_name} via Hermes stub.")
    return run_workflow_local(project_id, workflow_name, db)


def get_project_workflows(project_id: str, db: Session) -> list[WorkflowRun]:
    return db.query(WorkflowRun).filter(WorkflowRun.project_id == project_id).order_by(desc(WorkflowRun.started_at)).all()

def get_workflow_run(project_id: str, run_id: str, db: Session) -> WorkflowRun:
    run = db.query(WorkflowRun).filter(WorkflowRun.id == run_id, WorkflowRun.project_id == project_id).first()
    if not run:
        raise ValueError("Workflow run not found")
    return run
