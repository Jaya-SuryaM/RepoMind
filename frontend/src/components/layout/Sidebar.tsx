"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Upload, FolderTree, Code, MessageSquare, FileText, Shield, ListTodo, Settings, ShieldAlert, Lock, CheckSquare, Activity } from "lucide-react"

const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Upload Project", href: "/dashboard/upload", icon: Upload },
  { name: "Codebase Explorer", href: "/dashboard/explorer", icon: FolderTree },
  { name: "AI Code Review", href: "/dashboard/review", icon: ShieldAlert },
  { name: "Chat with Codebase", href: "/dashboard/chat", icon: MessageSquare },
  { name: "Docs Generator", href: "/dashboard/docs", icon: FileText },
  { name: "Security Scanner", href: "/dashboard/security", icon: Lock },
  { name: "Task Planner", href: "/dashboard/tasks", icon: CheckSquare },
  { name: "Reports", href: "/dashboard/reports", icon: FileText },
  { name: "Agent Workflows", href: "/dashboard/workflows", icon: Activity },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 flex flex-col border-r bg-zinc-950/50 backdrop-blur-xl h-screen sticky top-0">
      <div className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Code className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            RepoMind
          </span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                isActive 
                  ? "bg-indigo-500/10 text-indigo-400" 
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? "text-indigo-400" : "text-zinc-500 group-hover:text-zinc-300"}`} />
              <span className="font-medium text-sm">{item.name}</span>
            </Link>
          )
        })}
      </div>
    </aside>
  )
}
