"use client"

import { Bell } from "lucide-react"

export function Navbar() {
  return (
    <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {/* Breadcrumbs or Context Title could go here */}
      </div>
      
      <div className="flex items-center gap-4">
        <button className="p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-500 rounded-full border border-zinc-950"></span>
        </button>
        
        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-sm font-medium text-white shadow-lg shadow-indigo-500/20 cursor-pointer">
          JD
        </div>
      </div>
    </header>
  )
}
