import requests
import json
import logging
from sqlalchemy.orm import Session
from services.settings_service import get_settings

logger = logging.getLogger(__name__)

def check_ollama_health(db: Session = None) -> dict:
    """Check if Ollama is running and the model is available."""
    settings = get_settings(db) if db else {"ollama_base_url": "http://127.0.0.1:11434", "chat_model": "llama3.2:1b"}
    base_url = settings.get("ollama_base_url")
    model = settings.get("chat_model")
    
    try:
        res = requests.get(f"{base_url}/api/tags", timeout=5)
        if res.status_code == 200:
            data = res.json()
            models = [m.get("name") for m in data.get("models", [])]
            if model in models or f"{model}:latest" in models:
                return {"status": "ok", "model_available": True, "message": "Ollama is running and model is ready."}
            else:
                return {"status": "warning", "model_available": False, "message": f"Ollama is running, but model '{model}' is missing."}
        return {"status": "error", "model_available": False, "message": f"Ollama returned status code {res.status_code}"}
    except requests.exceptions.RequestException as e:
        logger.error(f"Ollama connection error: {e}")
        return {"status": "error", "model_available": False, "message": f"Could not connect to Ollama at {base_url}"}

def ask_ollama(prompt: str, system: str = "", model: str = None, timeout: int = 180, base_url: str = "http://127.0.0.1:11434") -> str:
    """Send a generic prompt to Ollama."""
    url = f"{base_url}/api/generate"
    payload = {
        "model": model,
        "prompt": prompt,
        "system": system,
        "stream": False
    }
    
    try:
        res = requests.post(url, json=payload, timeout=timeout)
        res.raise_for_status()
        return res.json().get("response", "")
    except requests.exceptions.Timeout:
        logger.error(f"Ollama timeout after {timeout} seconds.")
        raise Exception(f"The local model took too long to respond ({timeout}s timeout).")
    except requests.exceptions.RequestException as e:
        logger.error(f"Error calling Ollama: {e}")
        raise Exception(f"Failed to communicate with Ollama: {e}")

def review_code(file_content: str, language: str, file_path: str, model: str = None, timeout: int = 180, base_url: str = "http://127.0.0.1:11434") -> dict:
    """Review a single file using Ollama."""
    system_prompt = (
        "You are an expert AI Code Reviewer. Analyze the provided code and identify bugs, bad practices, "
        "readability issues, performance problems, missing error handling, and security concerns. "
        "Return the result ONLY as a valid JSON object with the following schema:\n"
        "{\n"
        '  "file_path": "path/to/file",\n'
        '  "score": <0-100>,\n'
        '  "issues": [{"severity": "critical|medium|low", "type": "bug|security|performance|practice", "description": "...", "line": "..."}],\n'
        '  "suggestions": ["..."]\n'
        "}\n"
        "Do not include markdown code block formatting (like ```json), just return raw JSON."
    )
    
    user_prompt = f"File: {file_path}\nLanguage: {language}\n\nCode:\n{file_content}"
    
    try:
        response_text = ask_ollama(user_prompt, system_prompt, model=model, timeout=timeout, base_url=base_url)
        
        # Clean up potential markdown formatting if the model still adds it
        response_text = response_text.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
            
        return json.loads(response_text)
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse JSON from Ollama for {file_path}: {e}")
        return {
            "file_path": file_path,
            "score": 0,
            "issues": [{"severity": "critical", "type": "error", "description": f"AI failed to generate valid JSON format. Raw output: {response_text[:100]}..."}],
            "suggestions": []
        }
    except Exception as e:
        logger.error(f"Error during code review for {file_path}: {e}")
        return {
            "file_path": file_path,
            "score": 0,
            "issues": [{"severity": "critical", "type": "error", "description": str(e)}],
            "suggestions": []
        }

def generate_project_review(file_reviews: list) -> dict:
    """Aggregate individual file reviews into a project-level report."""
    if not file_reviews:
        return {
            "overall_score": 0,
            "summary": "No files were reviewed.",
            "critical_issues": [],
            "medium_issues": [],
            "low_issues": [],
            "file_reviews": [],
            "recommended_tasks": []
        }
        
    total_score = sum(r.get("score", 0) for r in file_reviews)
    overall_score = int(total_score / len(file_reviews))
    
    critical_issues = []
    medium_issues = []
    low_issues = []
    
    for review in file_reviews:
        for issue in review.get("issues", []):
            issue_with_path = {**issue, "file_path": review.get("file_path", "unknown")}
            severity = issue.get("severity", "low").lower()
            if severity == "critical":
                critical_issues.append(issue_with_path)
            elif severity == "medium":
                medium_issues.append(issue_with_path)
            else:
                low_issues.append(issue_with_path)
                
    summary = f"Project scored {overall_score}/100. Found {len(critical_issues)} critical issues, {len(medium_issues)} medium issues, and {len(low_issues)} low issues."
    
    # Generate overall recommended tasks based on the biggest issues
    recommended_tasks = []
    if critical_issues:
        recommended_tasks.append("Fix critical security and bug issues across the codebase.")
    if medium_issues:
        recommended_tasks.append("Address medium severity code smells and performance bottlenecks.")
    
    return {
        "overall_score": overall_score,
        "summary": summary,
        "critical_issues": critical_issues,
        "medium_issues": medium_issues,
        "low_issues": low_issues,
        "file_reviews": file_reviews,
        "recommended_tasks": recommended_tasks
    }
