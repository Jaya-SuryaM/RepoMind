from sqlalchemy.orm import Session
import models
import schemas

DEFAULT_SETTINGS = {
    "chat_model": "llama3.2:1b",
    "readme_model": "llama3.2:1b",
    "code_review_model": "qwen2.5-coder:7b",
    "ollama_base_url": "http://127.0.0.1:11434",
    "chat_timeout": "180",
    "review_timeout": "240"
}

def get_settings(db: Session) -> dict:
    settings = db.query(models.AppSettings).all()
    result = DEFAULT_SETTINGS.copy()
    for s in settings:
        result[s.key] = s.value
    
    # Cast integers properly for the response
    return {
        "chat_model": result["chat_model"],
        "readme_model": result["readme_model"],
        "code_review_model": result["code_review_model"],
        "ollama_base_url": result["ollama_base_url"],
        "chat_timeout": int(result["chat_timeout"]),
        "review_timeout": int(result["review_timeout"])
    }

def update_settings(db: Session, update_data: schemas.SettingsUpdate):
    update_dict = update_data.model_dump(exclude_unset=True)
    
    for key, value in update_dict.items():
        if value is not None:
            setting = db.query(models.AppSettings).filter(models.AppSettings.key == key).first()
            if setting:
                setting.value = str(value)
            else:
                new_setting = models.AppSettings(key=key, value=str(value))
                db.add(new_setting)
                
    db.commit()
    return get_settings(db)
