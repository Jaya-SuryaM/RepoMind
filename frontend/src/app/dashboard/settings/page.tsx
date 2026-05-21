"use client"

import { useState, useEffect } from "react"
import { getSettings, updateSettings, getOllamaModels, checkOllamaHealth } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Settings, Save, Server, Loader2, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react"

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>({
    chat_model: "llama3.2:1b",
    readme_model: "llama3.2:1b",
    code_review_model: "qwen2.5-coder:7b",
    ollama_base_url: "http://127.0.0.1:11434",
    chat_timeout: 180,
    review_timeout: 240
  })
  
  const [ollamaModels, setOllamaModels] = useState<string[]>([])
  const [ollamaStatus, setOllamaStatus] = useState<any>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    loadSettings()
    checkHealth()
    fetchModels()
  }, [])

  const loadSettings = async () => {
    try {
      const data = await getSettings()
      setSettings(data)
    } catch (err: any) {
      setError("Failed to load settings: " + err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const checkHealth = async () => {
    try {
      const status = await checkOllamaHealth()
      setOllamaStatus(status)
    } catch (err) {
      setOllamaStatus({ status: "error", message: "Could not connect to Ollama" })
    }
  }

  const fetchModels = async () => {
    try {
      const data = await getOllamaModels()
      setOllamaModels(data.models || [])
    } catch (err) {
      console.error("Failed to fetch Ollama models", err)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setError("")
    setSuccess("")
    try {
      const data = await updateSettings(settings)
      setSettings(data)
      setSuccess("Settings saved successfully!")
      checkHealth()
      setTimeout(() => setSuccess(""), 3000)
    } catch (err: any) {
      setError(err.message || "Failed to save settings.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setSettings({
      chat_model: "llama3.2:1b",
      readme_model: "llama3.2:1b",
      code_review_model: "qwen2.5-coder:7b",
      ollama_base_url: "http://127.0.0.1:11434",
      chat_timeout: 180,
      review_timeout: 240
    })
  }

  const handleChange = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }))
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-zinc-400">Loading settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Model Settings</h1>
        <p className="text-zinc-400 text-lg">Configure which local AI models to use for each feature.</p>
      </div>

      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${
          ollamaStatus?.status === "ok"
            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
            : ollamaStatus?.status === "warning"
              ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
              : "bg-red-500/10 border-red-500/20 text-red-400"
        }`}>
          <Server className="w-4 h-4" />
          {ollamaStatus?.message || "Checking Ollama connection..."}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-400" />
              General Settings
            </CardTitle>
            <CardDescription>Configure Ollama connection details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Ollama Base URL</label>
              <input 
                type="text" 
                value={settings.ollama_base_url} 
                onChange={(e) => handleChange("ollama_base_url", e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1">Chat Timeout (seconds)</label>
                <input 
                  type="number" 
                  value={settings.chat_timeout} 
                  onChange={(e) => handleChange("chat_timeout", parseInt(e.target.value) || 180)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1">Review Timeout (seconds)</label>
                <input 
                  type="number" 
                  value={settings.review_timeout} 
                  onChange={(e) => handleChange("review_timeout", parseInt(e.target.value) || 240)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-white/5 backdrop-blur md:col-span-2">
          <CardHeader>
            <CardTitle>Model Selection</CardTitle>
            <CardDescription>Assign specific models to different features. We recommend smaller models for chat and larger models for code review.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Chat with Codebase Model</label>
              {ollamaModels.length > 0 ? (
                <select 
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={settings.chat_model}
                  onChange={(e) => handleChange("chat_model", e.target.value)}
                >
                  {ollamaModels.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              ) : (
                <input 
                  type="text" 
                  value={settings.chat_model} 
                  onChange={(e) => handleChange("chat_model", e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. llama3.2:1b"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Docs Generator Model</label>
              {ollamaModels.length > 0 ? (
                <select 
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={settings.readme_model}
                  onChange={(e) => handleChange("readme_model", e.target.value)}
                >
                  {ollamaModels.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              ) : (
                <input 
                  type="text" 
                  value={settings.readme_model} 
                  onChange={(e) => handleChange("readme_model", e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. llama3.2:1b"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">AI Code Review Model</label>
              {ollamaModels.length > 0 ? (
                <select 
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={settings.code_review_model}
                  onChange={(e) => handleChange("code_review_model", e.target.value)}
                >
                  {ollamaModels.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              ) : (
                <input 
                  type="text" 
                  value={settings.code_review_model} 
                  onChange={(e) => handleChange("code_review_model", e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-md p-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. qwen2.5-coder:7b"
                />
              )}
            </div>

          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-end gap-3 mt-4">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium transition-colors"
          disabled={isSaving}
        >
          <RotateCcw className="w-4 h-4" />
          Reset Defaults
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </div>
    </div>
  )
}
