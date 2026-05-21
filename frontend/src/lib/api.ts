const API_BASE = "http://localhost:8000"

export async function getProjects() {
  const res = await fetch(`${API_BASE}/projects`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch projects")
  return res.json()
}

export async function getProject(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch project")
  return res.json()
}

export async function deleteProject(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}`, { 
    method: 'DELETE',
    cache: 'no-store' 
  })
  if (!res.ok) throw new Error("Failed to delete project")
  return res.json()
}

export async function getProjectFiles(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/files`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch files")
  return res.json()
}

export async function checkOllamaHealth() {
  const res = await fetch(`${API_BASE}/health/ollama`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to check Ollama health")
  return res.json()
}

export async function runCodeReview(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/review`, { 
    method: 'POST',
    cache: 'no-store'
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.detail || "Failed to run review")
  }
  return res.json()
}

export async function getProjectReports(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/reports`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch reports")
  return res.json()
}

export async function getFullProjectReport(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/full-report`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch full report")
  return res.json()
}

export async function chatWithCodebase(projectId: string, question: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question })
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.detail || "Failed to chat with codebase")
  }
  return res.json()
}

export async function getChatHistory(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/chat/history`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch chat history")
  return res.json()
}

export async function generateReadme(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/generate-readme`, {
    method: 'POST',
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.detail || "Failed to generate README")
  }
  return res.json()
}

export async function runSecurityScan(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/security-scan`, {
    method: 'POST',
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.detail || "Failed to run security scan")
  }
  return res.json()
}

export async function getProjectTasks(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/tasks`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch tasks")
  return res.json()
}

export async function createTask(projectId: string, taskData: any) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData)
  })
  if (!res.ok) throw new Error("Failed to create task")
  return res.json()
}

export async function updateTask(projectId: string, taskId: string, taskData: any) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData)
  })
  if (!res.ok) throw new Error("Failed to update task")
  return res.json()
}

export async function deleteTask(projectId: string, taskId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/tasks/${taskId}`, {
    method: 'DELETE'
  })
  if (!res.ok) throw new Error("Failed to delete task")
  return res.json()
}

export async function generateTasksFromReports(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/tasks/generate`, {
    method: 'POST'
  })
  if (!res.ok) throw new Error("Failed to generate tasks")
  return res.json()
}

export async function runWorkflow(projectId: string, workflowName: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/workflows/${workflowName}/run`, {
    method: 'POST'
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.detail || "Failed to run workflow")
  }
  return res.json()
}

export async function getProjectWorkflows(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/workflows`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch workflows")
  return res.json()
}

export async function getWorkflowRun(projectId: string, workflowRunId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}/workflows/${workflowRunId}`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch workflow run")
  return res.json()
}

export async function getDashboardMetrics() {
  const res = await fetch(`${API_BASE}/dashboard/metrics`, { cache: 'no-store' })
  if (!res.ok) {
    let msg = "Failed to fetch dashboard metrics"
    try {
      const errData = await res.json()
      if (errData.detail) msg = errData.detail
    } catch (e) {}
    throw new Error(msg)
  }
  return res.json()
}

export async function getSettings() {
  const res = await fetch(`${API_BASE}/settings`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch settings")
  return res.json()
}

export async function updateSettings(data: any) {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.detail || "Failed to update settings")
  }
  return res.json()
}

export async function getOllamaModels() {
  const res = await fetch(`${API_BASE}/settings/ollama-models`, { cache: 'no-store' })
  if (!res.ok) throw new Error("Failed to fetch Ollama models")
  return res.json()
}
