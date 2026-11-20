"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Opportunity, OpportunityStage } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SourceBadge } from "@/components/layout/SourceBadge";
import {
  Kanban,
  Plus,
  DollarSign,
  Calendar,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Sparkles,
  Zap,
  Building,
  GripVertical,
} from "lucide-react";

interface StageConfig {
  key: string;
  label: string;
  badgeColor: string;
  headerBorder: string;
  velocityBenchmarkDays: number;
}

const STAGES: StageConfig[] = [
  {
    key: "discovery",
    label: "Discovery",
    badgeColor: "bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300",
    headerBorder: "border-t-blue-500",
    velocityBenchmarkDays: 7,
  },
  {
    key: "proposal",
    label: "Proposal",
    badgeColor: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300",
    headerBorder: "border-t-indigo-500",
    velocityBenchmarkDays: 14,
  },
  {
    key: "negotiation",
    label: "Negotiation",
    badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300",
    headerBorder: "border-t-amber-500",
    velocityBenchmarkDays: 10,
  },
  {
    key: "closed_won",
    label: "Closed Won",
    badgeColor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300",
    headerBorder: "border-t-emerald-500",
    velocityBenchmarkDays: 0,
  },
  {
    key: "closed_lost",
    label: "Closed Lost",
    badgeColor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    headerBorder: "border-t-slate-400",
    velocityBenchmarkDays: 0,
  },
];

export default function PipelinePage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);

  // Quick Inline Add Deal per stage
  const [activeInlineStage, setActiveInlineStage] = useState<string | null>(null);
  const [inlineTitle, setInlineTitle] = useState("");
  const [inlineValue, setInlineValue] = useState(25000);

  // Create Opp Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    value: 25000,
    stage: "discovery" as OpportunityStage,
    probability: 20,
    expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
  });

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const data = await api.get<Opportunity[]>("/api/v1/opportunities");
      // Normalize stages if any are labeled 'new' or 'qualified' to map into discovery
      const normalized = data.map((o) => {
        let s = (o.stage as string).toLowerCase();
        if (s === "new" || s === "qualified") s = "discovery";
        return { ...o, stage: s as OpportunityStage };
      });
      setOpportunities(normalized);
    } catch (err) {
      console.error("Error fetching opportunities", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const handleStageChange = async (oppId: string, newStage: string) => {
    try {
      // Optimistic update
      setOpportunities((prev) =>
        prev.map((o) => (o.id === oppId ? { ...o, stage: newStage as OpportunityStage } : o))
      );
      await api.patch(`/api/v1/opportunities/${oppId}/stage?new_stage=${newStage}`);
      fetchOpportunities();
    } catch (err) {
      console.error("Failed to update opportunity stage:", err);
      fetchOpportunities();
    }
  };

  const handleDrop = (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const oppId = e.dataTransfer.getData("text/plain") || draggedOppId;
    if (oppId) {
      handleStageChange(oppId, targetStage);
      setDraggedOppId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await api.post("/api/v1/opportunities", formData);
      setCreateOpen(false);
      setFormData({
        title: "",
        value: 25000,
        stage: "discovery",
        probability: 20,
        expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      });
      fetchOpportunities();
    } catch (err) {
      alert("Failed to create deal: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleInlineCreate = async (stage: string) => {
    if (!inlineTitle.trim()) return;
    try {
      await api.post("/api/v1/opportunities", {
        title: inlineTitle,
        value: Number(inlineValue) || 10000,
        stage: stage,
        probability: stage === "closed_won" ? 100 : stage === "proposal" ? 50 : 25,
        expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      });
      setInlineTitle("");
      setActiveInlineStage(null);
      fetchOpportunities();
    } catch (err) {
      alert("Failed to add deal: " + err);
    }
  };

  const totalPipeline = opportunities.reduce((acc, o) => acc + (o.value || 0), 0);
  const totalWeighted = opportunities.reduce(
    (acc, o) => acc + ((o.value || 0) * (o.probability || 0)) / 100,
    0
  );

  // Helper to calculate deal age in days
  const getDealAgeDays = (createdAt: string) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  // Helper for close date countdown
  const getCloseDateStatus = (dateStr?: string | null) => {
    if (!dateStr) return null;
    const target = new Date(dateStr).getTime();
    const diffDays = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return { label: `${Math.abs(diffDays)}d overdue`, urgent: true };
    }
    if (diffDays <= 7) {
      return { label: `${diffDays}d left`, urgent: true };
    }
    return { label: `${diffDays}d left`, urgent: false };
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
              <Kanban className="w-3.5 h-3.5" />
              Kanban Board UI
            </span>
            <SourceBadge source="statistical" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Sales Pipeline & Deal Velocity
          </h1>
          <p className="text-xs text-slate-500">
            Drag cards across stages. Visual bottleneck alerts highlight stalled opportunities.
          </p>
        </div>

        {/* Global Pipeline Summary Strip */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
            <div>
              <span className="text-slate-400">Total Deals:</span>{" "}
              <strong className="text-slate-800 dark:text-slate-200">{opportunities.length}</strong>
            </div>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <span className="text-slate-400">Pipe:</span>{" "}
              <strong className="text-slate-900 dark:text-slate-100">{formatCurrency(totalPipeline)}</strong>
            </div>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <span className="text-slate-400">Weighted:</span>{" "}
              <strong className="text-blue-600 dark:text-blue-400">{formatCurrency(totalWeighted)}</strong>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={fetchOpportunities} title="Refresh board">
            <RefreshCw className="w-4 h-4" />
          </Button>

          <Button onClick={() => setCreateOpen(true)} className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" />
            New Deal
          </Button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* HORIZONTAL STAGE COLUMNS (Kanban Board)                                    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start overflow-x-auto min-h-[600px] pb-4">
        {STAGES.map((stg, stgIdx) => {
          const stageDeals = opportunities.filter((o) => (o.stage as string).toLowerCase() === stg.key);
          const stageTotal = stageDeals.reduce((acc, o) => acc + (o.value || 0), 0);
          
          // Bottleneck detection: if deals exceed benchmark days
          const stagnantDeals = stageDeals.filter(
            (o) => stg.velocityBenchmarkDays > 0 && getDealAgeDays(o.created_at) > stg.velocityBenchmarkDays
          );
          const isBottleneck = stagnantDeals.length >= 2;

          return (
            <div
              key={stg.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, stg.key)}
              className={`flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-3 min-h-[500px] transition-colors border-t-4 ${stg.headerBorder}`}
            >
              {/* Column Header */}
              <div className="pb-3 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    {stg.label}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${stg.badgeColor}`}>
                    {stageDeals.length}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100 mt-2">
                  <span>{formatCurrency(stageTotal)}</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    {totalPipeline > 0 ? Math.round((stageTotal / totalPipeline) * 100) : 0}% of pipe
                  </span>
                </div>

                {/* Bottleneck Alert Banner */}
                {isBottleneck && (
                  <div className="mt-2 p-1.5 rounded-lg bg-amber-500/10 border border-amber-300 dark:border-amber-900 text-[10px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>
                      <strong>Bottleneck:</strong> {stagnantDeals.length} deals &gt; {stg.velocityBenchmarkDays}d in stage
                    </span>
                  </div>
                )}
              </div>

              {/* Deal Cards Container */}
              <div className="flex-1 space-y-3 py-3 overflow-y-auto max-h-[580px]">
                {stageDeals.length === 0 ? (
                  <div className="h-28 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400 italic">
                    Drop deals here
                  </div>
                ) : (
                  stageDeals.map((opp) => {
                    const ageDays = getDealAgeDays(opp.created_at);
                    const closeStatus = getCloseDateStatus(opp.expected_close_date);
                    const isStagnant = stg.velocityBenchmarkDays > 0 && ageDays > stg.velocityBenchmarkDays;

                    return (
                      <div
                        key={opp.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", opp.id);
                          setDraggedOppId(opp.id);
                        }}
                        className={`group relative rounded-xl border p-3.5 bg-white dark:bg-slate-800/90 shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing transition-all ${
                          isStagnant
                            ? "border-amber-300 dark:border-amber-800/80 bg-amber-50/20"
                            : "border-slate-200/90 dark:border-slate-700/80"
                        }`}
                      >
                        {/* Drag Handle & Title */}
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                            {opp.title}
                          </h4>
                          <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 shrink-0 cursor-grab" />
                        </div>

                        {/* Deal Value & Probability */}
                        <div className="flex items-center justify-between mt-2.5">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {formatCurrency(opp.value || 0)}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                            {opp.probability}% win
                          </span>
                        </div>

                        {/* Probability Progress Bar */}
                        <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-2">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${opp.probability}%` }}
                          />
                        </div>

                        {/* Metadata Footer: Age & Expected Close */}
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                          <span
                            className={`flex items-center gap-1 ${
                              isStagnant ? "text-amber-600 font-semibold" : ""
                            }`}
                            title={`Created ${formatDate(opp.created_at)}`}
                          >
                            <Clock className="w-3 h-3" />
                            {ageDays}d old {isStagnant ? "⚠️" : ""}
                          </span>

                          {closeStatus && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                closeStatus.urgent
                                  ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                  : "text-slate-500"
                              }`}
                            >
                              {closeStatus.label}
                            </span>
                          )}
                        </div>

                        {/* Quick Action Controls (Left / Right Arrow) */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-[10px]">
                          {stgIdx > 0 ? (
                            <button
                              onClick={() => handleStageChange(opp.id, STAGES[stgIdx - 1].key)}
                              className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 flex items-center gap-1"
                              title={`Move back to ${STAGES[stgIdx - 1].label}`}
                            >
                              <ArrowLeft className="w-2.5 h-2.5" /> Back
                            </button>
                          ) : <div />}

                          {stgIdx < STAGES.length - 1 && (
                            <button
                              onClick={() => handleStageChange(opp.id, STAGES[stgIdx + 1].key)}
                              className="px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/40 dark:hover:bg-blue-900/70 text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1"
                              title={`Advance to ${STAGES[stgIdx + 1].label}`}
                            >
                              Advance <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Quick-Add Section */}
              <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                {activeInlineStage === stg.key ? (
                  <div className="space-y-2 p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
                    <input
                      type="text"
                      placeholder="Deal Title (e.g. Enterprise License)..."
                      value={inlineTitle}
                      onChange={(e) => setInlineTitle(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      autoFocus
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="Value $"
                        value={inlineValue}
                        onChange={(e) => setInlineValue(Number(e.target.value))}
                        className="w-24 text-xs px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleInlineCreate(stg.key)}
                        className="text-xs h-7 px-3"
                      >
                        Add
                      </Button>
                      <button
                        onClick={() => setActiveInlineStage(null)}
                        className="text-xs text-slate-400 hover:text-slate-600 px-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setActiveInlineStage(stg.key);
                      setInlineTitle("");
                      setInlineValue(25000);
                    }}
                    className="w-full py-1.5 text-xs text-slate-500 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 rounded-lg flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add deal
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal for creating custom Opportunity */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Sales Opportunity"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Deal Title *
            </label>
            <Input
              required
              placeholder="e.g. Acme Corp - Enterprise Rollout"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Deal Value ($) *
              </label>
              <Input
                type="number"
                required
                min="0"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Win Probability (%)
              </label>
              <Input
                type="number"
                min="0"
                max="100"
                value={formData.probability}
                onChange={(e) =>
                  setFormData({ ...formData, probability: parseInt(e.target.value) || 0 })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Stage</label>
              <Select
                value={formData.stage}
                onChange={(e) =>
                  setFormData({ ...formData, stage: e.target.value as OpportunityStage })
                }
              >
                <option value="discovery">Discovery</option>
                <option value="proposal">Proposal</option>
                <option value="negotiation">Negotiation</option>
                <option value="closed_won">Closed Won</option>
                <option value="closed_lost">Closed Lost</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Expected Close Date
              </label>
              <Input
                type="date"
                value={formData.expected_close_date}
                onChange={(e) =>
                  setFormData({ ...formData, expected_close_date: e.target.value })
                }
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
              {creating ? "Creating..." : "Create Deal"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
