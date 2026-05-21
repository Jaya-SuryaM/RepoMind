"use client"

import { useEffect, useState } from "react"
import { getProjects, runSecurityScan } from "@/lib/api"
import { Shield, ShieldAlert, ShieldCheck, ShieldOff, Loader2, AlertTriangle, FileCode2 } from "lucide-react"

export default function SecurityScannerPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [isScanning, setIsScanning] = useState(false)
  const [report, setReport] = useState<any>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
  }, [])

  const handleScan = async () => {
    if (!selectedProjectId) return
    setIsScanning(true)
    setError("")
    setReport(null)
    
    try {
      const res = await runSecurityScan(selectedProjectId)
      setReport(res)
    } catch (err: any) {
      setError(err.message || "Failed to run security scan")
    } finally {
      setIsScanning(false)
    }
  }

  const renderIssue = (issue: any, index: number) => (
    <div key={index} className="bg-zinc-900/50 border border-white/5 rounded-lg p-4 mb-3">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 text-zinc-300 font-medium">
          <FileCode2 className="w-4 h-4 text-zinc-500" />
          {issue.file_path}
          <span className="text-zinc-500 text-sm ml-1">Line {issue.line}</span>
        </div>
        <div className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${
          issue.severity === 'critical' || issue.severity === 'high' 
            ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
            : issue.severity === 'medium'
            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
        }`}>
          {issue.severity}
        </div>
      </div>
      <p className="text-sm text-zinc-400 mb-3">{issue.issue}</p>
      
      <div className="bg-zinc-950 p-3 rounded-md border border-white/5 mb-3 overflow-x-auto">
        <code className="text-xs text-rose-300 font-mono whitespace-pre">{issue.evidence}</code>
      </div>
      
      <div className="text-sm p-3 bg-indigo-500/10 text-indigo-300 rounded-md border border-indigo-500/20">
        <span className="font-semibold block mb-1">Suggested Fix:</span>
        {issue.suggested_fix}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Security Scanner</h1>
        <p className="text-zinc-400">Scan your codebase for hardcoded secrets, misconfigurations, and vulnerabilities.</p>
      </div>

      <div className="flex items-center gap-4 bg-zinc-900/50 p-4 border border-white/5 rounded-xl">
        <select 
          className="bg-zinc-950 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[250px]"
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          disabled={isScanning}
        >
          <option value="">Select a project...</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        
        <button
          onClick={handleScan}
          disabled={!selectedProjectId || isScanning}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
          Run Security Scan
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {isScanning && (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 border border-white/5 border-dashed rounded-xl p-12 bg-zinc-900/20">
          <Loader2 className="w-12 h-12 animate-spin text-rose-500 mb-4" />
          <p className="text-lg font-medium text-zinc-300">Scanning Codebase...</p>
          <p className="text-sm mt-2 text-center max-w-md">Running static analysis rules looking for API keys, passwords, and unsafe methods.</p>
        </div>
      )}

      {report && !isScanning && (
        <div className="flex flex-col gap-6">
          {/* Risk Score Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="col-span-1 md:col-span-1 bg-zinc-900/80 border border-white/5 rounded-xl p-6 flex flex-col items-center justify-center text-center">
              {report.overall_risk === 'high' ? (
                <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
              ) : report.overall_risk === 'medium' ? (
                <ShieldOff className="w-16 h-16 text-amber-500 mb-4" />
              ) : (
                <ShieldCheck className="w-16 h-16 text-emerald-500 mb-4" />
              )}
              
              <div className={`text-2xl font-bold uppercase ${
                report.overall_risk === 'high' ? 'text-red-500' :
                report.overall_risk === 'medium' ? 'text-amber-500' :
                'text-emerald-500'
              }`}>
                {report.overall_risk} RISK
              </div>
              <div className="text-zinc-500 mt-1">Risk Score: {report.risk_score}/100</div>
            </div>
            
            <div className="col-span-1 md:col-span-2 bg-zinc-900/80 border border-white/5 rounded-xl p-6 flex flex-col justify-center">
              <h3 className="text-xl font-semibold mb-2">Scan Summary</h3>
              <p className="text-zinc-300 mb-4">{report.summary}</p>
              
              <div className="flex gap-4">
                <div className="flex flex-col">
                  <span className="text-3xl font-bold text-red-400">{report.critical_issues?.length || 0}</span>
                  <span className="text-xs text-zinc-500 uppercase font-semibold">Critical/High</span>
                </div>
                <div className="w-px bg-white/10 mx-2"></div>
                <div className="flex flex-col">
                  <span className="text-3xl font-bold text-amber-400">{report.medium_issues?.length || 0}</span>
                  <span className="text-xs text-zinc-500 uppercase font-semibold">Medium</span>
                </div>
                <div className="w-px bg-white/10 mx-2"></div>
                <div className="flex flex-col">
                  <span className="text-3xl font-bold text-emerald-400">{report.low_issues?.length || 0}</span>
                  <span className="text-xs text-zinc-500 uppercase font-semibold">Low</span>
                </div>
              </div>
            </div>
          </div>

          {/* Issues List */}
          <div className="flex flex-col gap-6">
            {report.critical_issues && report.critical_issues.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-red-400 flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5" /> Critical & High Issues
                </h3>
                {report.critical_issues.map(renderIssue)}
              </div>
            )}
            
            {report.medium_issues && report.medium_issues.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-amber-400 flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5" /> Medium Issues
                </h3>
                {report.medium_issues.map(renderIssue)}
              </div>
            )}
            
            {report.low_issues && report.low_issues.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-emerald-400 flex items-center gap-2 mb-3">
                  <Shield className="w-5 h-5" /> Low Issues
                </h3>
                {report.low_issues.map(renderIssue)}
              </div>
            )}
            
            {report.critical_issues?.length === 0 && report.medium_issues?.length === 0 && report.low_issues?.length === 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-8 rounded-xl flex flex-col items-center justify-center text-center">
                <ShieldCheck className="w-12 h-12 mb-3 text-emerald-500" />
                <h3 className="text-xl font-bold mb-1">No vulnerabilities found!</h3>
                <p className="text-emerald-500/80">Your codebase passed the security scan with flying colors.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {!report && !isScanning && !error && (
         <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 border border-white/5 border-dashed rounded-xl p-12 bg-zinc-900/20">
           <Shield className="w-12 h-12 mb-4 opacity-50" />
           <p>Select a project and click run to scan for vulnerabilities.</p>
         </div>
      )}
    </div>
  )
}
