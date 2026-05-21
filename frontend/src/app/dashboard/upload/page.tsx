"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { UploadCloud, FileArchive, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0]
      if (selectedFile.name.endsWith(".zip")) {
        setFile(selectedFile)
        setUploadStatus("idle")
      } else {
        setFile(null)
        setUploadStatus("error")
        setErrorMessage("Please select a valid .zip file")
      }
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    setUploadStatus("idle")
    
    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch("http://localhost:8000/projects/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Upload failed")
      }

      setUploadStatus("success")
      setFile(null)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await response.json()
      // Could redirect to project page here
    } catch (err: any) {
      setUploadStatus("error")
      setErrorMessage(err.message || "An unexpected error occurred")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Upload Project</h1>
        <p className="text-zinc-400 text-lg">Upload a ZIP file of your codebase to begin analysis.</p>
      </div>

      <Card className="bg-zinc-900/50 border-white/5 backdrop-blur">
        <CardHeader>
          <CardTitle>Select a .zip file</CardTitle>
          <CardDescription>Maximum file size is typically limited by server configuration (e.g., 50MB).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-dashed border-zinc-700/50 rounded-xl p-10 flex flex-col items-center justify-center text-center bg-zinc-950/20 hover:bg-zinc-900/50 transition-colors relative cursor-pointer group">
            <input 
              type="file" 
              accept=".zip" 
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isUploading}
            />
            
            {!file ? (
              <>
                <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-lg font-medium text-zinc-200">Click or drag and drop</h3>
                <p className="text-sm text-zinc-500 mt-2">Only .zip files are supported</p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mb-4">
                  <FileArchive className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-lg font-medium text-zinc-200">{file.name}</h3>
                <p className="text-sm text-zinc-500 mt-2">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </>
            )}
          </div>

          {uploadStatus === "error" && (
            <div className="mt-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-400">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm font-medium">{errorMessage}</p>
            </div>
          )}

          {uploadStatus === "success" && (
            <div className="mt-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 text-emerald-400">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm font-medium">Project uploaded and indexed successfully!</p>
            </div>
          )}

          <div className="mt-8 flex justify-end">
            <button
              onClick={handleUpload}
              disabled={!file || isUploading}
              className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Upload and Analyze"
              )}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
