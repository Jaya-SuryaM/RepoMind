from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
from routers import projects, dashboard, settings
import schemas
from services.ollama_client import check_ollama_health

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RepoMind API",
    description="Backend API for RepoMind AI Code Intelligence Platform",
    version="1.0.0"
)

# Configure CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router)
app.include_router(dashboard.router)
app.include_router(settings.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to RepoMind API"}

@app.get("/health/ollama", response_model=schemas.OllamaHealth)
def get_ollama_health(db: Session = Depends(get_db)):
    return check_ollama_health(db)
