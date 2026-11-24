"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export default function AccessDeniedPage() {
  const { user } = useAuth();
  const currentRole = user?.role || "authenticated user";

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl crm-glass p-8 sm:p-10 shadow-2xl border border-white/80 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 shadow-md">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c]">
            Access Denied
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your current account role (<span className="font-semibold text-slate-900 font-mono">{currentRole}</span>) does not have authorization to view this section.
          </p>
        </div>

        <div className="rounded-2xl crm-tile p-4 text-xs text-slate-600 text-left space-y-2">
          <p className="font-semibold text-slate-800">Role Permission Boundary:</p>
          <ul className="list-disc list-inside space-y-1 text-slate-500">
            <li>Admin: Full system governance, user control, agent operations & approvals.</li>
            <li>Sales Manager: Pipeline supervision, deal approvals, team analytics & lead assignment.</li>
            <li>Sales Representative: Dedicated customer pipelines, leads, interactions & knowledge base.</li>
          </ul>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/dashboard" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full rounded-full gap-2 font-semibold">
              <LayoutDashboard className="h-4 w-4" />
              <span>Return to Dashboard</span>
            </Button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <Button variant="secondary" className="w-full rounded-full gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Switch Account</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
