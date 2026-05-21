from sqlalchemy import Column, Integer, String, DateTime, JSON
from database import Base
import datetime

class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    upload_time = Column(DateTime, default=datetime.datetime.utcnow)
    file_count = Column(Integer, default=0)
    total_size = Column(Integer, default=0)
    detected_languages = Column(JSON, default=list)

class ProjectFile(Base):
    __tablename__ = "project_files"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String, index=True)
    file_path = Column(String, index=True)
    extension = Column(String)
    size = Column(Integer)
    language = Column(String)
    content_preview = Column(String)

class AnalysisReport(Base):
    __tablename__ = "analysis_reports"

    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, index=True)
    report_type = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    overall_score = Column(Integer)
    summary = Column(String)
    report_json = Column(JSON)

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, index=True)
    role = Column(String) # 'user' or 'assistant'
    content = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    sources_json = Column(JSON, default=list)

class Task(Base):
    __tablename__ = "tasks"

    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, index=True)
    title = Column(String)
    description = Column(String)
    priority = Column(String) # 'critical', 'high', 'medium', 'low'
    status = Column(String, default="todo") # 'todo', 'in_progress', 'done'
    related_file = Column(String, nullable=True)
    source = Column(String) # 'code_review', 'security_scan', 'manual'
    suggested_fix = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, index=True)
    workflow_name = Column(String)
    status = Column(String, default="pending") # 'pending', 'running', 'completed', 'failed'
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    result_json = Column(JSON, nullable=True)
    error_message = Column(String, nullable=True)

class AppSettings(Base):
    __tablename__ = "app_settings"
    
    key = Column(String, primary_key=True, index=True)
    value = Column(String)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
