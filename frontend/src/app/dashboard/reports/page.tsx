"use client"

import { useState, useEffect } from "react"
import { getProjects, getFullProjectReport } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { FileText, Loader2, Download, Copy, Check, AlertTriangle } from "lucide-react"

export default function ReportsPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [reportMarkdown, setReportMarkdown] = useState<string>("")
  
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    getProjects()
      .then(data => {
        setProjects(data)
        if (data.length > 0) {
          setSelectedProjectId(data[0].id)
        }
      })
      .catch(err => setError("Failed to load projects: " + err.message))
      .finally(() => setIsLoadingProjects(false))
  }, [])

  const handleGenerateReport = async () => {
    if (!selectedProjectId) return
    
    setIsGenerating(true)
    setError("")
    setReportMarkdown("")
    
    try {
      const data = await getFullProjectReport(selectedProjectId)
      setReportMarkdown(data.markdown || "")
    } catch (err: any) {
      setError(err.message || "Failed to generate full report.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = () => {
    if (!reportMarkdown) return
    navigator.clipboard.writeText(reportMarkdown)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    if (!reportMarkdown) return
    const blob = new Blob([reportMarkdown], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `repomind-report-${selectedProjectId.substring(0, 8)}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (isLoadingProjects) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-zinc-400">Loading projects...</p>
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4 max-w-md mx-auto">
        <FileText className="w-12 h-12 text-zinc-600" />
        <h2 className="text-xl font-medium">No Projects Found</h2>
        <p className="text-zinc-400">Upload a project to generate reports.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Unified Reports</h1>
        <p className="text-zinc-400 text-lg">Generate and download comprehensive project analysis reports.</p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
        <CardHeader>
          <CardTitle>Select Project</CardTitle>
          <CardDescription>Choose a project to consolidate all recent findings into a single document.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <select 
            className="w-full bg-zinc-950 border border-white/10 rounded-md p-2 text-zinc-100"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <button
            onClick={handleGenerateReport}
            disabled={isGenerating || !selectedProjectId}
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-6 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Report...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Generate Full Report
              </>
            )}
          </button>
        </CardContent>
      </Card>

      {reportMarkdown && (
        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur mt-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Report Output</CardTitle>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleCopy}
                className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm py-1.5 px-3 rounded-md transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button 
                onClick={handleDownload}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm py-1.5 px-3 rounded-md transition-colors"
              >
                <Download className="w-4 h-4" />
                Download .md
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-zinc-950 p-6 rounded-lg border border-white/5 overflow-auto max-h-[800px] custom-scrollbar">
              <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed">
                {reportMarkdown}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
