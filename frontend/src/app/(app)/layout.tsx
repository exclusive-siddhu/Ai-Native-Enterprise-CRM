"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { SidebarProvider } from "@/components/sidebar-state";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
      return;
    }

    if (!loading && user) {
      const role = (user.role || "").toLowerCase();
      // Route access boundaries:
      // Approval Center and Agent Operations require Admin or Manager
      const managerOnly = ["/approvals", "/agents"];
      if (managerOnly.some((p) => pathname.startsWith(p))) {
        if (!["admin", "manager", "sales_manager"].includes(role)) {
          router.push("/access-denied");
          return;
        }
      }
    }
  }, [user, loading, router, pathname]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-transparent text-[#16181c]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1c1f24] border-t-transparent" />
          <p className="text-sm font-medium text-[#4a4f58]">Verifying CRM session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden bg-transparent">
        <Sidebar />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden crm-content">
          <Topbar />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
