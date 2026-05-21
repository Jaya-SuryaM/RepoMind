"use client"

import { useEffect, useState } from "react"
import { getProjects, checkOllamaHealth, runCodeReview, getProjectReports } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Code2, Server, Loader2, AlertTriangle, Play, FileCheck, CheckCircle2, XCircle } from "lucide-react"

function renderIssue(issue: any) {
  if (typeof issue === "string") return issue;
  if (typeof issue === "object" && issue !== null) {
    return (
      <div className="flex flex-col gap-1">
        {issue.file_path && <div className="font-semibold mb-1 truncate">{issue.file_path}</div>}
        {issue.type && <div className="text-xs font-medium uppercase opacity-70">{issue.type}</div>}
        {issue.description && <div className="text-zinc-300">{issue.description}</div>}
        {issue.line && <div className="text-xs font-mono opacity-50">Line: {issue.line}</div>}
      </div>
    );
  }
  return String(issue);
}
export default function ReviewPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [ollamaStatus, setOllamaStatus] = useState<any>(null)
  
  const [reports, setReports] = useState<any[]>([])
  const [activeReport, setActiveReport] = useState<any>(null)
  
  const [isReviewing, setIsReviewing] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
    checkOllamaHealth().then(setOllamaStatus).catch((err) => {
      setOllamaStatus({ status: "error", model_available: false, message: "Could not connect to Ollama. Make sure it's running locally." })
    })
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      fetchReports()
    } else {
      setReports([])
      setActiveReport(null)
    }
  }, [selectedProjectId])

  const fetchReports = async () => {
    try {
      const data = await getProjectReports(selectedProjectId)
      setReports(data)
      if (data.length > 0) {
        setActiveReport(data[data.length - 1]) // Select latest
      } else {
        setActiveReport(null)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleRunReview = async () => {
    if (!selectedProjectId) return
    setIsReviewing(true)
    setError("")
    
    try {
      const report = await runCodeReview(selectedProjectId)
      setActiveReport(report)
      await fetchReports()
    } catch (err: any) {
      setError(err.message || "An error occurred during code review.")
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto pb-12">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">AI Code Review</h1>
          <p className="text-zinc-400">Perform an automated AI-driven review of your project files.</p>
        </div>

        <div className="flex flex-col items-end gap-3">
           <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${
            ollamaStatus?.model_available 
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : ollamaStatus?.status === "warning"
                ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                : "bg-red-500/10 border-red-500/20 text-red-400"
          }`}>
            <Server className="w-4 h-4" />
            {ollamaStatus?.message || "Checking Ollama status..."}
          </div>

          <div className="flex items-center gap-3">
            <select 
              className="bg-zinc-900 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              disabled={isReviewing}
            >
              <option value="">Select a project...</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            
            <button
              onClick={handleRunReview}
              disabled={!selectedProjectId || !ollamaStatus?.model_available || isReviewing}
              className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-5 py-2 rounded-lg font-medium transition-colors"
            >
              {isReviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
              Run Review
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {isReviewing && (
        <Card className="bg-zinc-900/50 border-white/5 border-dashed">
          <CardContent className="py-16 flex flex-col items-center justify-center text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 rounded-full animate-pulse"></div>
              <div className="w-16 h-16 bg-zinc-950 border border-indigo-500/30 rounded-2xl flex items-center justify-center shadow-2xl relative z-10">
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
              </div>
            </div>
            <h3 className="text-xl font-semibold text-zinc-200 mb-2">Analyzing Codebase</h3>
            <p className="text-zinc-500 max-w-sm">The local LLM is reviewing your project files for bugs, security issues, and bad practices. This may take a minute...</p>
          </CardContent>
        </Card>
      )}

      {!isReviewing && activeReport && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-500/20">
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-zinc-400 mb-1">Overall Score</p>
                    <h2 className="text-5xl font-bold text-white">{activeReport.overall_score}</h2>
                  </div>
                  <div className={`p-3 rounded-xl ${activeReport.overall_score >= 80 ? "bg-emerald-500/20 text-emerald-400" : activeReport.overall_score >= 60 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"}`}>
                    <FileCheck className="w-8 h-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="md:col-span-2 bg-zinc-900/50 border-white/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Executive Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-zinc-300 leading-relaxed">{activeReport.summary}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
             <Card className="bg-zinc-900/50 border-white/5">
              <CardHeader className="pb-3 border-b border-white/5">
                <CardTitle className="text-sm font-medium text-red-400 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  Critical Issues ({activeReport.report_json?.critical_issues?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 max-h-80 overflow-y-auto space-y-4">
                {activeReport.report_json?.critical_issues?.map((issue: any, i: number) => (
                  <div key={i} className="text-sm">
                    {renderIssue(issue)}
                  </div>
                ))}
                {(!activeReport.report_json?.critical_issues || activeReport.report_json?.critical_issues.length === 0) && (
                  <p className="text-sm text-zinc-500 text-center py-4">No critical issues found.</p>
                )}
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/50 border-white/5">
              <CardHeader className="pb-3 border-b border-white/5">
                <CardTitle className="text-sm font-medium text-amber-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Medium Issues ({activeReport.report_json?.medium_issues?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 max-h-80 overflow-y-auto space-y-4">
                {activeReport.report_json?.medium_issues?.map((issue: any, i: number) => (
                  <div key={i} className="text-sm">
                    {renderIssue(issue)}
                  </div>
                ))}
                {(!activeReport.report_json?.medium_issues || activeReport.report_json?.medium_issues.length === 0) && (
                   <p className="text-sm text-zinc-500 text-center py-4">No medium issues found.</p>
                )}
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/50 border-white/5">
              <CardHeader className="pb-3 border-b border-white/5">
                <CardTitle className="text-sm font-medium text-indigo-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Recommended Tasks
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {activeReport.report_json?.recommended_tasks?.map((task: string, i: number) => (
                  <div key={i} className="flex gap-2 text-sm text-zinc-300 bg-zinc-950/50 p-3 rounded-lg border border-white/5">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0" />
                    <p>{task}</p>
                  </div>
                ))}
                {(!activeReport.report_json?.recommended_tasks || activeReport.report_json?.recommended_tasks.length === 0) && (
                   <p className="text-sm text-zinc-500 text-center py-4">No specific tasks recommended.</p>
                )}
              </CardContent>
            </Card>
          </div>
          
          <h3 className="text-xl font-bold tracking-tight pt-4">File-wise Breakdown</h3>
          <div className="grid gap-4">
             {activeReport.report_json?.file_reviews?.map((review: any, i: number) => (
               <Card key={i} className="bg-zinc-900/50 border-white/5">
                 <CardHeader className="py-4 flex flex-row items-center justify-between bg-zinc-950/50 rounded-t-xl">
                   <div className="flex items-center gap-3">
                     <Code2 className="w-5 h-5 text-zinc-500" />
                     <CardTitle className="text-base">{review.file_path}</CardTitle>
                   </div>
                   <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Score</span>
                      <span className={`font-bold ${review.score >= 80 ? "text-emerald-400" : review.score >= 60 ? "text-amber-400" : "text-red-400"}`}>{review.score}</span>
                   </div>
                 </CardHeader>
                 <CardContent className="pt-4 grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Suggestions</h4>
                      <ul className="space-y-2">
                        {review.suggestions?.map((sug: any, j: number) => (
                           <li key={j} className="text-sm text-zinc-300 flex items-start gap-2">
                             <span className="text-indigo-400 mt-0.5">•</span>
                             <div className="flex-1">{renderIssue(sug)}</div>
                           </li>
                        ))}
                      </ul>
                    </div>
                 </CardContent>
               </Card>
             ))}
          </div>
        </div>
      )}

      {!isReviewing && !activeReport && selectedProjectId && (
        <div className="py-20 text-center border-2 border-dashed border-zinc-800 rounded-xl bg-zinc-900/20">
          <Code2 className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-zinc-300">No Review Reports Yet</h3>
          <p className="text-zinc-500 max-w-sm mx-auto mt-2">Run your first AI Code Review for this project using the button above.</p>
        </div>
      )}
    </div>
  )
}
