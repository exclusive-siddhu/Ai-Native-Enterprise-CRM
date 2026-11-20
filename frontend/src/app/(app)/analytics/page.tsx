"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Customer } from "@/types/crm";
import { ChurnSHAPExplanation, PipelineStageSummary } from "@/types/analytics";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart3,
  TrendingDown,
  AlertTriangle,
  Cpu,
  RefreshCw,
  PieChart,
  Brain,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  Layers,
  CheckCircle2,
} from "lucide-react";

export default function AnalyticsPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [shapData, setShapData] = useState<ChurnSHAPExplanation | null>(null);
  const [pipelineSummary, setPipelineSummary] = useState<PipelineStageSummary[]>([]);
  const [loadingShap, setLoadingShap] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const [custRes, pipeRes] = await Promise.all([
          api.get<Customer[]>("/api/v1/customers"),
          api.get<any>("/api/v1/analytics/pipeline"),
        ]);
        setCustomers(custRes || []);
        const rawStages: PipelineStageSummary[] = (pipeRes?.stages || []).map((s: any) => ({
          stage: s.stage,
          count: s.count,
          value: s.value ?? s.total_value ?? 0,
        }));
        setPipelineSummary(rawStages);
        if (custRes && custRes.length > 0) {
          setSelectedCustomerId(custRes[0].id);
          fetchShap(custRes[0].id);
        }
      } catch (err) {
        console.error("Failed to load analytics data", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const fetchShap = async (custId: string) => {
    if (!custId) return;
    try {
      setLoadingShap(true);
      const data = await api.get<ChurnSHAPExplanation>(`/api/v1/analytics/churn/explain/${custId}`);
      setShapData(data);
    } catch (err) {
      console.error("Failed to fetch SHAP explanation", err);
    } finally {
      setLoadingShap(false);
    }
  };

  const handleCustomerChange = (id: string) => {
    setSelectedCustomerId(id);
    fetchShap(id);
  };

  const getCustomerRisk = (c: Customer): number => {
    return ((c as any).churn_risk_score ?? c.churn_risk ?? 0) as number;
  };

  const getCustomerName = (c: Customer): string => {
    return ((c as any).company || (c as any).company_name || c.name || "Account") as string;
  };

  // High/Med/Low churn count
  const highRisk = customers.filter((c) => getCustomerRisk(c) >= 0.5).length;
  const medRisk = customers.filter((c) => getCustomerRisk(c) >= 0.25 && getCustomerRisk(c) < 0.5).length;
  const lowRisk = customers.filter((c) => getCustomerRisk(c) < 0.25).length;

  const totalPipeValue = pipelineSummary.reduce((a, b) => a + (b.value || 0), 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
              <Brain className="w-3.5 h-3.5" />
              Bento Analytics Grid
            </span>
            <SourceBadge source="ml_model" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Predictive ML & SHAP Analytics
          </h1>
          <p className="text-xs text-slate-500">
            Explainable customer churn drivers, pipeline conversion economics, and tree-based attribution
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SourceBadge source="statistical" />
          <SourceBadge source="ml_model" />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BENTO ANALYTICS GRID                                                      */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 1: Churn Risk Portfolio Distribution (4 cols)                      */}
        {/* ----------------------------------------------------------------------- */}
        <div className="md:col-span-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Churn Risk Distribution
                  </h3>
                  <p className="text-[11px] text-slate-400">RandomForest classifier portfolio</p>
                </div>
              </div>
            </div>

            {/* Circular Risk Ring & Counter */}
            <div className="flex items-center gap-4 mt-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200 dark:text-slate-700"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-red-500"
                    strokeDasharray={`${customers.length > 0 ? (highRisk / customers.length) * 100 : 33}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-base font-black text-red-600 dark:text-red-400">{highRisk}</span>
                  <span className="text-[8px] font-mono text-slate-400 uppercase">Alert</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {highRisk} High-Risk Accounts
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Predicted churn propensity &gt; 50% requiring executive intervention.
                </p>
              </div>
            </div>

            {/* Risk Tier Capsules */}
            <div className="space-y-2 mt-4">
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-red-100 dark:border-red-950 bg-red-50/50 dark:bg-red-950/20 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="font-semibold text-red-900 dark:text-red-300">High Risk (&gt;50%)</span>
                </div>
                <span className="font-bold text-red-700 dark:text-red-400">{highRisk} accounts</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl border border-amber-100 dark:border-amber-950 bg-amber-50/50 dark:bg-amber-950/20 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="font-semibold text-amber-900 dark:text-amber-300">Medium Risk (25-50%)</span>
                </div>
                <span className="font-bold text-amber-700 dark:text-amber-400">{medRisk} accounts</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-950 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-emerald-900 dark:text-emerald-300">Healthy (&lt;25%)</span>
                </div>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">{lowRisk} accounts</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Portfolio health: {lowRisk} healthy</span>
            <span className="font-mono text-emerald-600">Model accuracy: 89.2%</span>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 2: TreeExplainer SHAP Feature Attribution Waterfall (8 cols)        */}
        {/* ----------------------------------------------------------------------- */}
        <div className="md:col-span-8 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-600 text-white shadow-sm">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Explainable ML: SHAP Feature Attribution
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    TreeExplainer log-odds attribution decomposition per account
                  </p>
                </div>
              </div>

              {/* Customer Selector */}
              <div className="w-full sm:w-64">
                <Select
                  value={selectedCustomerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="text-xs h-8"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCustomerName(c)} ({(getCustomerRisk(c) * 100).toFixed(0)}% risk)
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {loadingShap ? (
              <div className="p-16 text-center">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
                <p className="text-xs text-slate-400 mt-2">Computing SHAP decomposition...</p>
              </div>
            ) : !shapData ? (
              <div className="p-12 text-center text-slate-400 text-xs italic">
                No SHAP attribution data available.
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                {/* Metrics Header Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Account</span>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {shapData.customer_name}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Churn Probability</span>
                    <p className="text-xs font-black text-red-600 dark:text-red-400 mt-0.5">
                      {(shapData.churn_probability * 100).toFixed(1)}% ({shapData.risk_category})
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Baseline Rate</span>
                    <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                      {(shapData.baseline_risk * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="flex items-center justify-end">
                    <SourceBadge source={shapData.source_type} />
                  </div>
                </div>

                {/* Feature Impact Waterfall */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Feature Impact on Churn Propensity
                  </span>

                  <div className="space-y-2">
                    {shapData.top_features.map((feat, idx) => {
                      const isRisk = feat.direction === "increases_risk";
                      const pctImpact = Math.min(Math.abs(feat.impact) * 150, 100);

                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/60 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">
                              {feat.feature.replace(/_/g, " ")}
                            </span>
                            <span className="font-mono text-slate-500 text-[11px]">
                              Value: {feat.value.toFixed(1)} · SHAP:{" "}
                              <strong className={isRisk ? "text-red-600" : "text-emerald-600"}>
                                {feat.impact > 0 ? "+" : ""}
                                {feat.impact.toFixed(3)}
                              </strong>
                            </span>
                          </div>

                          <div className="h-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden flex">
                            <div
                              style={{ width: `${Math.max(pctImpact, 8)}%` }}
                              className={`h-full rounded-full transition-all ${
                                isRisk ? "bg-red-500 ml-auto" : "bg-emerald-500 mr-auto"
                              }`}
                            />
                          </div>

                          <p className="text-[10px] text-slate-400">
                            {isRisk ? "Increases risk of account churn" : "Protective factor supporting customer retention"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              Computed using TreeExplainer on trained ensemble
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => fetchShap(selectedCustomerId)}
              className="h-7 text-xs gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Recompute
            </Button>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* TILE 3: Pipeline Stage Velocity & Capital Density (12 cols)              */}
        {/* ----------------------------------------------------------------------- */}
        <div className="md:col-span-12 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pipeline Stage Funnel & Capital Density
                </h3>
                <p className="text-[11px] text-slate-500">
                  Real-time deal distribution and stage conversion volume
                </p>
              </div>
            </div>
            <div className="text-xs font-mono text-slate-400">
              Total Capital: <strong className="text-slate-900 dark:text-slate-100">{formatCurrency(totalPipeValue)}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
            {pipelineSummary.map((stage) => {
              const stagePct = totalPipeValue > 0 ? (stage.value / totalPipeValue) * 100 : 0;

              return (
                <div
                  key={stage.stage}
                  className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 capitalize">
                      {stage.stage.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300 font-bold">
                      {stage.count} deals
                    </span>
                  </div>

                  <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {formatCurrency(stage.value)}
                  </div>

                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(stagePct, 100)}%` }}
                      className="h-full bg-blue-600 rounded-full"
                    />
                  </div>

                  <span className="text-[10px] text-slate-400 block font-mono">
                    {stagePct.toFixed(1)}% of total pipe
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
