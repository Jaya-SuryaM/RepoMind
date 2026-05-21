<div align="center">
  
# 🧠 RepoMind
**Local AI Code Intelligence Platform**

*Privacy-first code exploration, AI-driven reviews, documentation generation, and task orchestration.*

</div>

---

## 📖 Short Description
**RepoMind** is a privacy-first, fully local AI platform designed to give developers deep, actionable insights into their codebases without ever sending proprietary code to the cloud. By leveraging localized LLMs through **Ollama** and a **Hermes-ready orchestration** engine, RepoMind allows teams to upload codebases, explore files, run AI code reviews, chat interactively with repositories, generate comprehensive documentation, scan for security risks, and seamlessly convert findings into actionable development tasks. 

---

## ✨ Key Features
- **Privacy-First AI**: 100% local execution using Ollama. Your code never leaves your machine.
- **AI Code Review**: Automated deep dives into your codebase to flag bugs, performance bottlenecks, and bad practices.
- **Chat with Codebase**: A conversational interface to ask questions and instantly locate logic across hundreds of files.
- **Security Scanner**: Automated detection of vulnerabilities and hardcoded secrets.
- **Docs Generator**: One-click professional README generation based on repository context.
- **Task Planner**: Automatically convert code review and security findings into tracked, actionable development tasks.
- **Agent Workflows**: A foundational Hermes-ready orchestration pipeline for complex, multi-step AI tasks.
- **Unified Reports**: Generate and export consolidated Markdown reports summarizing all project findings.
- **Dynamic Model Routing**: Configure specific local models (e.g., LLaMA, Qwen) for different features via the dashboard settings.

---

## 🛠 Tech Stack
**Frontend:**
- [Next.js (App Router)](https://nextjs.org/)
- [React 19](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)

**Backend:**
- [FastAPI](https://fastapi.tiangolo.com/) (Python)
- [SQLAlchemy](https://www.sqlalchemy.org/) & SQLite (Local Database)
- [Ollama](https://ollama.ai/) (Local LLM Server)

**Orchestration / Extensibility:**
- Prepared for Hermes Agentic Workflows

---

## 📐 System Architecture

1. **Next.js Client**: Provides a sleek, dark-mode, glassmorphic UI.
2. **FastAPI Backend**: Handles project uploads, zipping/extracting, file indexing, and database persistence.
3. **Local DB (SQLite)**: Stores project metadata, file paths, chat histories, tasks, and settings.
4. **Ollama Integration**: The Python backend directly communicates with local Ollama instances to process prompts using specific models for specific jobs (e.g., Qwen 2.5 Coder for code review, LLaMA 3.2 for chat).

---

## 📸 Screenshots

![Dashboard](screenshots/dashboard.png)
![Upload Project](screenshots/upload-project.png)
![Codebase Explorer](screenshots/codebase-explorer.png)
![AI Code Review](screenshots/ai-code-review.png)
![Chat with Codebase](screenshots/chat-with-codebase.png)
![Docs Generator](screenshots/docs-generator.png)
![Security Scanner](screenshots/security-scanner.png)
![Task Planner](screenshots/task-planner.png)
![Reports](screenshots/reports.png)
![Agent Workflows](screenshots/agent-workflows.png)
![Settings](screenshots/settings.png)

---

## ⚙️ Setup Requirements
- **Node.js**: v18+ (for Next.js frontend)
- **Python**: v3.10+ (for FastAPI backend)
- **Ollama**: Installed and running locally ([Download here](https://ollama.com/download)).

---

## 📦 Installation Steps

1. **Clone the Repository**
   ```bash
   git clone https://github.com/yourusername/repomind.git
   cd repomind
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/Scripts/activate  # On Windows
   pip install -r requirements.txt
   cd ..
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Pull Required Ollama Models**
   Ensure Ollama is running, then execute:
   ```bash
   ollama run llama3.2:1b
   ollama run qwen2.5-coder:7b
   ```

---

## 🚀 How to Run

RepoMind comes with a streamlined, one-command launcher. From the project root, simply run:

```bash
python run.py
```

**What `run.py` does:**
1. Verifies Ollama is actively running (and starts it if necessary).
2. Activates the Python virtual environment and launches the FastAPI backend.
3. Starts the Next.js development server.
4. Automatically opens `http://localhost:3000/dashboard` in your default web browser.

*(If you prefer manual startup, use `start-repomind.bat` on Windows or start the frontend and backend in separate terminals).*

---

## 🧠 Ollama Models Used

RepoMind relies on local models. By default, the application is configured to use:
- **`llama3.2:1b`**: Fast, lightweight context processing used for conversational chat and README generation.
- **`qwen2.5-coder:7b`**: Powerful coding model utilized for in-depth AI Code Reviews and Security Scans.
- **`llama3.1:8b`** *(Optional)*: Recommended for higher-accuracy chat and workflow orchestration on machines with 16GB+ RAM.

*(Models can be reconfigured dynamically via the UI in **Settings**).*

---

## 🧩 Main Modules

- **Dashboard**: High-level metrics, active projects, and system health status.
- **Upload Project**: Securely upload `.zip` archives of codebases for local extraction and indexing.
- **Codebase Explorer**: Navigate the directory tree and view raw file contents within the browser.
- **AI Code Review**: Automated analysis scoring projects out of 100 with critical, medium, and low severity issue flagging.
- **Chat with Codebase**: RAG-style chat interface to question your localized repository.
- **Docs Generator**: Automated README creation.
- **Security Scanner**: Identifies hardcoded credentials, misconfigurations, and vulnerabilities.
- **Task Planner**: Kanban-style tracker that auto-generates tasks directly from Code Reviews and Security Scans.
- **Reports**: A unified view aggregating all AI insights into a single downloadable Markdown report.
- **Agent Workflows**: A dashboard for running autonomous, multi-step orchestration tasks (Hermes-ready).
- **Settings**: Complete configuration of Ollama connection URLs, timeouts, and specific model routing.

---

## 🔌 API Overview

The FastAPI backend operates on `http://localhost:8000`. Key endpoints include:

- `GET /projects` - Retrieve all uploaded projects
- `POST /projects/upload` - Upload and extract a `.zip` repository
- `GET /projects/{id}/files` - Retrieve the indexed directory tree
- `POST /projects/{id}/chat` - Submit a prompt against project context
- `POST /projects/{id}/review` - Trigger the AI Code Review service
- `GET /projects/{id}/full-report` - Generate aggregated Markdown project reports
- `GET /settings` - Retrieve configured Ollama models and connection details
- `GET /dashboard/metrics` - Fetch real-time system metrics

*(A fully interactive Swagger UI is available at `http://localhost:8000/docs` when the backend is running).*

---

## 📂 Folder Structure

```text
repomind/
├── run.py                 # Cross-platform one-click launcher
├── start-repomind.bat     # Windows batch launcher
├── backend/
│   ├── main.py            # FastAPI entry point
│   ├── models.py          # SQLAlchemy database schema
│   ├── schemas.py         # Pydantic validation schemas
│   ├── database.py        # SQLite engine configuration
│   ├── routers/           # API route controllers
│   ├── services/          # Business logic & Ollama client
│   ├── storage/           # Extracted project files (Local only)
│   └── repo_mind.db       # SQLite database
└── frontend/
    ├── src/
    │   ├── app/           # Next.js App Router pages
    │   ├── components/    # Reusable UI & Layout components
    │   └── lib/           # API fetch wrappers (api.ts)
    ├── tailwind.config.ts # Styling configuration
    └── package.json       # Node dependencies
```

---

## 🎥 Demo Flow

1. Open `localhost:3000/dashboard`.
2. Navigate to **Upload Project** and submit a `.zip` of any local codebase.
3. Head to **AI Code Review** and click *Run Review* to let `qwen2.5-coder:7b` analyze the code.
4. Go to **Task Planner** and click *Auto-Generate* to convert the review issues into actionable tickets.
5. Jump to **Chat with Codebase** to ask specific questions about the files flagged in the review.
6. Finally, visit **Reports** to download the comprehensive findings.

---

## 🔮 Future Improvements

- **Hermes Integration**: Fully activate the Agent Workflows to allow the AI to automatically write fixes and submit localized Pull Requests.
- **AST Parsing**: Move beyond basic keyword RAG to true Abstract Syntax Tree parsing for deeper semantic code understanding.
- **Git Integration**: Direct `.git` repository cloning instead of `.zip` uploads.
- **Vector Database**: Implement ChromaDB or Milvus for highly scalable embedding search on massive enterprise repositories.

---

## 📄 Resume Description

> **RepoMind - Local AI Code Intelligence Platform**
> Engineered a privacy-first, local-LLM orchestration platform using **Next.js, FastAPI, and Ollama**. Designed a robust RAG architecture allowing users to interactively chat with, document, and review full codebases entirely offline. Implemented automated task-generation pipelines bridging AI-detected security/performance vulnerabilities directly into actionable Kanban boards. Designed a sleek, responsive glassmorphic UI integrated with dynamic AI model routing and Hermes-ready orchestration frameworks.

---

## 📜 License

This project is open-source and available under the [MIT License](LICENSE).
