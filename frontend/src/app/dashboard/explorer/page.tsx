"use client"

import { useEffect, useState } from "react"
import { getProjects, getProjectFiles } from "@/lib/api"
import { FolderTree, FileCode2, ChevronRight, ChevronDown } from "lucide-react"

export default function ExplorerPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [files, setFiles] = useState<any[]>([])
  const [selectedFile, setSelectedFile] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      setLoading(true)
      getProjectFiles(selectedProjectId)
        .then((data) => {
          setFiles(data)
          setSelectedFile(null)
        })
        .catch(console.error)
        .finally(() => setLoading(false))
    }
  }, [selectedProjectId])

  // Simple folder grouping
  const fileTree = files.reduce((acc, file) => {
    const parts = file.file_path.split("/")
    const dir = parts.length > 1 ? parts.slice(0, -1).join("/") : "root"
    if (!acc[dir]) acc[dir] = []
    acc[dir].push(file)
    return acc
  }, {} as Record<string, any[]>)

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-in fade-in duration-500">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Codebase Explorer</h1>
          <p className="text-zinc-400">Browse and analyze your project files.</p>
        </div>
        
        <select 
          className="bg-zinc-900 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
        >
          <option value="">Select a project...</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 rounded-xl border border-white/5 bg-zinc-900/50 backdrop-blur overflow-hidden flex">
        {/* Sidebar for folder tree */}
        <div className="w-72 border-r border-white/5 flex flex-col bg-zinc-950/30">
          <div className="p-4 border-b border-white/5">
            <h3 className="text-sm font-medium text-zinc-400 flex items-center gap-2">
              <FolderTree className="w-4 h-4" />
              Files
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {!selectedProjectId ? (
              <div className="text-sm text-zinc-500 text-center mt-10">Select a project</div>
            ) : loading ? (
              <div className="text-sm text-zinc-500 text-center mt-10 animate-pulse">Loading files...</div>
            ) : (
              Object.keys(fileTree).sort().map(dir => (
                <div key={dir} className="mb-4">
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-2">
                    {dir === "root" ? "/" : `/${dir}`}
                  </div>
                  <div className="space-y-0.5">
                    {fileTree[dir].map((f: any) => (
                      <button
                        key={f.id}
                        onClick={() => setSelectedFile(f)}
                        className={`w-full text-left px-2 py-1.5 rounded-md text-sm flex items-center gap-2 transition-colors ${
                          selectedFile?.id === f.id 
                            ? "bg-indigo-500/20 text-indigo-300" 
                            : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                        }`}
                      >
                        <FileCode2 className="w-4 h-4 opacity-70" />
                        <span className="truncate">{f.file_path.split("/").pop()}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Main code view */}
        <div className="flex-1 flex flex-col relative bg-[#0d1117]">
          {selectedFile ? (
            <>
              <div className="h-12 border-b border-white/5 flex items-center justify-between px-4 bg-zinc-950/50">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-zinc-500">{selectedFile.file_path}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span>{selectedFile.language || "Unknown"}</span>
                  <span>{(selectedFile.size / 1024).toFixed(2)} KB</span>
                </div>
              </div>
              <div className="flex-1 overflow-auto p-4">
                <pre className="text-sm font-mono text-zinc-300">
                  <code>{selectedFile.content || "No content available (file might be too large)."}</code>
                </pre>
              </div>
            </>
          ) : (
             <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
              Select a file to view its contents.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
