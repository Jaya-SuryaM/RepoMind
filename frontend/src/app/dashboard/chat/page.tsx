"use client"

import { useEffect, useState, useRef } from "react"
import { getProjects, checkOllamaHealth, getChatHistory, chatWithCodebase } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageSquare, Server, Loader2, AlertTriangle, Send, Code2, Bot, User, HelpCircle } from "lucide-react"

export default function ChatPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [ollamaStatus, setOllamaStatus] = useState<any>(null)
  
  const [messages, setMessages] = useState<any[]>([])
  const [question, setQuestion] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState("")

  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getProjects().then(setProjects).catch(console.error)
    checkOllamaHealth().then(setOllamaStatus).catch((err) => {
      setOllamaStatus({ status: "error", model_available: false, message: "Could not connect to Ollama. Make sure it's running locally." })
    })
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      loadHistory()
    } else {
      setMessages([])
    }
  }, [selectedProjectId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const loadHistory = async () => {
    try {
      const history = await getChatHistory(selectedProjectId)
      setMessages(history)
    } catch (err: any) {
      console.error(err)
      setError("Failed to load chat history.")
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!question.trim() || !selectedProjectId || isSending) return

    const newQuestion = question.trim()
    setQuestion("")
    setError("")
    
    // Add optimistic user message
    const tempUserMsg = { id: Date.now().toString(), role: "user", content: newQuestion, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, tempUserMsg])
    setIsSending(true)

    try {
      await chatWithCodebase(selectedProjectId, newQuestion)
      // Reload history to get the exact DB messages and sources
      await loadHistory()
    } catch (err: any) {
      setError(err.message || "Failed to send message.")
      // Remove optimistic message if failed
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id))
    } finally {
      setIsSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const exampleQuestions = [
    "What does this project do?",
    "Explain the folder structure.",
    "Where is the main backend entry point?",
    "Which files are most important?",
    "How does the frontend communicate with the backend?",
    "What should I improve first?"
  ]

  const handleExampleClick = (q: string) => {
    setQuestion(q)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Chat with Codebase</h1>
          <p className="text-zinc-400">Ask questions about your uploaded project using local AI.</p>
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

          <select 
            className="bg-zinc-900 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            disabled={isSending}
          >
            <option value="">Select a project...</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-start gap-3 flex-shrink-0">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-zinc-900/50 border border-white/5 rounded-xl overflow-hidden backdrop-blur relative">
        
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {!selectedProjectId ? (
             <div className="h-full flex flex-col items-center justify-center text-zinc-500">
               <MessageSquare className="w-12 h-12 mb-4 opacity-50" />
               <p>Please select a project from the dropdown to start chatting.</p>
             </div>
          ) : messages.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-500">
               <HelpCircle className="w-12 h-12 text-indigo-500/50 mb-6" />
               <h3 className="text-xl font-medium text-zinc-300 mb-6">Ask me anything about the codebase</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl w-full">
                 {exampleQuestions.map((q, i) => (
                   <button 
                     key={i} 
                     onClick={() => handleExampleClick(q)}
                     className="text-left p-3 rounded-lg bg-zinc-950/50 border border-white/5 hover:bg-zinc-800 hover:border-indigo-500/50 transition-all text-sm text-zinc-400 hover:text-zinc-200"
                   >
                     {q}
                   </button>
                 ))}
               </div>
             </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={msg.id || idx} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-1 border border-indigo-500/30">
                    <Bot className="w-4 h-4 text-indigo-400" />
                  </div>
                )}
                
                <div className={`flex flex-col gap-2 max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-sm' 
                      : 'bg-zinc-800/80 text-zinc-200 border border-white/5 rounded-tl-sm'
                  }`}>
                    {msg.content}
                  </div>
                  
                  {msg.role === 'assistant' && msg.sources_json && msg.sources_json.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {msg.sources_json.map((source: string, sIdx: number) => (
                        <div key={sIdx} className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-950/50 border border-white/10 text-xs text-zinc-400">
                          <Code2 className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{source}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0 mt-1 border border-white/10">
                    <User className="w-4 h-4 text-zinc-400" />
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex gap-4 justify-start">
               <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-1 border border-indigo-500/30">
                  <Bot className="w-4 h-4 text-indigo-400" />
               </div>
               <div className="px-4 py-3 rounded-2xl bg-zinc-800/80 border border-white/5 rounded-tl-sm flex items-center gap-2 text-zinc-400 text-sm">
                 <Loader2 className="w-4 h-4 animate-spin" />
                 Analyzing codebase...
               </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-zinc-950/50 border-t border-white/5">
          <form onSubmit={handleSend} className="relative max-w-4xl mx-auto flex items-end gap-3">
            <textarea
              className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none min-h-[52px] max-h-32 text-zinc-200 placeholder:text-zinc-500"
              placeholder={selectedProjectId ? "Ask a question about the codebase... (Press Enter to send)" : "Select a project to start chatting"}
              rows={1}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = e.target.scrollHeight + 'px'
              }}
              onKeyDown={handleKeyDown}
              disabled={!selectedProjectId || !ollamaStatus?.model_available || isSending}
            />
            <button
              type="submit"
              disabled={!question.trim() || !selectedProjectId || !ollamaStatus?.model_available || isSending}
              className="h-[52px] w-[52px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
            >
              <Send className="w-5 h-5 ml-1" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
