"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Users,
  Building2,
  Kanban,
  MessageSquare,
  CheckSquare,
  BarChart3,
  BookOpen,
  Bot,
  ShieldCheck,
  PlusCircle,
  Zap,
  ArrowRight,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { Lead, Customer } from "@/types/crm";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      // Fetch searchable entities
      api.get<Lead[]>("/api/v1/leads").then(setLeads).catch(() => {});
      api.get<Customer[]>("/api/v1/customers").then(setCustomers).catch(() => {});
    } else {
      setQuery("");
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent handles toggle
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const navigateTo = (path: string) => {
    onClose();
    router.push(path);
  };

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, category: "Navigation" },
    { label: "Leads Intelligence", path: "/leads", icon: Users, category: "Navigation" },
    { label: "Customer 360 Accounts", path: "/customers", icon: Building2, category: "Navigation" },
    { label: "Pipeline Kanban", path: "/pipeline", icon: Kanban, category: "Navigation" },
    { label: "Interactions & Notes", path: "/interactions", icon: MessageSquare, category: "Navigation" },
    { label: "Follow-ups & Commitments", path: "/followups", icon: CheckSquare, category: "Navigation" },
    { label: "Analytics & SHAP ML", path: "/analytics", icon: BarChart3, category: "Navigation" },
    { label: "Grounded Knowledge RAG", path: "/knowledge", icon: BookOpen, category: "Navigation" },
    { label: "AI Coordinator Assistant", path: "/assistant", icon: Bot, category: "Navigation" },
    { label: "Human Approval Center", path: "/approvals", icon: ShieldCheck, category: "Navigation" },
  ];

  const quickActions = [
    { label: "Create New Lead", action: () => navigateTo("/leads?action=new"), icon: PlusCircle },
    { label: "Log Interaction with AI Summary", action: () => navigateTo("/interactions?action=new"), icon: Zap },
    { label: "Ask Grounded RAG SLA Knowledge", action: () => navigateTo("/knowledge"), icon: BookOpen },
    { label: "Review Pending Agent Approvals", action: () => navigateTo("/approvals"), icon: ShieldCheck },
  ];

  const filteredNav = navItems.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredLeads = leads
    .filter(
      (l) =>
        `${l.first_name} ${l.last_name} ${l.company}`.toLowerCase().includes(query.toLowerCase())
    )
    .slice(0, 4);

  const filteredCustomers = customers
    .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <Search className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, lead name, customer, or navigation shortcut..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60">
          {/* Quick Actions (when query is empty) */}
          {!query && (
            <div className="py-2">
              <p className="px-3 pb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Quick Actions
              </p>
              <div className="grid grid-cols-2 gap-1 px-1">
                {quickActions.map((qa, idx) => (
                  <button
                    key={idx}
                    onClick={qa.action}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <qa.icon className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="truncate">{qa.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Leads Matches */}
          {query && filteredLeads.length > 0 && (
            <div className="py-2">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Leads
              </p>
              {filteredLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => navigateTo(`/leads?selected=${lead.id}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                      {lead.first_name[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {lead.first_name} {lead.last_name}
                      </p>
                      <p className="text-[11px] text-slate-400">{lead.company}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      Score: {(lead.lead_score ?? (lead as any).score)?.toFixed(0) || "N/A"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Customers Matches */}
          {query && filteredCustomers.length > 0 && (
            <div className="py-2">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Customer Accounts
              </p>
              {filteredCustomers.map((cust) => (
                <button
                  key={cust.id}
                  onClick={() => navigateTo(`/customers?selected=${cust.id}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      {cust.name[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{cust.name}</p>
                      <p className="text-[11px] text-slate-400">{cust.industry}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {/* Navigation Links */}
          <div className="py-2">
            <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Navigation
            </p>
            {filteredNav.map((item) => (
              <button
                key={item.path}
                onClick={() => navigateTo(item.path)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 text-slate-400" />
                  <span>{item.label}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Press <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border rounded shadow-xs font-mono">↑</kbd> <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border rounded shadow-xs font-mono">↓</kbd> to navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-amber-500" />
            Command-First CRM Powered by Antigravity
          </span>
        </div>
      </div>
    </div>
  );
}
