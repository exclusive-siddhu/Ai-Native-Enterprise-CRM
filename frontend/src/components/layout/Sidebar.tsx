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
  Cpu,
  ShieldCheck,
  Shield,
  KeyRound,
  LogOut,
  ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LiquidNavWater } from "@/components/ui/liquid-nav-water";
import { useSidebar } from "@/components/sidebar-state";

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { collapsed, toggle } = useSidebar();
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
    const onUpdated = () => fetchPendingCount();
    window.addEventListener("approvals-updated", onUpdated);
    const interval = setInterval(fetchPendingCount, 15000); // Check every 15s
    return () => {
      clearInterval(interval);
      window.removeEventListener("approvals-updated", onUpdated);
    };
  }, []);

  const userRole = (user?.role || "sales_rep").toLowerCase();

  const allNavItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Leads", href: "/leads", icon: UserPlus, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Customers", href: "/customers", icon: Building2, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Pipeline Kanban", href: "/pipeline", icon: Kanban, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Interactions", href: "/interactions", icon: MessageSquare, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Follow-ups", href: "/followups", icon: CalendarCheck, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Analytics & ML", href: "/analytics", icon: BarChart3, roles: ["admin", "manager", "sales_manager"] },
    { label: "Knowledge RAG", href: "/knowledge", icon: BookOpen, roles: ["admin", "manager", "sales_manager", "sales_rep"] },
    { label: "Agent Operations", href: "/agents", icon: Cpu, roles: ["admin", "manager", "sales_manager"] },
    {
      label: "Approval Center",
      href: "/approvals",
      icon: ShieldCheck,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      roles: ["admin", "manager", "sales_manager"],
    },
  ];

  const navItems = allNavItems.filter((item) => {
    if (!item.roles) return true;
    if (userRole === "manager" && item.roles.includes("sales_manager")) return true;
    if (userRole === "sales_manager" && item.roles.includes("manager")) return true;
    return item.roles.includes(userRole);
  });

  return (
    <aside className="crm-sidebar relative z-30 shrink-0 flex flex-col h-[calc(100vh-1.5rem)] m-3 mr-0 rounded-[28px] crm-glass text-slate-600">
      {/* Collapse/Expand Toggle Button */}
      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        className="sb-toggle absolute -right-3.5 top-[70px] z-40 grid h-[30px] w-[30px] place-items-center rounded-full border border-slate-900/10 bg-white shadow-[0_4px_12px_rgba(20,24,32,0.15)] transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
      >
        <ChevronLeft className="h-3.5 w-3.5 text-[#16181c]" />
      </button>

      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-black/10">
        <img src="/logo.svg" alt="AI-Native Enterprise CRM" className="h-9 w-9 shrink-0" />
        <div className="sb-label">
          <h1 className="text-sm font-semibold text-[#16181c] tracking-wide">Enterprise CRM</h1>
          <span className="text-[10px] text-slate-500 font-mono">Agentic & Grounded</span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="liquid-nav relative flex-1 overflow-y-auto px-3 py-4 space-y-1 font-sans">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "sb-item relative z-10 flex items-center justify-between px-3 py-2 rounded-full text-xs font-medium tracking-[-0.01em] transition-colors duration-200",
                isActive
                  ? "text-[#16181c] font-semibold delay-150"
                  : "text-slate-600 hover:bg-white/50 hover:text-[#16181c]"
              )}
            >
              <div className="flex items-center">
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#16181c]" : "text-slate-500")} />
                <span className="sb-label">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="sb-badge px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#b4412e] text-white animate-pulse">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
        <LiquidNavWater />
      </nav>

      {/* User profile & security in footer */}
      {user && (
        <div className="p-3 border-t border-black/10 bg-white/30 space-y-2">
          {/* App & Security Full Page Link */}
          <Link
            href="/security"
            title={collapsed ? "App & Security" : undefined}
            aria-current={pathname === "/security" ? "page" : undefined}
            className={cn(
              "sb-item relative z-10 w-full flex items-center rounded-2xl text-xs font-medium transition-[transform,opacity,background-color,box-shadow] duration-150 group",
              pathname === "/security"
                ? "bg-white/80 text-[#16181c] font-semibold shadow-sm border border-black/10"
                : "text-slate-700 hover:text-[#16181c] bg-white/40 hover:bg-white/70 border border-black/5 hover:border-black/10",
              collapsed ? "justify-center p-2" : "justify-between px-3 py-2"
            )}
          >
            <div className="flex items-center">
              <Shield
                className={cn(
                  "w-4 h-4 shrink-0 transition-colors",
                  pathname === "/security" ? "text-blue-600" : "text-slate-600 group-hover:text-blue-600"
                )}
              />
              <span className="sb-label font-medium">App & Security</span>
            </div>
            {!collapsed && (
              <KeyRound className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
            )}
          </Link>

          {/* User profile row with logout button */}
          <div className={cn("flex items-center pt-0.5", collapsed ? "justify-center" : "justify-between")}>
            <div className="sb-label overflow-hidden mr-2">
              <p className="text-xs font-medium text-[#16181c] truncate">{user.full_name}</p>
              <p className="text-[10px] text-slate-500 truncate capitalize">{user.role.replace("_", " ")}</p>
            </div>
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="p-1.5 shrink-0 rounded-full hover:bg-white/80 text-slate-500 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
