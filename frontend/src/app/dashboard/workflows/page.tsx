"use client"

import { useEffect, useState } from "react"
import { getProjects, getProjectWorkflows, runWorkflow } from "@/lib/api"
import { Play, Loader2, CheckCircle2, AlertTriangle, Workflow, Clock, Search, FileText } from "lucide-react"

export default function WorkflowsPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [history, setHistory] = useState<any[]>([])
  const [runningWorkflow, setRunningWorkflow] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      fetchHistory()
    } else {
      setHistory([])
    }
  }, [selectedProjectId])

  const fetchHistory = async () => {
    try {
      const data = await getProjectWorkflows(selectedProjectId)
      setHistory(data)
    } catch (err: any) {
      console.error(err)
    }
  }

  const handleRunWorkflow = async (workflowName: string) => {
    if (!selectedProjectId) return
    setRunningWorkflow(workflowName)
    setError("")
    try {
      await runWorkflow(selectedProjectId, workflowName)
      await fetchHistory()
    } catch (err: any) {
      setError(err.message || "Failed to run workflow")
    } finally {
      setRunningWorkflow(null)
    }
  }

  const workflows = [
    {
      name: "full_project_analysis",
      title: "Full Project Analysis",
      description: "Runs AI Code Review, Security Scan, Docs generation, and Task extraction sequentially.",
      icon: <Workflow className="w-6 h-6 text-indigo-400" />,
      color: "bg-indigo-500/10 border-indigo-500/20 hover:border-indigo-500/40"
    },
    {
      name: "security_task_workflow",
      title: "Security to Tasks",
      description: "Performs a deep static security scan and instantly converts vulnerabilities into actionable tasks.",
      icon: <Search className="w-6 h-6 text-rose-400" />,
      color: "bg-rose-500/10 border-rose-500/20 hover:border-rose-500/40"
    },
    {
      name: "documentation_workflow",
      title: "Documentation Generator",
      description: "Analyzes architecture to generate professional README.md documentation.",
      icon: <FileText className="w-6 h-6 text-emerald-400" />,
      color: "bg-emerald-500/10 border-emerald-500/20 hover:border-emerald-500/40"
    }
  ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400"><CheckCircle2 className="w-3 h-3" /> Completed</span>
      case 'running': return <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/10 text-blue-400"><Loader2 className="w-3 h-3 animate-spin" /> Running</span>
      case 'failed': return <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-red-500/10 text-red-400"><AlertTriangle className="w-3 h-3" /> Failed</span>
      default: return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-zinc-500/10 text-zinc-400 uppercase">{status}</span>
    }
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Agent Workflows</h1>
        <p className="text-zinc-400">Automate multi-step code intelligence pipelines using local models.</p>
      </div>

      <div className="flex items-center gap-4 bg-zinc-900/50 p-4 border border-white/5 rounded-xl">
        <select 
          className="bg-zinc-950 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[250px]"
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          disabled={runningWorkflow !== null}
        >
          <option value="">Select a project...</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        
        {!selectedProjectId && <p className="text-sm text-zinc-500 ml-2">Please select a project to run workflows.</p>}
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {selectedProjectId && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {workflows.map(wf => (
              <div key={wf.name} className={`flex flex-col border rounded-xl p-6 transition-all ${wf.color}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-zinc-950/50 rounded-lg border border-white/5">
                    {wf.icon}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-zinc-100 mb-2">{wf.title}</h3>
                <p className="text-sm text-zinc-400 flex-1 mb-6">{wf.description}</p>
                
                <button
                  onClick={() => handleRunWorkflow(wf.name)}
                  disabled={runningWorkflow !== null}
                  className="w-full py-2.5 bg-zinc-950 hover:bg-black disabled:bg-zinc-900 disabled:text-zinc-600 border border-white/10 text-white rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors"
                >
                  {runningWorkflow === wf.name ? (
                     <><Loader2 className="w-4 h-4 animate-spin" /> Running Pipeline...</>
                  ) : (
                     <><Play className="w-4 h-4" /> Trigger Workflow</>
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="bg-zinc-900/50 border border-white/5 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/5 bg-zinc-950/50">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-zinc-400" />
                Workflow History
              </h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-zinc-400 bg-zinc-950/80 border-b border-white/5 uppercase">
                  <tr>
                    <th className="px-6 py-3 font-medium">Workflow</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Started At</th>
                    <th className="px-6 py-3 font-medium">Completed At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-zinc-500 italic">
                        No workflow runs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    history.map((run) => (
                      <tr key={run.id} className="hover:bg-zinc-900/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-zinc-300">
                          {workflows.find(w => w.name === run.workflow_name)?.title || run.workflow_name}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(run.status)}
                        </td>
                        <td className="px-6 py-4 text-zinc-400">
                          {new Date(run.started_at + 'Z').toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-zinc-400">
                          {run.completed_at ? new Date(run.completed_at + 'Z').toLocaleString() : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
