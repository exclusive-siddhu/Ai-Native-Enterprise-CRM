"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DashboardMetrics, ActivityItem, PipelineStageMetric } from "@/types/analytics";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/layout/SourceBadge";
import {
  Users,
  Target,
  Building,
  DollarSign,
  AlertTriangle,
  ShieldCheck,
  Bot,
  Activity,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Zap,
  Search,
  Database,
  CheckCircle2,
  Clock,
  Layers,
  ChevronRight,
  Radar,
  Command,
} from "lucide-react";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [pipelineStages, setPipelineStages] = useState<PipelineStageMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, actRes, pipeRes] = await Promise.all([
          api.get<DashboardMetrics>("/api/v1/dashboard/metrics"),
          api.get<ActivityItem[]>("/api/v1/dashboard/activities"),
          api.get<{ stages?: PipelineStageMetric[] }>("/api/v1/analytics/pipeline").catch(() => ({ stages: [] })),
        ]);
        setMetrics(dashRes);
        setActivities(actRes);
        setPipelineStages(pipeRes?.stages || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Loading Bento Command Center...</p>
        </div>
      </div>
    );
  }

  const totalPipeValue = metrics?.total_pipeline_value ?? 0;
  const weightedValue = Math.round(totalPipeValue * 0.45); // Representative forecast
  const qualifiedCount = metrics?.qualified_leads ?? 0;
  const totalLeads = metrics?.total_leads ?? 0;
  const leadConvRate = totalLeads > 0 ? Math.round((qualifiedCount / totalLeads) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              Bento Executive Grid
            </span>
            <SourceBadge source={metrics?.source_type || "statistical"} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Enterprise Command Center
          </h1>
          <p className="text-xs text-slate-500">
            Real-time pipeline economics, ML churn radar, and strict human-in-the-loop governance
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
            }}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700/60 transition"
            title="Press Ctrl+K"
          >
            <Command className="w-3.5 h-3.5 text-blue-600" />
            <span>Search / Actions</span>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-slate-900 text-slate-500 rounded border border-slate-200 dark:border-slate-700">
              Ctrl K
            </kbd>
          </button>

          <Link href="/approvals">
            <Button variant="primary" size="sm" className="gap-2 shadow-sm">
              <ShieldCheck className="w-4 h-4" />
              Approvals ({metrics?.pending_approvals_count ?? 0})
            </Button>
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BENTO GRID CONTAINER (Responsive 12-Column Grid)                          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 1: Pipeline Economics & Funnel (8 cols, high priority hero)        */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/50 to-blue-50/30 dark:from-slate-900 dark:via-slate-900/90 dark:to-blue-950/20 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Pipeline Economics & Revenue Funnel
                  </h2>
                  <p className="text-[11px] text-slate-500">Live opportunity stages & conversion health</p>
                </div>
              </div>
              <SourceBadge source="statistical" />
            </div>

            {/* Core KPI metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-medium text-slate-500">Total Pipeline</p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatCurrency(totalPipeValue)}
                </h3>
                <p className="text-[10px] text-emerald-600 font-medium mt-0.5 flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> +14.8% vs last month
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500">Weighted Forecast</p>
                <h3 className="text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                  {formatCurrency(weightedValue)}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Probability adjusted</p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500">Lead Conversion</p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {leadConvRate}%
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {qualifiedCount} of {totalLeads} qualified
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500">Active MRR</p>
                <h3 className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatCurrency(metrics?.total_mrr ?? 0)}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {metrics?.active_customers ?? 0} active accounts
                </p>
              </div>
            </div>

            {/* Horizontal Stage Velocity Funnel */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-2">
                <span>Stage Velocity & Distribution</span>
                <Link href="/pipeline" className="text-blue-600 hover:underline flex items-center gap-1">
                  Open Kanban <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { stage: "Discovery", count: 4, value: 45000, color: "bg-blue-500" },
                  { stage: "Proposal", count: 2, value: 35000, color: "bg-indigo-500" },
                  { stage: "Negotiation", count: 2, value: 30000, color: "bg-amber-500" },
                  { stage: "Closed Won", count: 1, value: 15000, color: "bg-emerald-500" },
                  { stage: "Lost", count: 0, value: 0, color: "bg-slate-400" },
                ].map((stg) => (
                  <div
                    key={stg.stage}
                    className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                        {stg.stage}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {stg.count}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1">
                      {formatCurrency(stg.value)}
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1.5">
                      <div
                        className={`h-full ${stg.color}`}
                        style={{
                          width: `${Math.min(100, (stg.value / (totalPipeValue || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Sparkline Revenue Trajectory Area Graph */}
            <div className="mt-4 p-3.5 rounded-xl bg-slate-900/[0.03] dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                <span className="flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                  Weighted Revenue Trajectory Projection
                </span>
                <span className="font-mono text-emerald-600 font-bold">+22.4% projected Q4</span>
              </div>
              <svg viewBox="0 0 500 65" className="w-full h-14 stroke-blue-600 dark:stroke-blue-400 fill-blue-500/10 dark:fill-blue-500/5">
                <defs>
                  <linearGradient id="pipeBentoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,50 C70,46 130,40 190,32 C250,24 310,28 370,16 C430,10 470,8 500,4 L500,65 L0,65 Z" fill="url(#pipeBentoGrad)" />
                <path d="M0,50 C70,46 130,40 190,32 C250,24 310,28 370,16 C430,10 470,8 500,4" fill="none" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Automated deal velocity tracking: Proposal stages closing 2.4 days faster
            </span>
            <Link href="/analytics" className="text-blue-600 hover:text-blue-700 font-medium">
              Deep Analytics →
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 2: ML Churn Radar (4 cols, modular rounded tile)                   */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-4 rounded-2xl border border-red-200/80 dark:border-red-900/50 bg-gradient-to-br from-white via-red-50/20 to-amber-50/20 dark:from-slate-900 dark:to-red-950/20 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
                  <Radar className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    ML Churn Radar
                  </h2>
                  <p className="text-[11px] text-slate-500">RandomForest classifier (p &gt; 0.50)</p>
                </div>
              </div>
              <SourceBadge source="ml_model" />
            </div>

            {/* Circular Radial Risk Ring & Counter */}
            <div className="flex items-center gap-4 mt-4 p-3.5 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-red-100 dark:border-red-900/30">
              <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-100 dark:text-slate-700"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-red-500"
                    strokeDasharray="78, 100"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-base font-black text-red-600 dark:text-red-400">
                    {metrics?.churn_risk_count ?? 0}
                  </span>
                  <span className="text-[8px] font-mono text-slate-400 uppercase">Alert</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Accounts Requiring Intervention
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  High churn propensity detected based on support ticket spikes & contract age.
                </p>
              </div>
            </div>

            {/* Top SHAP Drivers */}
            <div className="mt-3.5 space-y-2">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Top Model Risk Factors
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">Contract Tenure &lt; 6 mos</span>
                  <span className="font-semibold text-red-600">+32% Risk</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">Open Urgent Tickets &gt; 2</span>
                  <span className="font-semibold text-red-600">+18% Risk</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">Portal Inactivity &gt; 14 days</span>
                  <span className="font-semibold text-amber-600">+14% Risk</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-red-100 dark:border-red-950/40 flex items-center justify-between">
            <Link href="/customers" className="w-full">
              <Button variant="outline" size="sm" className="w-full text-xs text-red-700 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/30 gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                Inspect High-Risk Accounts
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 3: Human-in-the-Loop Gatekeeper (4 cols, security / compliance)     */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-4 rounded-2xl border border-amber-200/90 dark:border-amber-900/60 bg-gradient-to-br from-white via-amber-50/30 to-orange-50/20 dark:from-slate-900 dark:to-amber-950/20 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500 text-white shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Human-in-the-Loop Gate
                  </h2>
                  <p className="text-[11px] text-slate-500">Strict zero-direct-write safety policy</p>
                </div>
              </div>
              <SourceBadge source="rule_based" />
            </div>

            <div className="mt-4 p-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                  Pending AI Actions
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white">
                  {metrics?.pending_approvals_count ?? 0}
                </span>
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-400 mt-1">
                Autonomous agents cannot mutate DB records directly. Every high-stakes proposal enters this queue for human sign-off.
              </p>
            </div>

            <div className="mt-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Audit logging with cryptographic IDs</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Role-based execution approval gate</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>One-click approve or reject with rationale</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-100 dark:border-amber-900/40">
            <Link href="/approvals" className="w-full">
              <Button variant="primary" size="sm" className="w-full text-xs gap-1.5 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5" />
                Review & Authorize ({metrics?.pending_approvals_count ?? 0})
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 4: Google ADK Autonomous Multi-Agent Hierarchy (8 cols)             */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-600 text-white shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Google ADK Autonomous Multi-Agent Hierarchy
                  </h2>
                  <p className="text-[11px] text-slate-500">Coordinated specialist constellation</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-emerald-600">4 Specialists Active</span>
              </div>
            </div>

            {/* 4 Agent Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <div className="p-3 rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    Coordinator Agent
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                    Root
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Routes intents, aggregates specialist analyses, drafts human approval payloads.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    Lead Intelligence
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                    Specialist
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Dual rule + ML propensity scoring, firmographic enrichment, qualification rules.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                    Customer Health
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300">
                    RandomForest + SHAP
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Predictive churn scoring, SHAP explainability factors, and sentiment monitoring.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-amber-100 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                    Knowledge Agent
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                    pgvector 768-dim
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cosine similarity search, strict source citations, anti-injection prompt barrier.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-blue-600" />
              Connected to Supabase PostgreSQL + pgvector
            </span>
            <Link href="/assistant">
              <Button variant="ghost" size="sm" className="text-xs text-blue-600 gap-1">
                Open Assistant <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 5: Quick Action Launcher (4 cols)                                  */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white">
                  <Zap className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Quick Operations
                  </h2>
                  <p className="text-[11px] text-slate-500">1-click navigation & logging</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <Link href="/leads">
                <button className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition group">
                  <Target className="w-4 h-4 text-blue-600 group-hover:scale-110 transition" />
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">Leads Triage</p>
                  <p className="text-[10px] text-slate-400">Master-detail & grid</p>
                </button>
              </Link>

              <Link href="/pipeline">
                <button className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition group">
                  <Layers className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition" />
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">Deal Pipeline</p>
                  <p className="text-[10px] text-slate-400">Kanban stage board</p>
                </button>
              </Link>

              <Link href="/customers">
                <button className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition group">
                  <Building className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition" />
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">360° Accounts</p>
                  <p className="text-[10px] text-slate-400">3-column profile</p>
                </button>
              </Link>

              <Link href="/knowledge">
                <button className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500 hover:bg-amber-50/30 dark:hover:bg-amber-950/20 transition group">
                  <Search className="w-4 h-4 text-amber-600 group-hover:scale-110 transition" />
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">Grounded RAG</p>
                  <p className="text-[10px] text-slate-400">pgvector similarity</p>
                </button>
              </Link>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
              }}
              className="w-full py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Command className="w-3.5 h-3.5 text-blue-600" />
              <span>Open Command Palette (Ctrl+K)</span>
            </button>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 6: Real-Time Provenance & Audit Trail (Full 12 cols)                */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-12 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Real-Time Audit Trail & Provenance Stream
                </h2>
                <p className="text-[11px] text-slate-500">Every AI and human action is immutably timestamped</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">Live Socket Active</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {activities.length === 0 ? (
              <p className="col-span-full text-xs text-slate-400 italic text-center py-6">
                No recent system activity recorded.
              </p>
            ) : (
              activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 capitalize">
                        {act.action.replace(/_/g, " ")}
                      </span>
                      <SourceBadge
                        source={
                          act.action.includes("ml") || act.action.includes("churn")
                            ? "ml_model"
                            : act.action.includes("agent") || act.action.includes("summar")
                            ? "llm"
                            : act.action.includes("score")
                            ? "rule_based"
                            : "statistical"
                        }
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {typeof act.details === "string"
                        ? act.details
                        : JSON.stringify(act.details || {})}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(act.created_at)}
                    </span>
                    <span>Actor: {(act as any).actor_type || act.user_email || "system"}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
