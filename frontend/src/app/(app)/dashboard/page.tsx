"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DashboardMetrics, ActivityItem } from "@/types/analytics";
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
} from "lucide-react";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, actRes] = await Promise.all([
          api.get<DashboardMetrics>("/api/v1/dashboard/metrics"),
          api.get<ActivityItem[]>("/api/v1/dashboard/activities"),
        ]);
        setMetrics(dashRes);
        setActivities(actRes);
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
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Enterprise Command Center
          </h1>
          <p className="text-sm text-slate-500">
            Real-time pipeline analytics, AI agents intelligence, and human approval queue
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/assistant">
            <Button variant="outline" size="sm" className="gap-2">
              <Bot className="w-4 h-4 text-blue-600" />
              Chat Assistant
            </Button>
          </Link>
          <Link href="/approvals">
            <Button variant="primary" size="sm" className="gap-2">
              <ShieldCheck className="w-4 h-4" />
              Approval Center ({metrics?.pending_approvals_count ?? 0})
            </Button>
          </Link>
        </div>
      </div>

      {/* Provenance source badge */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">System Source Provenance:</span>
        <SourceBadge source={metrics?.source_type || "rule_based"} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Leads</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics?.total_leads ?? 0}</h3>
              <p className="text-[11px] text-blue-600 mt-1 flex items-center gap-1">
                <Target className="w-3 h-3" /> {metrics?.qualified_leads ?? 0} Qualified
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Customers</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics?.active_customers ?? 0}</h3>
              <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> MRR {formatCurrency(metrics?.total_mrr ?? 0)}
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Building className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Pipeline Value</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(metrics?.total_pipeline_value ?? 0)}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">Weighted opportunities</p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-amber-200 bg-amber-50/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-amber-700">Accounts at Churn Risk</p>
              <h3 className="text-2xl font-bold text-amber-900 mt-1">{metrics?.churn_risk_count ?? 0}</h3>
              <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> ML Probability &gt; 50%
              </p>
            </div>
            <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grid: AI Agents Health & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: AI Agent Ecosystem Status */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-base">Google ADK Agent Hierarchy</CardTitle>
              </div>
              <Link href="/agents">
                <Button variant="ghost" size="sm" className="text-xs text-blue-600 gap-1">
                  View Agent Ops <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-900">Coordinator Agent</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">Root</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Routes user intents, aggregates specialist outputs, and drafts proposed actions.
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-900">Lead Intelligence</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">Specialist</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Dual scoring (rule + ML), engagement signals, and qualification heuristics.
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-900">Customer Intelligence</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">Specialist</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Health monitoring, RandomForest churn risk, and SHAP explainability.
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-900">Knowledge Agent</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">RAG Grounded</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    768-dim pgvector cosine similarity search, citation verification, and anti-injection.
                  </p>
                </div>
              </div>

              {/* Approval Gate Highlight */}
              <div className="mt-4 p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <strong className="text-amber-900 font-semibold">Strict Human-in-the-Loop Gate Enforced:</strong>
                  <p className="text-amber-800 mt-0.5">
                    Agents hold zero direct write privileges. When an agent suggests an action (follow-up task, deal stage change, or email), it enters the Approval Center in `pending` state until an authorized manager executes it.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Col: Live Audit & Activity Stream */}
        <div>
          <Card className="h-full flex flex-col">
            <CardHeader className="pb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-500" />
                <CardTitle className="text-base">Audit Trail</CardTitle>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Live</span>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto max-h-[350px] space-y-3">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No activity recorded yet.</p>
              ) : (
                activities.slice(0, 10).map((act) => (
                  <div key={act.id} className="text-xs border-b border-slate-100 pb-2 last:border-0">
                    <div className="flex items-center justify-between font-medium text-slate-800">
                      <span className="capitalize">{act.action.replace("_", " ")}</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {formatDateTime(act.created_at)}
                      </span>
                    </div>
                    {act.details && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {typeof act.details === "string" ? act.details : JSON.stringify(act.details)}
                      </p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
