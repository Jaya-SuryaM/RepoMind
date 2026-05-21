import os
from sqlalchemy.orm import Session
from models import Project, ProjectFile

IGNORED_DIRS = {'node_modules', '.git', 'dist', 'build', '__pycache__', 'venv', '.next'}
SUPPORTED_EXTENSIONS = {
    '.py': 'Python',
    '.js': 'JavaScript',
    '.jsx': 'React',
    '.ts': 'TypeScript',
    '.tsx': 'React TS',
    '.java': 'Java',
    '.html': 'HTML',
    '.css': 'CSS',
    '.json': 'JSON',
    '.md': 'Markdown'
}

def index_project(project_id: str, extract_dir: str, db: Session):
    total_size = 0
    file_count = 0
    languages = set()

    for root, dirs, files in os.walk(extract_dir):
        # Ignore specified directories
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]

        for file in files:
            file_path = os.path.join(root, file)
            rel_path = os.path.relpath(file_path, extract_dir)
            ext = os.path.splitext(file)[1].lower()

            if ext in SUPPORTED_EXTENSIONS:
                size = os.path.getsize(file_path)
                total_size += size
                file_count += 1
                lang = SUPPORTED_EXTENSIONS[ext]
                languages.add(lang)

                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        content_preview = f.read(500) # Read first 500 chars as preview
                except Exception:
                    content_preview = ""

                db_file = ProjectFile(
                    project_id=project_id,
                    file_path=rel_path.replace("\\", "/"),
                    extension=ext,
                    size=size,
                    language=lang,
                    content_preview=content_preview
                )
                db.add(db_file)
    
    db.commit()
    return {
        "file_count": file_count,
        "total_size": total_size,
        "detected_languages": list(languages)
    }

def get_project_tree(project_id: str, db: Session):
    files = db.query(ProjectFile).filter(ProjectFile.project_id == project_id).all()
    
    # Simple nested dictionary tree construction
    tree = {"name": "root", "type": "folder", "path": "", "children": []}
    
    for f in files:
        parts = f.file_path.split("/")
        current_level = tree["children"]
        current_path = ""
        
        for i, part in enumerate(parts):
            current_path = f"{current_path}/{part}" if current_path else part
            
            # Is it the file (last part)?
            if i == len(parts) - 1:
                current_level.append({
                    "name": part,
                    "type": "file",
                    "path": current_path,
                    "size": f.size,
                    "language": f.language
                })
            else:
                # Is it a folder?
                folder_node = next((item for item in current_level if item["name"] == part and item["type"] == "folder"), None)
                if not folder_node:
                    folder_node = {
                        "name": part,
                        "type": "folder",
                        "path": current_path,
                        "children": []
                    }
                    current_level.append(folder_node)
                current_level = folder_node["children"]
                
    return tree["children"]
