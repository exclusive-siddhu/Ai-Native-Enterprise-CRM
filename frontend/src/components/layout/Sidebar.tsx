"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import {
  LayoutDashboard,
  UserPlus,
  Building2,
  Kanban,
  MessageSquare,
  CalendarCheck,
  BarChart3,
  BookOpen,
  Bot,
  Cpu,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);

  useEffect(() => {
    const fetchPendingCount = async () => {
      try {
        const res = await api.get<{ count: number }>("/api/v1/approvals/pending/count");
        setPendingApprovalsCount(res.count);
      } catch {
        // Ignore if error or logged out
      }
    };

    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 15000); // Check every 15s
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Leads", href: "/leads", icon: UserPlus },
    { label: "Customers", href: "/customers", icon: Building2 },
    { label: "Pipeline Kanban", href: "/pipeline", icon: Kanban },
    { label: "Interactions", href: "/interactions", icon: MessageSquare },
    { label: "Follow-ups", href: "/followups", icon: CalendarCheck },
    { label: "Analytics & ML", href: "/analytics", icon: BarChart3 },
    { label: "Knowledge RAG", href: "/knowledge", icon: BookOpen },
    { label: "AI Assistant", href: "/assistant", icon: Bot },
    { label: "Agent Operations", href: "/agents", icon: Cpu },
    {
      label: "Approval Center",
      href: "/approvals",
      icon: ShieldCheck,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800 shrink-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
          AI
        </div>
        <div>
          <h1 className="text-sm font-semibold text-white tracking-wide">Enterprise CRM</h1>
          <span className="text-[10px] text-blue-400 font-mono">Agentic & Grounded</span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors",
                isActive
                  ? "bg-blue-600 text-white font-semibold shadow-sm"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn("w-4 h-4", isActive ? "text-white" : "text-slate-400")} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 animate-pulse">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User profile in footer */}
      {user && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/50">
          <div className="flex items-center justify-between">
            <div className="overflow-hidden mr-2">
              <p className="text-xs font-medium text-white truncate">{user.full_name}</p>
              <p className="text-[10px] text-slate-400 truncate capitalize">{user.role.replace("_", " ")}</p>
            </div>
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
