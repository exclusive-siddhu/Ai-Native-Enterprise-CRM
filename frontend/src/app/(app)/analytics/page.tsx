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
          api.get<PipelineStageSummary[]>("/api/v1/analytics/pipeline"),
        ]);
        setCustomers(custRes);
        setPipelineSummary(pipeRes);
        if (custRes.length > 0) {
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

  // High/Med/Low churn count
  const highRisk = customers.filter((c) => (c.churn_risk || 0) >= 0.5).length;
  const medRisk = customers.filter((c) => (c.churn_risk || 0) >= 0.25 && (c.churn_risk || 0) < 0.5).length;
  const lowRisk = customers.filter((c) => (c.churn_risk || 0) < 0.25).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Predictive ML & SHAP Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Explainable customer churn drivers, pipeline conversion economics, and model explainability
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge source="ml_model" />
          <SourceBadge source="statistical" />
        </div>
      </div>

      {/* Churn Risk Portfolio Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-red-200 bg-red-50/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-red-700">High Churn Risk (&gt;50%)</p>
              <h3 className="text-2xl font-bold text-red-900 mt-1">{highRisk} Accounts</h3>
              <p className="text-[11px] text-red-600 mt-1">Requires immediate executive intervention</p>
            </div>
            <div className="p-3 bg-red-100 text-red-700 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-700">Medium Risk (25% - 50%)</p>
              <h3 className="text-2xl font-bold text-amber-900 mt-1">{medRisk} Accounts</h3>
              <p className="text-[11px] text-amber-600 mt-1">Schedule health check & usage review</p>
            </div>
            <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
              <TrendingDown className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-700">Healthy Accounts (&lt;25%)</p>
              <h3 className="text-2xl font-bold text-emerald-900 mt-1">{lowRisk} Accounts</h3>
              <p className="text-[11px] text-emerald-600 mt-1">Prime candidates for expansion</p>
            </div>
            <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
              <PieChart className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: SHAP Feature Importance Explainer + Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: SHAP Explanation */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-purple-600" />
                  <CardTitle className="text-base">Explainable ML: SHAP Feature Attribution</CardTitle>
                </div>
                <CardDescription className="text-xs mt-1">
                  Class 1 log-odds TreeExplainer attribution for RandomForest Churn Model
                </CardDescription>
              </div>

              {/* Customer Selector */}
              <div className="w-64">
                <Select
                  value={selectedCustomerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="text-xs"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name} ({c.churn_risk ? (c.churn_risk * 100).toFixed(0) : 0}%)
                    </option>
                  ))}
                </Select>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {loadingShap ? (
                <div className="p-16 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
                  <p className="text-xs text-slate-400 mt-2">Computing SHAP force values...</p>
                </div>
              ) : !shapData ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No SHAP data available for this customer.
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Summary Metric Header */}
                  <div className="flex flex-wrap items-center justify-between p-3 rounded-lg bg-slate-50 border gap-3">
                    <div>
                      <span className="text-xs text-slate-500">Target Account</span>
                      <p className="text-sm font-bold text-slate-900">{shapData.customer_name}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Churn Probability</span>
                      <p className="text-sm font-bold text-red-600">
                        {(shapData.churn_probability * 100).toFixed(1)}% ({shapData.risk_category})
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Baseline Rate</span>
                      <p className="text-sm font-mono text-slate-700">
                        {(shapData.baseline_risk * 100).toFixed(1)}%
                      </p>
                    </div>
                    <SourceBadge source={shapData.source_type} />
                  </div>

                  {/* SHAP Waterfall / Feature Impact Bars */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Feature Impact on Churn Risk
                    </h4>

                    <div className="space-y-2">
                      {shapData.top_features.map((feat, idx) => {
                        const isRisk = feat.direction === "increases_risk";
                        const pctImpact = Math.min(Math.abs(feat.impact) * 150, 100);

                        return (
                          <div key={idx} className="p-2.5 rounded-lg border border-slate-100 bg-white">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-semibold text-slate-800 capitalize">
                                {feat.feature.replace(/_/g, " ")}
                              </span>
                              <span className="font-mono text-slate-500 text-[11px]">
                                Val: {feat.value.toFixed(1)} · SHAP:{" "}
                                <strong className={isRisk ? "text-red-600" : "text-emerald-600"}>
                                  {feat.impact > 0 ? "+" : ""}
                                  {feat.impact.toFixed(3)}
                                </strong>
                              </span>
                            </div>

                            {/* Bar representation */}
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                              <div
                                style={{ width: `${Math.max(pctImpact, 5)}%` }}
                                className={`h-full rounded-full transition-all ${
                                  isRisk ? "bg-red-500 ml-auto" : "bg-emerald-500 mr-auto"
                                }`}
                              />
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1">
                              {isRisk ? "Increases risk of churning" : "Protective factor against churn"}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Col: Pipeline Funnel Breakdown */}
        <div>
          <Card className="h-full">
            <CardHeader className="pb-2 border-b">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-base">Pipeline Stage Funnel</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Deal distribution and capital density across stages
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {pipelineSummary.map((stage) => (
                <div key={stage.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 capitalize">
                      {stage.stage.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono font-medium text-slate-700">
                      {formatCurrency(stage.value)} ({stage.count} deals)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          (stage.value / (pipelineSummary.reduce((a, b) => a + b.value, 0) || 1)) * 100,
                          100
                        )}%`,
                      }}
                      className="h-full bg-blue-600 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
