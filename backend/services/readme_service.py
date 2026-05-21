import os
import uuid
import logging
import datetime
from sqlalchemy.orm import Session
from models import ProjectFile, AnalysisReport
from services.ollama_client import ask_ollama

logger = logging.getLogger(__name__)

README_MODEL = "llama3.2:1b"
MAX_CHARS_PER_FILE = 2000
MAX_TOTAL_CONTEXT = 15000

IMPORTANT_FILES_FOR_README = {
    "readme.md", "package.json", "requirements.txt", "main.py", 
    "app.py", "routes", "services", "models", "page.tsx", "layout.tsx"
}

def is_important_for_readme(file_path: str) -> bool:
    path_lower = file_path.lower()
    for imp in IMPORTANT_FILES_FOR_README:
        if imp in path_lower:
            return True
    return False

from services.settings_service import get_settings

def generate_readme(project_id: str, db: Session) -> dict:
    files = db.query(ProjectFile).filter(ProjectFile.project_id == project_id).all()
    if not files:
        raise ValueError("No files found for this project.")
        
    # 1. Select files
    selected_files = []
    for f in files:
        if is_important_for_readme(f.file_path):
            selected_files.append(f)
            
    # If not enough important files, take some random ones to give context
    if len(selected_files) < 3:
        for f in files:
            if f not in selected_files:
                selected_files.append(f)
            if len(selected_files) >= 5:
                break
                
    # 2. Build context
    project_dir = os.path.join(os.path.dirname(__file__), "..", "storage", "projects", project_id)
    context_parts = []
    total_chars = 0
    
    for f in selected_files:
        if total_chars >= MAX_TOTAL_CONTEXT:
            break
            
        full_path = os.path.join(project_dir, f.file_path)
        if not os.path.exists(full_path):
            continue
            
        try:
            with open(full_path, "r", encoding="utf-8") as file_obj:
                content = file_obj.read(MAX_CHARS_PER_FILE)
                
            file_context = f"--- FILE: {f.file_path} ---\n{content}\n"
            context_parts.append(file_context)
            total_chars += len(file_context)
        except Exception:
            pass
            
    code_context = "\n".join(context_parts)
    
    # 3. Formulate Prompt
    system_prompt = (
        "You are an expert technical writer and AI assistant. Your task is to generate a professional, comprehensive README.md file for the provided codebase.\n"
        "Include the following sections:\n"
        "- Project Title (infer from package.json, requirements, or filenames)\n"
        "- Overview (what the project does)\n"
        "- Features\n"
        "- Tech Stack\n"
        "- Folder Structure (a brief outline)\n"
        "- Installation Steps\n"
        "- Usage\n"
        "- API Endpoints (if any are detected)\n"
        "Output ONLY the raw Markdown content. Do not include extra conversational text."
    )
    
    user_prompt = f"Here is the context of the codebase:\n\n{code_context}\n\nPlease generate the README.md."
    
    settings = get_settings(db)
    readme_model = settings.get("readme_model")
    base_url = settings.get("ollama_base_url")
    timeout = settings.get("review_timeout", 300)

    # 4. Call Ollama
    logger.info(f"Generating README for project {project_id} using {readme_model}")
    readme_markdown = ask_ollama(prompt=user_prompt, system=system_prompt, model=readme_model, timeout=timeout, base_url=base_url)
    
    # Clean output
    readme_markdown = readme_markdown.strip()
    if readme_markdown.startswith("```markdown"):
        readme_markdown = readme_markdown[11:]
    if readme_markdown.startswith("```"):
        readme_markdown = readme_markdown[3:]
    if readme_markdown.endswith("```"):
        readme_markdown = readme_markdown[:-3]
    readme_markdown = readme_markdown.strip()
    
    # 5. Save to AnalysisReport
    report_id = str(uuid.uuid4())
    report = AnalysisReport(
        id=report_id,
        project_id=project_id,
        report_type="readme",
        created_at=datetime.datetime.utcnow(),
        overall_score=100,
        summary="Generated README successfully.",
        report_json={
            "readme_content": readme_markdown,
            "model": readme_model
        }
    )
    db.add(report)
    db.commit()
    
    return {
        "readme": readme_markdown,
        "model": readme_model,
        "report_id": report_id
    }
