import os
import zipfile
from fastapi import HTTPException
from pathlib import Path

def extract_project(zip_path: str, extract_to: str) -> None:
    """
    Safely extract a ZIP file to a specified directory, preventing path traversal.
    """
    if not os.path.exists(zip_path):
        raise HTTPException(status_code=404, detail="ZIP file not found")

    os.makedirs(extract_to, exist_ok=True)
    
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        # Prevent path traversal vulnerabilities
        for member in zip_ref.infolist():
            member_path = Path(member.filename)
            if member_path.is_absolute() or '..' in member_path.parts:
                raise HTTPException(status_code=400, detail="Invalid ZIP archive: Path traversal detected")
            
        zip_ref.extractall(extract_to)
