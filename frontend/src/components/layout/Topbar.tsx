"use client";

import React from "react";
import { useAuth } from "@/lib/auth";
import { Shield, Sparkles } from "lucide-react";

export function Topbar() {
  const { user } = useAuth();

  return (
    <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          CRM Core: Online
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800">
          <Sparkles className="w-3 h-3 text-blue-500" />
          ADK Multi-Agent & RAG: Ready
        </span>
      </div>

      <div className="flex items-center gap-4">
        {user && (
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-medium text-slate-700 dark:text-slate-300">
              <Shield className="w-3 h-3 text-slate-500" />
              Role: <strong className="capitalize">{user.role.replace("_", " ")}</strong>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
