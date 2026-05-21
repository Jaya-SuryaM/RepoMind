# Define workflow sequences
WORKFLOWS = {
    "full_project_analysis": [
        "code_review",
        "security_scan",
        "generate_readme",
        "generate_tasks"
    ],
    "security_task_workflow": [
        "security_scan",
        "generate_tasks"
    ],
    "documentation_workflow": [
        "generate_readme"
    ]
}

def get_workflow_steps(workflow_name: str) -> list[str]:
    if workflow_name not in WORKFLOWS:
        raise ValueError(f"Workflow {workflow_name} not found.")
    return WORKFLOWS[workflow_name]
