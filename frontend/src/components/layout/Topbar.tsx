"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Shield, Sparkles, Search, Command, Bot } from "lucide-react";
import { CommandPalette } from "./CommandPalette";

export function Topbar() {
  const { user } = useAuth();
  const [commandOpen, setCommandOpen] = useState(false);

  return (
    <>
      <header className="h-16 mx-3 mt-3 rounded-full crm-glass px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-700/10 text-emerald-800 border border-emerald-800/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            CRM Core: Online
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-900/5 text-slate-700 border border-slate-900/10">
            <Sparkles className="w-3 h-3 text-slate-500" />
            ADK Multi-Agent & RAG: Ready
          </span>
        </div>

        {/* Command-First Quick Search Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2.5 px-3 py-1.5 text-xs text-slate-600 bg-white/60 hover:bg-white/90 rounded-full border border-white/70 transition-all cursor-pointer shadow-sm"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Quick Actions & Search...</span>
            <span className="sm:hidden">Search</span>
            <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-500">
              <Command className="w-2.5 h-2.5" /> K
            </kbd>
          </button>

          <Link
            href="/assistant"
            className="flex items-center gap-2 rounded-full bg-[#1c1f24] px-4 py-1.5 text-sm font-medium text-white hover:brightness-125 transition shadow-md"
          >
            <Bot size={16} />
            AI Assistant
          </Link>

          {user && (
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/70 border border-white/80 font-medium text-slate-700">
                <Shield className="w-3 h-3 text-slate-500" />
                Role: <strong className="capitalize">{user.role.replace("_", " ")}</strong>
              </span>
            </div>
          )}
        </div>
      </header>

      <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}
