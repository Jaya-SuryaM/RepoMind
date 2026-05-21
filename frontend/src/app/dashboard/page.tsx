"use client"

import { useEffect, useState } from "react"
import { getDashboardMetrics, deleteProject } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FolderTree, Code2, ShieldAlert, FileText, Loader2, AlertTriangle, Activity, Trash2, CheckCircle } from "lucide-react"

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const loadMetrics = () => {
    setIsLoading(true)
    getDashboardMetrics()
      .then(setMetrics)
      .catch(err => setError(err.message || "Failed to load metrics"))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadMetrics()
  }, [])

  const handleDeleteProject = async (projectId: string) => {
    if (!window.confirm("Are you sure you want to delete this project? This will remove files, reports, chats, tasks, and workflow history.")) {
      return
    }
    
    setError("")
    setSuccess("")
    try {
      await deleteProject(projectId)
      setSuccess("Project deleted successfully.")
      loadMetrics()
    } catch (err: any) {
      setError(err.message || "Failed to delete project")
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-zinc-400">Loading dashboard metrics...</p>
      </div>
    )
  }

  if (error && !metrics) {
    return (
      <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3 max-w-2xl mx-auto mt-12">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Welcome back, Developer</h1>
        <p className="text-zinc-400 text-lg">Here is an overview of your AI code intelligence metrics.</p>
      </div>
      
      {error && metrics && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{success}</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Total Projects</CardTitle>
            <FolderTree className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics?.total_projects || 0}</div>
            <p className="text-xs text-zinc-500 mt-1">Uploaded and indexed</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Files Analyzed</CardTitle>
            <Code2 className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics?.total_files || 0}</div>
            <p className="text-xs text-zinc-500 mt-1">Across all projects</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Security Risk</CardTitle>
            <ShieldAlert className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics?.latest_security_risk || 'N/A'}</div>
            <p className="text-xs text-zinc-500 mt-1">Latest scan result</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Total Tasks</CardTitle>
            <FileText className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics?.total_tasks || 0}</div>
            <p className="text-xs text-zinc-500 mt-1">{metrics?.critical_tasks || 0} critical tasks</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">Completed Tasks</CardTitle>
            <FileText className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-100">{metrics?.completed_tasks || 0}</div>
            <p className="text-xs text-zinc-500 mt-1">Resolved issues</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {metrics?.recent_projects?.length > 0 ? (
              <div className="space-y-4">
                {metrics.recent_projects.map((proj: any) => (
                  <div key={proj.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-950 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-center gap-3">
                      <FolderTree className="w-5 h-5 text-indigo-400" />
                      <div>
                        <p className="font-medium text-zinc-200">{proj.name}</p>
                        <p className="text-xs text-zinc-500">{new Date(proj.upload_time).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="text-sm font-medium text-zinc-300">{proj.file_count} files</p>
                        <p className="text-xs text-zinc-500">{(proj.total_size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteProject(proj.id)}
                        className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                        title="Delete Project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FolderTree className="h-12 w-12 text-zinc-600 mb-4" />
                <h3 className="text-lg font-medium text-zinc-300">No projects yet</h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-sm">Upload your first project ZIP file to start analyzing your codebase with AI.</p>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card className="col-span-3 bg-zinc-900/50 border-white/5 backdrop-blur">
          <CardHeader>
            <CardTitle>Language Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {metrics?.language_distribution && Object.keys(metrics.language_distribution).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(metrics.language_distribution)
                  .sort(([,a]: any, [,b]: any) => b - a)
                  .slice(0, 6)
                  .map(([lang, count]: [string, any]) => (
                    <div key={lang} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-300 uppercase">{lang}</span>
                      <span className="text-sm text-zinc-500">{count} files</span>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                 <div className="text-sm text-zinc-500">Not enough data to display</div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
