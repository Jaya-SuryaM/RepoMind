import os
import uuid
import logging
from sqlalchemy.orm import Session
from models import ProjectFile, ChatMessage
from services.ollama_client import ask_ollama

logger = logging.getLogger(__name__)

CHAT_MODEL = "llama3.2:1b"

MAX_FILES_FOR_CHAT = 3
MAX_CHARS_PER_FILE = 1500
MAX_TOTAL_CONTEXT_CHARS = 5000

IMPORTANT_FILES = {
    "readme.md", "package.json", "requirements.txt", "main.py", 
    "app.py", "index.tsx", "page.tsx", "layout.tsx",
    "routes", "controllers", "services", "models"
}

def is_important(file_path: str) -> bool:
    path_lower = file_path.lower()
    for imp in IMPORTANT_FILES:
        if imp in path_lower:
            return True
    return False

def extract_keywords(question: str) -> list[str]:
    # Simple stop-word filtering and tokenization
    stop_words = {"what", "is", "the", "a", "an", "how", "where", "why", "do", "does", "this", "project", "in", "of", "and", "to", "for", "with"}
    words = question.lower().replace("?", "").replace(".", "").replace(",", "").split()
    keywords = [w for w in words if w not in stop_words and len(w) > 2]
    return keywords

def search_relevant_files(project_id: str, question: str, db: Session) -> list[ProjectFile]:
    files = db.query(ProjectFile).filter(ProjectFile.project_id == project_id).all()
    if not files:
        return []

    keywords = extract_keywords(question)
    
    # Score files
    scored_files = []
    for f in files:
        score = 0
        path_lower = f.file_path.lower()
        content_preview = f.content_preview.lower() if f.content_preview else ""
        
        if is_important(f.file_path):
            score += 10
            
        for kw in keywords:
            if kw in path_lower:
                score += 5
            if kw in content_preview:
                score += 2
                
        if score > 0 or is_important(f.file_path):
            scored_files.append((score, f))
            
    # Sort by score descending
    scored_files.sort(key=lambda x: x[0], reverse=True)
    
    return [f for score, f in scored_files][:MAX_FILES_FOR_CHAT]

def build_code_context(files: list[ProjectFile], project_id: str) -> str:
    project_dir = os.path.join(os.path.dirname(__file__), "..", "storage", "projects", project_id)
    
    context_parts = []
    total_chars = 0
    
    for f in files:
        if total_chars >= MAX_TOTAL_CONTEXT_CHARS:
            break
            
        full_path = os.path.join(project_dir, f.file_path)
        if not os.path.exists(full_path):
            continue
            
        try:
            with open(full_path, "r", encoding="utf-8") as file_obj:
                content = file_obj.read(MAX_CHARS_PER_FILE)
                
            file_context = f"--- FILE: {f.file_path} ---\n{content}\n"
            if len(content) == MAX_CHARS_PER_FILE:
                file_context += "... (truncated) ...\n"
                
            context_parts.append(file_context)
            total_chars += len(file_context)
        except Exception as e:
            logger.error(f"Error reading {f.file_path} for chat context: {e}")
            
    return "\n".join(context_parts)

from services.settings_service import get_settings

def chat_with_codebase(project_id: str, question: str, db: Session) -> dict:
    # 1. Search for relevant files
    relevant_files = search_relevant_files(project_id, question, db)
    sources = [f.file_path for f in relevant_files]
    
    # 2. Build context
    code_context = build_code_context(relevant_files, project_id)
    
    # 3. Formulate Prompt
    system_prompt = (
        "You are RepoMind, an AI codebase assistant.\n"
        "Answer concisely. Do not use large file contents, use only short snippets.\n"
        "Answer only using the provided code context.\n"
        "If the answer is not present in the context, say the project does not provide enough information.\n"
        "Mention relevant file paths when useful.\n"
        "Explain clearly and professionally.\n"
    )
    
    user_prompt = f"Code Context:\n{code_context}\n\nQuestion: {question}"
    
    settings = get_settings(db)
    chat_model = settings.get("chat_model")
    base_url = settings.get("ollama_base_url")
    timeout = settings.get("chat_timeout")

    # 4. Call Ollama
    answer = ask_ollama(prompt=user_prompt, system=system_prompt, model=chat_model, timeout=timeout, base_url=base_url)
    
    # 5. Save to DB
    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        project_id=project_id,
        role="user",
        content=question,
        sources_json=[]
    )
    db.add(user_msg)
    
    assistant_msg = ChatMessage(
        id=str(uuid.uuid4()),
        project_id=project_id,
        role="assistant",
        content=answer,
        sources_json=sources
    )
    db.add(assistant_msg)
    db.commit()
    
    return {
        "answer": answer,
        "sources": sources,
        "model": chat_model
    }
