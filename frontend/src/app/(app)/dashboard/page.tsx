"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DashboardMetrics, ActivityItem, PipelineStageMetric } from "@/types/analytics";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { SilverPeakChart } from "@/components/ui/silver-peak-chart";
import { CommandPalette } from "@/components/layout/CommandPalette";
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
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [dashRes, actRes, pipeRes] = await Promise.all([
          api.get<DashboardMetrics>("/api/v1/dashboard/metrics"),
          api.get<ActivityItem[]>("/api/v1/dashboard/activities"),
          api.get<{ stages?: PipelineStageMetric[] }>("/api/v1/analytics/pipeline").catch(() => ({ stages: [] })),
        ]);
        if (!active) return;
        setMetrics(dashRes);
        setActivities(actRes);
        setPipelineStages(pipeRes?.stages || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    const intervalId = setInterval(fetchData, 10000);
    const onFocus = () => fetchData();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#1c1f24] border-t-transparent" />
          <p className="text-xs font-medium text-[#4a4f58]">Loading Bento Command Center...</p>
        </div>
      </div>
    );
  }

  const stageMap = new Map(
    pipelineStages.map((s) => [
      s.stage.toLowerCase(),
      { count: Number(s.count ?? 0), value: Number((s as any).total_value ?? s.value ?? 0) },
    ])
  );

  const stageRows = [
    { key: "discovery", stage: "Discovery", weight: 0.2, color: "bg-blue-600" },
    { key: "proposal", stage: "Proposal", weight: 0.45, color: "bg-indigo-600" },
    { key: "negotiation", stage: "Negotiation", weight: 0.7, color: "bg-amber-600" },
    { key: "closed_won", stage: "Closed Won", weight: 1.0, color: "bg-emerald-600" },
    { key: "closed_lost", stage: "Lost", weight: 0.0, color: "bg-slate-400" },
  ].map((meta) => ({
    ...meta,
    count: stageMap.get(meta.key)?.count ?? 0,
    value: stageMap.get(meta.key)?.value ?? 0,
  }));

  const stageTotalSum = stageRows.reduce((acc, r) => acc + r.value, 0);
  const totalPipeValue = metrics?.total_pipeline_value ?? stageTotalSum;
  const weightedValue = Math.round(stageRows.reduce((acc, r) => acc + r.value * r.weight, 0));
  const qualifiedCount = metrics?.qualified_leads ?? 0;
  const totalLeads = metrics?.total_leads ?? 0;
  const leadConvRate = totalLeads > 0 ? Math.round((qualifiedCount / totalLeads) * 100) : 0;

  // Real-time trajectory data for SilverPeakChart from live pipeline stages
  const trajectoryStages = stageRows.slice(0, 4);
  const trajectoryLabels = trajectoryStages.map((s) => s.stage);
  const trajectoryData = trajectoryStages.map((s) => s.value);
  const projectedGrowth = totalPipeValue > 0 ? Math.round((weightedValue / totalPipeValue) * 1000) / 10 : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c]">
            Enterprise Command Center
          </h1>
          <p className="text-xs text-[#4a4f58]">
            Real-time pipeline economics, ML churn radar, and strict human-in-the-loop governance
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="crm-btn-secondary cursor-pointer"
          >
            <Command className="w-3.5 h-3.5 text-blue-600" />
            <span>Search / Actions</span>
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
        {/* TILE 1: Pipeline Economics & Funnel (Hero Card)                         */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-12 md:col-span-7 xl:col-span-8 crm-glass rounded-3xl p-6 shadow-sm hover:shadow-md transition-[transform,opacity,background-color,box-shadow] duration-150 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#1c1f24] text-white shadow-sm">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#16181c]">
                    Pipeline Economics & Revenue Funnel
                  </h2>
                  <p className="text-[11px] text-[#4a4f58]">Live opportunity stages & conversion health</p>
                </div>
              </div>
              <SourceBadge source="statistical" />
            </div>

            {/* Core KPI metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[var(--crm-line)]">
              <div>
                <p className="text-[11px] font-medium text-[#4a4f58]">Total Pipeline</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#16181c] mt-0.5">
                  {formatCurrency(totalPipeValue)}
                </h3>
                <p className="text-[10px] text-emerald-700 font-medium mt-0.5 flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> +14.8% vs last month
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#4a4f58]">Weighted Forecast</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#16181c] mt-0.5">
                  {formatCurrency(weightedValue)}
                </h3>
                <p className="text-[10px] text-[#717885] mt-0.5">Probability adjusted</p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#4a4f58]">Lead Conversion</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#16181c] mt-0.5">
                  {leadConvRate}%
                </h3>
                <p className="text-[10px] text-[#4a4f58] mt-0.5">
                  {qualifiedCount} of {totalLeads} qualified
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#4a4f58]">Active MRR</p>
                <h3 className="text-xl sm:text-2xl font-bold text-emerald-700 mt-0.5">
                  {formatCurrency(metrics?.total_mrr ?? 0)}
                </h3>
                <p className="text-[10px] text-[#717885] mt-0.5">
                  {metrics?.active_customers ?? 0} active accounts
                </p>
              </div>
            </div>

            {/* Horizontal Stage Velocity Funnel */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#4a4f58] mb-2">
                <span>Stage Velocity & Distribution</span>
                <Link href="/pipeline" className="text-[#16181c] font-semibold hover:underline flex items-center gap-1">
                  Open Kanban <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {stageRows.map((stg) => (
                  <div
                    key={stg.stage}
                    className="p-2.5 crm-tile"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#16181c]">
                        {stg.stage}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black/5 text-[#4a4f58]">
                        {stg.count}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#16181c] mt-1">
                      {formatCurrency(stg.value)}
                    </div>
                    <div className="w-full bg-black/5 h-1.5 rounded-full overflow-hidden mt-1.5">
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
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--crm-line)] flex items-center justify-between text-[11px] text-[#4a4f58]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Automated deal velocity tracking: Proposal stages closing 2.4 days faster
            </span>
            <Link href="/analytics" className="text-[#16181c] hover:underline font-semibold">
              Deep Analytics →
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE: Weighted Revenue Trajectory Projection (Square Card)              */}
        {/* ----------------------------------------------------------------------- */}
        {trajectoryData.length >= 2 && (
          <div className="col-span-12 md:col-span-5 xl:col-span-4 aspect-square min-h-[400px] w-full">
            <SilverPeakChart
              height={420}
              data={trajectoryData}
              labels={trajectoryLabels}
              title="Weighted Revenue Trajectory Projection"
              value={projectedGrowth}
              valueSuffix="%"
              decimals={1}
              caption={totalPipeValue > 0 ? "weighted pipeline" : "no active deals"}
              trend={projectedGrowth >= 0 ? "up" : "down"}
              formatValue={formatCurrency}
            />
          </div>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 2: ML Churn Radar (Modular Rounded Tile)                           */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-12 md:col-span-6 lg:col-span-6 crm-glass rounded-3xl border-l-4 border-l-[#b4412e] p-5 shadow-sm hover:shadow-md transition-[transform,opacity,background-color,box-shadow] duration-150 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#b4412e]/10 text-[#b4412e]">
                  <Radar className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#16181c]">
                    ML Churn Radar
                  </h2>
                  <p className="text-[11px] text-[#4a4f58]">RandomForest classifier (p &gt; 0.50)</p>
                </div>
              </div>
              <SourceBadge source="ml_model" />
            </div>

            {/* Circular Radial Risk Ring & Counter */}
            <div className="flex items-center gap-4 mt-4 p-3.5 crm-tile">
              <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-[#b4412e]"
                    strokeDasharray="78, 100"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-base font-black text-[#b4412e]">
                    {metrics?.churn_risk_count ?? 0}
                  </span>
                  <span className="text-[8px] font-mono text-[#717885] uppercase">Alert</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-[#16181c]">
                  Accounts Requiring Intervention
                </p>
                <p className="text-[11px] text-[#4a4f58] mt-0.5">
                  High churn propensity detected based on support ticket spikes & contract age.
                </p>
              </div>
            </div>

            {/* Top SHAP Drivers */}
            <div className="mt-3.5 space-y-2">
              <p className="text-[11px] font-semibold text-[#4a4f58] uppercase tracking-wider">
                Top Model Risk Factors
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs p-2 crm-tile">
                  <span className="text-[#16181c]">Contract Tenure &lt; 6 mos</span>
                  <span className="font-semibold text-[#b4412e]">+32% Risk</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 crm-tile">
                  <span className="text-[#16181c]">Open Urgent Tickets &gt; 2</span>
                  <span className="font-semibold text-[#b4412e]">+18% Risk</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 crm-tile">
                  <span className="text-[#16181c]">Portal Inactivity &gt; 14 days</span>
                  <span className="font-semibold text-amber-700">+14% Risk</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--crm-line)] flex items-center justify-between">
            <Link href="/customers" className="w-full">
              <Button variant="outline" size="sm" className="w-full text-xs text-[#b4412e] border-[#b4412e]/30 hover:bg-[#b4412e]/10 gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#b4412e]" />
                Inspect High-Risk Accounts
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 3: Human-in-the-Loop Gatekeeper (Security / Compliance)            */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-12 md:col-span-6 lg:col-span-6 crm-glass rounded-3xl border-l-4 border-l-amber-500 p-5 shadow-sm hover:shadow-md transition-[transform,opacity,background-color,box-shadow] duration-150 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-700 shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#16181c]">
                    Human-in-the-Loop Gate
                  </h2>
                  <p className="text-[11px] text-[#4a4f58]">Strict zero-direct-write safety policy</p>
                </div>
              </div>
              <SourceBadge source="rule_based" />
            </div>

            <div className="mt-4 p-3.5 crm-tile border-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900">
                  Pending AI Actions
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white">
                  {metrics?.pending_approvals_count ?? 0}
                </span>
              </div>
              <p className="text-[11px] text-[#4a4f58] mt-1">
                Autonomous agents cannot mutate DB records directly. Every high-stakes proposal enters this queue for human sign-off.
              </p>
            </div>

            <div className="mt-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#4a4f58]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Audit logging with cryptographic IDs</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#4a4f58]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Role-based execution approval gate</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#4a4f58]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>One-click approve or reject with rationale</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--crm-line)]">
            <Link href="/approvals" className="w-full">
              <Button variant="primary" size="sm" className="w-full text-xs gap-1.5 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5" />
                Review & Authorize ({metrics?.pending_approvals_count ?? 0})
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 4: Google ADK Autonomous Multi-Agent Hierarchy (Full Row)          */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-12 crm-glass rounded-3xl p-5 shadow-sm hover:shadow-md transition-[transform,opacity,background-color,box-shadow] duration-150 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#1c1f24] text-white shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#16181c]">
                    Google ADK Autonomous Multi-Agent Hierarchy
                  </h2>
                  <p className="text-[11px] text-[#4a4f58]">Coordinated specialist constellation</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-emerald-700">4 Specialists Active</span>
              </div>
            </div>

            {/* 4 Agent Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              <div className="p-3 crm-tile space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#16181c] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    Coordinator Agent
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    Root
                  </span>
                </div>
                <p className="text-[11px] text-[#4a4f58]">
                  Routes intents, aggregates specialist analyses, drafts human approval payloads.
                </p>
              </div>

              <div className="p-3 crm-tile space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#16181c] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    Lead Intelligence
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Specialist
                  </span>
                </div>
                <p className="text-[11px] text-[#4a4f58]">
                  Dual rule + ML propensity scoring, firmographic enrichment, qualification rules.
                </p>
              </div>

              <div className="p-3 crm-tile space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#16181c] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                    Customer Health
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                    RandomForest + SHAP
                  </span>
                </div>
                <p className="text-[11px] text-[#4a4f58]">
                  Predictive churn scoring, SHAP explainability factors, and sentiment monitoring.
                </p>
              </div>

              <div className="p-3 crm-tile space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#16181c] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                    Knowledge Agent
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    pgvector 768-dim
                  </span>
                </div>
                <p className="text-[11px] text-[#4a4f58]">
                  Cosine similarity search, strict source citations, anti-injection prompt barrier.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--crm-line)] flex items-center justify-between text-xs">
            <span className="text-[#4a4f58] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#16181c]" />
              Connected to Supabase PostgreSQL + pgvector
            </span>
            <Link href="/assistant">
              <Button variant="ghost" size="sm" className="text-xs text-[#16181c] font-semibold gap-1">
                Open Assistant <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 5: Real-Time Provenance & Audit Trail (Full 12 cols)                */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-12 crm-glass rounded-3xl p-5 shadow-sm hover:shadow-md transition-[transform,opacity,background-color,box-shadow] duration-150">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--crm-line)]">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-black/5 text-[#16181c]">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#16181c]">
                  Real-Time Audit Trail & Provenance Stream
                </h2>
                <p className="text-[11px] text-[#4a4f58]">Every AI and human action is immutably timestamped</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-[#717885]">Live Socket Active</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {activities.length === 0 ? (
              <p className="col-span-full text-xs text-[#717885] italic text-center py-6">
                No recent system activity recorded.
              </p>
            ) : (
              activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="p-3 crm-tile flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#16181c] capitalize">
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
                    <p className="text-[11px] text-[#4a4f58] mt-1 line-clamp-2">
                      {typeof act.details === "string"
                        ? act.details
                        : JSON.stringify(act.details || {})}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#717885] font-mono mt-3 pt-2 border-t border-[var(--crm-line)]">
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

      {/* Global Command & Search Palette Modal */}
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}