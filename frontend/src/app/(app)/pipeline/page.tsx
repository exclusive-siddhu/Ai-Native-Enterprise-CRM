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
import {
  Kanban,
  Plus,
  DollarSign,
  Calendar,
  ArrowRight,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

const STAGES: { key: OpportunityStage; label: string; color: string; border: string }[] = [
  { key: "new", label: "New / Discovery", color: "bg-slate-50", border: "border-slate-200" },
  { key: "qualified", label: "Qualified", color: "bg-blue-50/50", border: "border-blue-200" },
  { key: "proposal", label: "Proposal", color: "bg-indigo-50/50", border: "border-indigo-200" },
  { key: "negotiation", label: "Negotiation", color: "bg-amber-50/50", border: "border-amber-200" },
  { key: "closed_won", label: "Closed Won", color: "bg-emerald-50/50", border: "border-emerald-200" },
  { key: "closed_lost", label: "Closed Lost", color: "bg-red-50/50", border: "border-red-200" },
];

export default function PipelinePage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Opp Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    value: 25000,
    stage: "new" as OpportunityStage,
    probability: 20,
    expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
  });

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const data = await api.get<Opportunity[]>("/api/v1/opportunities");
      setOpportunities(data);
    } catch (err) {
      console.error("Error fetching opportunities", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const handleStageChange = async (oppId: string, newStage: OpportunityStage) => {
    try {
      // Optimistic update
      setOpportunities((prev) =>
        prev.map((o) => (o.id === oppId ? { ...o, stage: newStage } : o))
      );
      await api.patch(`/api/v1/opportunities/${oppId}`, { stage: newStage });
      fetchOpportunities();
    } catch (err) {
      alert("Failed to update opportunity stage: " + err);
      fetchOpportunities();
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
        stage: "new",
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

  const totalPipeline = opportunities.reduce((acc, o) => acc + (o.value || 0), 0);
  const totalWeighted = opportunities.reduce((acc, o) => acc + ((o.value || 0) * (o.probability || 0)) / 100, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Pipeline Kanban
          </h1>
          <p className="text-sm text-slate-500">
            Active Deals: {opportunities.length} · Total Value: {formatCurrency(totalPipeline)} · Weighted: {formatCurrency(totalWeighted)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchOpportunities} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            New Deal
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 min-h-[550px] overflow-x-auto pb-4">
          {STAGES.map((col) => {
            const stageOpps = opportunities.filter((o) => o.stage === col.key);
            const colTotal = stageOpps.reduce((acc, o) => acc + (o.value || 0), 0);

            return (
              <div
                key={col.key}
                className={`flex flex-col rounded-xl border ${col.border} ${col.color} p-2.5 min-w-[220px]`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/60">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      {col.label}
                    </h3>
                    <p className="text-[10px] font-mono text-slate-500">
                      {formatCurrency(colTotal)}
                    </p>
                  </div>
                  <span className="w-5 h-5 rounded-full bg-white text-slate-700 font-bold text-[10px] flex items-center justify-center border shadow-xs">
                    {stageOpps.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 space-y-2.5 overflow-y-auto">
                  {stageOpps.length === 0 ? (
                    <div className="h-24 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-lg text-[11px] text-slate-400 italic">
                      Empty stage
                    </div>
                  ) : (
                    stageOpps.map((opp) => (
                      <Card
                        key={opp.id}
                        className="p-3 shadow-xs hover:shadow-md transition-shadow bg-white border-slate-200"
                      >
                        <h4 className="text-xs font-semibold text-slate-900 line-clamp-2">
                          {opp.title}
                        </h4>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-slate-800">
                            {formatCurrency(opp.value)}
                          </span>
                          <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                            {opp.probability}% win prob
                          </span>
                        </div>

                        {opp.expected_close_date && (
                          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
                            <Calendar className="w-3 h-3" />
                            <span>Close: {formatDate(opp.expected_close_date)}</span>
                          </div>
                        )}

                        {/* Stage Selector */}
                        <div className="mt-3 pt-2 border-t border-slate-100">
                          <select
                            value={opp.stage}
                            onChange={(e) =>
                              handleStageChange(opp.id, e.target.value as OpportunityStage)
                            }
                            className="w-full text-[10px] py-1 px-1.5 rounded border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {STAGES.map((s) => (
                              <option key={s.key} value={s.key}>
                                Move: {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Deal Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Create New Sales Opportunity">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Deal Title"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Acme Enterprise Annual License (100 seats)"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Deal Value (USD)"
              type="number"
              required
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })}
            />
            <Input
              label="Win Probability (%)"
              type="number"
              min="0"
              max="100"
              value={formData.probability}
              onChange={(e) => setFormData({ ...formData, probability: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Initial Stage"
              value={formData.stage}
              onChange={(e) =>
                setFormData({ ...formData, stage: e.target.value as OpportunityStage })
              }
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Input
              label="Expected Close Date"
              type="date"
              value={formData.expected_close_date}
              onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Create Opportunity
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
