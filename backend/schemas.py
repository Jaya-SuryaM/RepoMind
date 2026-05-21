from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime

class ProjectBase(BaseModel):
    name: str

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: str
    upload_time: datetime
    file_count: int
    total_size: int
    detected_languages: List[str]

    class Config:
        from_attributes = True

class FileNode(BaseModel):
    name: str
    path: str
    type: str # "file" or "folder"
    size: Optional[int] = None
    language: Optional[str] = None
    children: Optional[List['FileNode']] = None
FileNode.model_rebuild()
class AnalysisReportResponse(BaseModel):
    id: str
    project_id: str
    report_type: str
    created_at: datetime
    overall_score: int
    summary: str
    report_json: Any

    class Config:
        from_attributes = True

class OllamaHealth(BaseModel):
    status: str
    model_available: bool
    message: str

class ChatRequest(BaseModel):
    question: str

class ChatMessageResponse(BaseModel):
    id: str
    project_id: str
    role: str
    content: str
    created_at: datetime
    sources_json: Any

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    answer: str
    sources: List[str]
    model: str

class ReadmeResponse(BaseModel):
    readme: str
    model: str
    report_id: str

class SecurityIssue(BaseModel):
    severity: str
    file_path: str
    line: int
    issue: str
    evidence: str
    suggested_fix: str

class SecurityScanResponse(BaseModel):
    overall_risk: str
    risk_score: int
    summary: str
    critical_issues: List[SecurityIssue]
    medium_issues: List[SecurityIssue]
    low_issues: List[SecurityIssue]
    report_id: str

class TaskCreate(BaseModel):
    title: str
    description: str
    priority: str
    status: Optional[str] = "todo"
    related_file: Optional[str] = None
    source: Optional[str] = "manual"
    suggested_fix: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    related_file: Optional[str] = None
    suggested_fix: Optional[str] = None

class TaskResponse(BaseModel):
    id: str
    project_id: str
    title: str
    description: str
    priority: str
    status: str
    related_file: Optional[str] = None
    source: str
    suggested_fix: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class WorkflowRequest(BaseModel):
    workflow_name: str

class WorkflowRunResponse(BaseModel):
    id: str
    project_id: str
    workflow_name: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    result_json: Any = None
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

class TaskGenerateResponse(BaseModel):
    created: int
    duplicates_skipped: Optional[int] = 0
    message: str

class DashboardMetricsResponse(BaseModel):
    total_projects: int
    total_files: int
    total_tasks: int
    completed_tasks: int
    critical_tasks: int
    latest_security_risk: str
    latest_code_review_score: str
    latest_workflow_status: str
    recent_projects: List[ProjectResponse]
    language_distribution: dict

class FullReportResponse(BaseModel):
    markdown: str

class SettingsResponse(BaseModel):
    chat_model: str
    readme_model: str
    code_review_model: str
    ollama_base_url: str
    chat_timeout: int
    review_timeout: int

class SettingsUpdate(BaseModel):
    chat_model: Optional[str] = None
    readme_model: Optional[str] = None
    code_review_model: Optional[str] = None
    ollama_base_url: Optional[str] = None
    chat_timeout: Optional[int] = None
    review_timeout: Optional[int] = None
