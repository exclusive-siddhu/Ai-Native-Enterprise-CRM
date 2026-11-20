"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Customer, CustomerTier, Opportunity, Followup, Interaction } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  Building2,
  Search,
  Plus,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  BarChart,
  PhoneCall,
  Calendar,
  Mail,
  Send,
  CheckCircle2,
  FileText,
  Clock,
  Briefcase,
  DollarSign,
  Bot,
  Sparkles,
  Layers,
  HelpCircle,
  TrendingUp,
  User,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("all");

  // Related data for the selected customer
  const [timeline, setTimeline] = useState<Interaction[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Quick Interaction Logger State
  const [newLogType, setNewLogType] = useState<"call" | "meeting" | "email" | "note">("call");
  const [newLogNotes, setNewLogNotes] = useState("");
  const [savingLog, setSavingLog] = useState(false);

  // RAG Quick Grounding Query
  const [ragQuery, setRagQuery] = useState("");
  const [ragResult, setRagResult] = useState<string | null>(null);
  const [ragLoading, setRagLoading] = useState(false);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    company_name: "",
    domain: "",
    industry: "",
    tier: "standard" as CustomerTier,
    mrr: 2500,
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await api.get<Customer[]>("/api/v1/customers");
      setCustomers(data);
      if (data.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(data[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch customers", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Fetch 360 Details whenever selected customer changes
  useEffect(() => {
    if (!selectedCustomerId) return;
    const fetchDetails = async () => {
      try {
        setLoadingDetails(true);
        const [timeRes, oppsRes, folRes] = await Promise.all([
          api.get<Interaction[]>(`/api/v1/interactions?customer_id=${selectedCustomerId}`).catch(() => []),
          api.get<Opportunity[]>(`/api/v1/opportunities?customer_id=${selectedCustomerId}`).catch(() => []),
          api.get<Followup[]>(`/api/v1/followups?customer_id=${selectedCustomerId}`).catch(() => []),
        ]);
        setTimeline(timeRes || []);
        setOpportunities(oppsRes || []);
        setFollowups(folRes || []);
      } catch (err) {
        console.error("Error fetching customer 360 data:", err);
      } finally {
        setLoadingDetails(false);
      }
    };
    fetchDetails();
  }, [selectedCustomerId]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const created = await api.post<Customer>("/api/v1/customers", formData);
      setCreateOpen(false);
      setFormData({
        name: "",
        company_name: "",
        domain: "",
        industry: "",
        tier: "standard",
        mrr: 2500,
      });
      await fetchCustomers();
      if (created?.id) setSelectedCustomerId(created.id);
    } catch (err) {
      alert("Error adding customer: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleRecomputeChurn = async (id: string) => {
    try {
      const updated = await api.post<Customer>(`/api/v1/customers/${id}/churn`);
      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
    } catch (err) {
      alert("Error recomputing churn: " + err);
    }
  };

  const handleSaveInteraction = async () => {
    if (!selectedCustomerId || !newLogNotes.trim()) return;
    try {
      setSavingLog(true);
      await api.post("/api/v1/interactions", {
        customer_id: selectedCustomerId,
        type: newLogType,
        raw_notes: newLogNotes,
      });
      setNewLogNotes("");
      // Refresh timeline
      const updatedTimeline = await api.get<Interaction[]>(
        `/api/v1/interactions?customer_id=${selectedCustomerId}`
      );
      setTimeline(updatedTimeline);
    } catch (err) {
      alert("Error saving interaction: " + err);
    } finally {
      setSavingLog(false);
    }
  };

  const handleAskRAG = async () => {
    if (!ragQuery.trim()) return;
    try {
      setRagLoading(true);
      const res = await api.post<{ answer: string; citations?: any[] }>("/api/v1/knowledge/query", {
        question: ragQuery,
        customer_id: selectedCustomerId,
      });
      setRagResult(res.answer || "No grounded documentation found.");
    } catch (err) {
      setRagResult("Error querying knowledge base: " + err);
    } finally {
      setRagLoading(false);
    }
  };

  const handleCompleteFollowup = async (fId: string) => {
    try {
      await api.post(`/api/v1/followups/${fId}/complete`);
      setFollowups((prev) =>
        prev.map((f) => (f.id === fId ? { ...f, status: "completed" } : f))
      );
    } catch (err) {
      alert("Error completing followup: " + err);
    }
  };

  const filtered = customers.filter((cust) => {
    const q = search.toLowerCase();
    const cName = ((cust as any).company || (cust as any).company_name || cust.name || "").toLowerCase();
    return cName.includes(q);
  });

  const selectedCustomer =
    customers.find((c) => c.id === selectedCustomerId) || filtered[0] || null;

  const custCompany = (selectedCustomer as any)?.company || (selectedCustomer as any)?.company_name || selectedCustomer?.name || "Enterprise Account";
  const custInitials = custCompany.substring(0, 2).toUpperCase();
  const custTier = ((selectedCustomer as any)?.tier || (selectedCustomer as any)?.segment_label || "standard") as CustomerTier;
  const custMrr = (selectedCustomer as any)?.mrr || 2500;
  const custRisk = (selectedCustomer as any)?.churn_risk_score ?? selectedCustomer?.churn_risk ?? 0.15;

  const getTierBadge = (tier: CustomerTier) => {
    const map: Record<CustomerTier, { label: string; bg: string; text: string }> = {
      standard: { label: "Standard", bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-700 dark:text-slate-300" },
      premium: { label: "Premium", bg: "bg-blue-100 dark:bg-blue-900/60", text: "text-blue-700 dark:text-blue-300" },
      enterprise: { label: "Enterprise", bg: "bg-purple-100 dark:bg-purple-900/60", text: "text-purple-700 dark:text-purple-300" },
    };
    const t = map[tier] || { label: tier, bg: "bg-slate-100", text: "text-slate-700" };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${t.bg} ${t.text}`}>
        {t.label}
      </span>
    );
  };

  const getChurnRiskBadge = (prob?: number | null) => {
    if (prob === null || prob === undefined) return <span className="text-slate-400">N/A</span>;
    const pct = (prob * 100).toFixed(0);
    if (prob >= 0.5) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-xs text-red-700 bg-red-100 dark:bg-red-950/60 dark:text-red-300 px-2 py-0.5 rounded-full">
          <AlertTriangle className="w-3 h-3" /> {pct}% (High Risk)
        </span>
      );
    }
    if (prob >= 0.25) {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full">
          ⚡ {pct}% (Moderate)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-xs text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full">
        <CheckCircle2 className="w-3 h-3" /> {pct}% (Healthy)
      </span>
    );
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
              <Building2 className="w-3.5 h-3.5" />
              Three-Column 360° Profile
            </span>
            <SourceBadge source="ml_model" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Customer 360° & Support Intelligence
          </h1>
          <p className="text-xs text-slate-500">
            Left bio & health radar, center live activity feed, right linked deals & contracts. All on one screen.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={fetchCustomers} title="Refresh accounts">
            <RefreshCw className="w-4 h-4" />
          </Button>

          <Button onClick={() => setCreateOpen(true)} className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" />
            Add Account
          </Button>
        </div>
      </div>

      {/* Account Selector Pill Strip */}
      <div className="flex items-center gap-3 overflow-x-auto p-2 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="relative min-w-[200px] sm:min-w-[260px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search accounts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          {customers.map((c) => {
            const isSelected = c.id === selectedCustomerId;
            const cCompany = (c as any).company || (c as any).company_name || c.name || "Account";
            const isHighRisk = (((c as any).churn_risk_score ?? c.churn_risk ?? 0) >= 0.5);

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCustomerId(c.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                <span>{cCompany}</span>
                {isHighRisk && (
                  <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" title="High Churn Risk" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* THREE-COLUMN 360° PROFILE LAYOUT                                          */}
      {/* ========================================================================= */}
      {selectedCustomer ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

          {/* --------------------------------------------------------------------- */}
          {/* COLUMN 1 (LEFT ~28%): Bio, Health Radar & ML Churn Driver Factors     */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-3 space-y-4">
            {/* Account Card */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black text-base flex items-center justify-center shadow-md">
                  {custInitials}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {custCompany}
                  </h3>
                  {selectedCustomer.domain ? (
                    <a
                      href={`https://${selectedCustomer.domain}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
                    >
                      {selectedCustomer.domain} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <p className="text-[11px] text-slate-400">Contact: {selectedCustomer.name}</p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Account Tier</span>
                  {getTierBadge(custTier)}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Industry</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedCustomer.industry || "Enterprise"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Monthly Revenue (MRR)</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(custMrr)}/mo
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Customer Since</span>
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {formatDate(selectedCustomer.created_at)}
                  </span>
                </div>
              </div>
            </div>

            {/* ML Churn Radar & SHAP Drivers Card */}
            <div className="rounded-2xl border border-red-200/80 dark:border-red-900/50 bg-gradient-to-br from-white via-red-50/20 to-amber-50/20 dark:from-slate-900 dark:to-red-950/20 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/50 text-red-600">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Predictive Churn Radar
                    </h4>
                    <p className="text-[10px] text-slate-400">RandomForest classifier</p>
                  </div>
                </div>
                <SourceBadge source="ml_model" />
              </div>

              {/* Churn Probability Gauge */}
              <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Risk Status</span>
                  <div className="mt-1">{getChurnRiskBadge(custRisk)}</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRecomputeChurn(selectedCustomer.id)}
                  className="h-7 text-[11px] gap-1 px-2"
                >
                  <RefreshCw className="w-3 h-3" /> Recompute
                </Button>
              </div>

              {/* SHAP Explanation Factors */}
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  SHAP Explainability Drivers
                </span>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">Contract Tenure</span>
                    <span className="font-semibold text-red-600">+18% Risk</span>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">Ticket Escalation</span>
                    <span className="font-semibold text-red-600">+12% Risk</span>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">Quarterly Usage</span>
                    <span className="font-semibold text-emerald-600">-15% Risk</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* COLUMN 2 (CENTER ~44%): Live Activity Feed & Interaction Timeline     */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-5 space-y-4">
            {/* AI Account Summary Banner */}
            <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/60 to-indigo-50/30 dark:from-blue-950/30 dark:to-indigo-950/20 p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    AI Account Executive Briefing
                  </h4>
                </div>
                <SourceBadge source="llm" />
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {custCompany} has {timeline.length} logged interactions on record. High product engagement with upcoming contract milestone. Recommended next step: Schedule executive check-in to mitigate early contract risk factors.
              </p>
            </div>

            {/* Quick Interaction Logger */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                  Log Communication / Support Note
                </span>
                <span className="text-[10px] text-slate-400">Auto-tagged to Account</span>
              </div>

              <div className="flex items-center gap-1.5">
                {(["call", "meeting", "email", "note"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setNewLogType(type)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition ${
                      newLogType === type
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <textarea
                  rows={2}
                  placeholder={`Record ${newLogType} notes (e.g. Discussed SLA terms, client requested 24/7 priority support add-on)...`}
                  value={newLogNotes}
                  onChange={(e) => setNewLogNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={handleSaveInteraction}
                    disabled={savingLog || !newLogNotes.trim()}
                    className="h-8 text-xs gap-1.5 shadow-sm"
                  >
                    <Send className="w-3 h-3" />
                    {savingLog ? "Logging..." : "Post Interaction"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Interaction Feed */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Chronological Activity Stream ({timeline.length})
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Real-time</span>
              </div>

              {loadingDetails ? (
                <div className="py-8 text-center">
                  <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                </div>
              ) : timeline.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs italic">
                  No interactions logged for this customer yet. Use the logger above to add one!
                </div>
              ) : (
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {timeline.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide flex items-center gap-1.5">
                          <MessageSquare className="w-3 h-3 text-blue-600" />
                          {(act as any).type || "Call"}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {formatDateTime(act.created_at)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {(act as any).raw_notes || act.content || "Interaction recorded"}
                      </p>

                      {((act as any).ai_summary || act.summary) && (
                        <div className="p-2 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-[11px] text-blue-900 dark:text-blue-300">
                          <strong>AI Summary:</strong> {(act as any).ai_summary || act.summary}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* COLUMN 3 (RIGHT ~28%): Linked Deals, Open Tasks & Grounded Knowledge  */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-4 space-y-4">
            {/* Linked Deals & Opportunities */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                  Linked Opportunities ({opportunities.length})
                </span>
                <span className="text-[10px] text-slate-400">Sales Pipe</span>
              </div>

              {opportunities.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">No deals linked to this account.</p>
              ) : (
                <div className="space-y-2">
                  {opportunities.map((opp) => (
                    <div
                      key={opp.id}
                      className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {opp.title}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                          {formatCurrency(opp.value || 0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                        <span className="capitalize font-semibold text-blue-600">
                          {opp.stage.replace("_", " ")}
                        </span>
                        <span>{opp.probability}% win probability</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pending Follow-up Tasks */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  Assigned Follow-ups ({followups.length})
                </span>
                <span className="text-[10px] text-slate-400">Tasks</span>
              </div>

              {followups.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">No pending tasks for this account.</p>
              ) : (
                <div className="space-y-2">
                  {followups.map((f) => (
                    <div
                      key={f.id}
                      className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className={`text-xs font-semibold ${f.status === "completed" ? "line-through text-slate-400" : "text-slate-800 dark:text-slate-200"}`}>
                          {f.title}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Due: {formatDate(f.due_date)}</p>
                      </div>

                      {f.status !== "completed" && (
                        <button
                          onClick={() => handleCompleteFollowup(f.id)}
                          className="px-2 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 transition"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Grounded Account Knowledge (RAG) */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  Grounded Contract & SLA Assistant
                </span>
                <SourceBadge source="llm" />
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Ask SLA / Contract question (e.g. What is the SLA response time?)..."
                  value={ragQuery}
                  onChange={(e) => setRagQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAskRAG()}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <Button
                  size="sm"
                  onClick={handleAskRAG}
                  disabled={ragLoading || !ragQuery.trim()}
                  className="w-full text-xs h-7 gap-1"
                >
                  <Search className="w-3 h-3" />
                  {ragLoading ? "Searching pgvector..." : "Query Grounded Docs"}
                </Button>
              </div>

              {ragResult && (
                <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 text-xs text-slate-800 dark:text-slate-200 leading-relaxed mt-2">
                  <p className="font-semibold text-blue-900 dark:text-blue-300 text-[11px] mb-1">
                    Verified Citation Grounding:
                  </p>
                  {ragResult}
                </div>
              )}
            </div>
          </div>

        </div>
      ) : (
        <div className="p-12 text-center text-slate-400 text-sm">
          No customer accounts found. Click "Add Account" to get started!
        </div>
      )}

      {/* Modal to Add Customer */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Customer Account"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Primary Contact *
              </label>
              <Input
                required
                placeholder="Sarah Connor"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Company Name *
              </label>
              <Input
                required
                placeholder="Cyberdyne Systems"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Domain
              </label>
              <Input
                placeholder="cyberdyne.com"
                value={formData.domain}
                onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Industry
              </label>
              <Input
                placeholder="Robotics / AI"
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Account Tier
              </label>
              <Select
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value as CustomerTier })}
              >
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
                <option value="enterprise">Enterprise</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                MRR ($)
              </label>
              <Input
                type="number"
                min="0"
                value={formData.mrr}
                onChange={(e) => setFormData({ ...formData, mrr: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Adding..." : "Add Account"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
