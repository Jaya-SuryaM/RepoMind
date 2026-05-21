"use client"

import { useEffect, useState } from "react"
import { getProjects, generateReadme } from "@/lib/api"
import { FileText, Loader2, Copy, Download, CheckCircle2, AlertTriangle } from "lucide-react"

export default function DocsGeneratorPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [readmeContent, setReadmeContent] = useState<string>("")
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
  }, [])

  const handleGenerate = async () => {
    if (!selectedProjectId) return
    setIsGenerating(true)
    setError("")
    setReadmeContent("")
    
    try {
      const res = await generateReadme(selectedProjectId)
      setReadmeContent(res.readme)
    } catch (err: any) {
      setError(err.message || "Failed to generate README")
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(readmeContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadMarkdown = () => {
    const blob = new Blob([readmeContent], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'README.md'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Docs Generator</h1>
        <p className="text-zinc-400">Automatically generate a comprehensive README for your project.</p>
      </div>

      <div className="flex items-center gap-4 bg-zinc-900/50 p-4 border border-white/5 rounded-xl">
        <select 
          className="bg-zinc-950 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[250px]"
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          disabled={isGenerating}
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
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          Generate README
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {isGenerating && (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 border border-white/5 border-dashed rounded-xl p-12 bg-zinc-900/20">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
          <p className="text-lg font-medium text-zinc-300">Generating Documentation...</p>
          <p className="text-sm mt-2 text-center max-w-md">Analyzing codebase structure, summarizing features, and compiling installation steps.</p>
        </div>
      )}

      {readmeContent && !isGenerating && (
        <div className="flex-1 flex flex-col border border-white/5 rounded-xl overflow-hidden bg-zinc-950">
          <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/80 border-b border-white/5">
            <div className="flex items-center gap-2 text-sm text-zinc-400 font-medium">
              <FileText className="w-4 h-4" />
              README.md
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={copyToClipboard}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button 
                onClick={downloadMarkdown}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed">
              {readmeContent}
            </pre>
          </div>
        </div>
      )}

      {!readmeContent && !isGenerating && !error && (
         <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 border border-white/5 border-dashed rounded-xl p-12 bg-zinc-900/20">
           <FileText className="w-12 h-12 mb-4 opacity-50" />
           <p>Select a project and click generate to create a README.</p>
         </div>
      )}
    </div>
  )
}
