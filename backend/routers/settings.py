from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import schemas
from services.settings_service import get_settings, update_settings
import requests

router = APIRouter(
    prefix="/settings",
    tags=["settings"]
)

@router.get("", response_model=schemas.SettingsResponse)
def get_settings_endpoint(db: Session = Depends(get_db)):
    return get_settings(db)

@router.patch("", response_model=schemas.SettingsResponse)
def update_settings_endpoint(update_data: schemas.SettingsUpdate, db: Session = Depends(get_db)):
    try:
        return update_settings(db, update_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/ollama-models")
def get_ollama_models(db: Session = Depends(get_db)):
    settings = get_settings(db)
    base_url = settings.get("ollama_base_url", "http://127.0.0.1:11434")
    try:
        response = requests.get(f"{base_url}/api/tags", timeout=5)
        response.raise_for_status()
        data = response.json()
        models = [m.get("name") for m in data.get("models", []) if m.get("name")]
        return {"models": models}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch Ollama models: {str(e)}")
