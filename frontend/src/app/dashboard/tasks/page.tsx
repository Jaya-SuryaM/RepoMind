"use client"

import { useEffect, useState } from "react"
import { getProjects, getProjectTasks, generateTasksFromReports, createTask, updateTask, deleteTask } from "@/lib/api"
import { ListTodo, Loader2, Plus, Sparkles, Trash2, FileCode2, AlertTriangle, ShieldAlert, CheckCircle } from "lucide-react"

export default function TaskPlannerPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [tasks, setTasks] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")
  const [infoMsg, setInfoMsg] = useState("")

  // Manual Task Modal State
  const [showModal, setShowModal] = useState(false)
  const [newTask, setNewTask] = useState({ title: "", description: "", priority: "medium" })

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      fetchTasks()
    } else {
      setTasks([])
    }
  }, [selectedProjectId])

  const fetchTasks = async () => {
    setIsLoading(true)
    try {
      const data = await getProjectTasks(selectedProjectId)
      setTasks(data)
    } catch (err: any) {
      console.error(err)
      setError("Failed to load tasks")
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerate = async () => {
    if (!selectedProjectId) return
    setIsGenerating(true)
    setError("")
    setSuccessMsg("")
    setInfoMsg("")
    try {
      const response = await generateTasksFromReports(selectedProjectId)
      if (response.created > 0) {
        setSuccessMsg(response.message)
      } else {
        setInfoMsg(response.message)
      }
      await fetchTasks()
    } catch (err: any) {
      setError(err.message || "Failed to generate tasks")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProjectId || !newTask.title) return
    
    try {
      await createTask(selectedProjectId, newTask)
      setShowModal(false)
      setNewTask({ title: "", description: "", priority: "medium" })
      await fetchTasks()
    } catch (err: any) {
      setError("Failed to create manual task")
    }
  }

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    // Optimistic UI update
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
    try {
      await updateTask(selectedProjectId, taskId, { status: newStatus })
    } catch (err) {
      console.error(err)
      // Revert on fail
      await fetchTasks()
    }
  }

  const handleDelete = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return
    setTasks(tasks.filter(t => t.id !== taskId))
    try {
      await deleteTask(selectedProjectId, taskId)
    } catch (err) {
      console.error(err)
      await fetchTasks()
    }
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical': return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">Critical</span>
      case 'high': return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/20">High</span>
      case 'medium': return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">Medium</span>
      case 'low': return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">Low</span>
      default: return null
    }
  }

  const getSourceBadge = (source: string) => {
    if (source === 'security_scan') return <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-rose-400"><ShieldAlert className="w-3 h-3" /> Security</span>
    if (source === 'code_review') return <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-indigo-400"><FileCode2 className="w-3 h-3" /> Review</span>
    return <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-zinc-400"><CheckCircle className="w-3 h-3" /> Manual</span>
  }

  const renderColumn = (status: string, title: string) => {
    const columnTasks = tasks.filter(t => t.status === status)
    
    return (
      <div className="flex-1 min-w-[300px] flex flex-col gap-3 bg-zinc-900/30 rounded-xl p-4 border border-white/5 h-[calc(100vh-280px)] overflow-y-auto custom-scrollbar">
        <h3 className="font-semibold text-zinc-300 flex items-center justify-between sticky top-0 bg-zinc-950/80 backdrop-blur-md p-2 rounded-lg z-10 border border-white/5">
          {title}
          <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">{columnTasks.length}</span>
        </h3>
        
        {columnTasks.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-zinc-600 text-sm italic">
            No tasks
          </div>
        )}

        {columnTasks.map(task => (
          <div key={task.id} className="bg-zinc-950 border border-white/10 rounded-lg p-3 hover:border-white/20 transition-colors group relative flex flex-col gap-2">
            <div className="flex items-start justify-between">
              <div className="flex gap-2">
                {getPriorityBadge(task.priority)}
                {getSourceBadge(task.source)}
              </div>
              <button 
                onClick={() => handleDelete(task.id)}
                className="text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <h4 className="font-medium text-zinc-200 text-sm leading-tight">{task.title}</h4>
            
            {task.related_file && (
              <div className="text-xs text-zinc-500 font-mono truncate">
                {task.related_file}
              </div>
            )}
            
            <p className="text-xs text-zinc-400 line-clamp-3">
              {task.description}
            </p>

            <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
              <select 
                className="bg-zinc-900 text-xs text-zinc-300 border border-white/10 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                value={task.status}
                onChange={(e) => handleStatusChange(task.id, e.target.value)}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500 max-w-[1400px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Task Planner</h1>
          <p className="text-zinc-400">Convert AI reviews and security scans into actionable items.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            className="bg-zinc-900 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="">Select a project...</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          
          <button
            onClick={handleGenerate}
            disabled={!selectedProjectId || isGenerating}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Auto-Generate
          </button>
          
          <button
            onClick={() => setShowModal(true)}
            disabled={!selectedProjectId}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:bg-zinc-900 disabled:text-zinc-600 text-white rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Manual
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}
      
      {successMsg && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{successMsg}</p>
        </div>
      )}

      {infoMsg && (
        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{infoMsg}</p>
        </div>
      )}

      {selectedProjectId ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {renderColumn("todo", "To Do")}
          {renderColumn("in_progress", "In Progress")}
          {renderColumn("done", "Done")}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 border border-white/5 border-dashed rounded-xl p-12 bg-zinc-900/20">
           <ListTodo className="w-12 h-12 mb-4 opacity-50" />
           <p>Select a project to view or manage tasks.</p>
         </div>
      )}

      {/* Manual Task Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form onSubmit={handleCreateTask} className="bg-zinc-950 border border-white/10 rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold">Create Manual Task</h2>
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-400">Title</label>
              <input 
                autoFocus
                required
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" 
                value={newTask.title}
                onChange={e => setNewTask({...newTask, title: e.target.value})}
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-400">Description</label>
              <textarea 
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px]" 
                value={newTask.description}
                onChange={e => setNewTask({...newTask, description: e.target.value})}
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-400">Priority</label>
              <select 
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                value={newTask.priority}
                onChange={e => setNewTask({...newTask, priority: e.target.value})}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            
            <div className="flex items-center justify-end gap-3 pt-4">
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
