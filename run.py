import subprocess
import urllib.request
import urllib.error
import time
import os
import sys
import webbrowser
import signal
import atexit

processes = {
    "ollama": None,
    "backend": None,
    "frontend": None
}

def is_ollama_running():
    try:
        req = urllib.request.Request("http://127.0.0.1:11434/api/tags")
        with urllib.request.urlopen(req, timeout=2) as response:
            return response.getcode() == 200
    except (urllib.error.URLError, Exception):
        return False

def wait_for_service(url, name, timeout=60):
    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=2) as response:
                if response.getcode() == 200:
                    return True
        except Exception:
            pass
        time.sleep(1)
    return False

def kill_process_tree(pid):
    try:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], 
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, 
                       creationflags=subprocess.CREATE_NO_WINDOW)
    except Exception:
        pass

def cleanup():
    print("\nStopping services...")
    if processes["frontend"]:
        kill_process_tree(processes["frontend"].pid)
    if processes["backend"]:
        kill_process_tree(processes["backend"].pid)
    if processes["ollama"]:
        kill_process_tree(processes["ollama"].pid)

def signal_handler(sig, frame):
    sys.exit(0)

def main():
    print("\nStarting RepoMind...")
    
    # Catch Ctrl+C to stop cleanly
    signal.signal(signal.SIGINT, signal_handler)
    atexit.register(cleanup)
    
    root_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 1. Check Ollama
    print("Checking Ollama...")
    if is_ollama_running():
        print("Ollama is already running.")
    else:
        print("Starting Ollama...")
        try:
            processes["ollama"] = subprocess.Popen(
                ["ollama", "serve"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NO_WINDOW
            )
            time.sleep(2)
        except FileNotFoundError:
            print("[!] Ollama not found in PATH. Please install Ollama.")
            sys.exit(1)
            
    # 2. Start Backend
    print("Starting backend...")
    backend_dir = os.path.join(root_dir, "backend")
    python_exe = os.path.join(backend_dir, "venv", "Scripts", "python.exe")
    if not os.path.exists(python_exe):
        print("[!] Backend virtual environment not found.")
        sys.exit(1)
        
    processes["backend"] = subprocess.Popen(
        [python_exe, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=backend_dir,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW
    )
    
    # 3. Start Frontend
    print("Starting frontend...")
    frontend_dir = os.path.join(root_dir, "frontend")
    
    # On Windows, npm is a .cmd script
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    processes["frontend"] = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=frontend_dir,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW
    )
    
    # 4. Wait
    backend_ready = wait_for_service("http://127.0.0.1:8000/docs", "backend", timeout=30)
    frontend_ready = wait_for_service("http://localhost:3000/dashboard", "frontend", timeout=30)
    
    if not backend_ready:
        print("[!] Backend failed to start.")
    if not frontend_ready:
        print("[!] Frontend failed to start.")
        
    # 5. Open browser
    print("Opening browser...")
    webbrowser.open("http://localhost:3000/dashboard")
    
    # 6. Keep alive
    print("\nRepoMind is running.")
    print("Press Ctrl+C to stop.")
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass

if __name__ == "__main__":
    main()
