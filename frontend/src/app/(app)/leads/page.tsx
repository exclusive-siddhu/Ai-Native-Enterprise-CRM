"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Lead, LeadStatus } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDate } from "@/lib/utils";
import {
  UserPlus,
  Search,
  Sparkles,
  Info,
  CheckCircle2,
  RefreshCw,
  Building,
  Mail,
  Phone,
} from "lucide-react";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Create Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    company: "",
    job_title: "",
    industry: "",
  });

  // Score Explain Modal State
  const [explainOpen, setExplainOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const data = await api.get<Lead[]>("/api/v1/leads");
      setLeads(data);
    } catch (err) {
      console.error("Failed to fetch leads", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await api.post("/api/v1/leads", formData);
      setCreateOpen(false);
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        company: "",
        job_title: "",
        industry: "",
      });
      fetchLeads();
    } catch (err) {
      alert("Error creating lead: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleConvertToCustomer = async (leadId: string) => {
    if (!confirm("Are you sure you want to convert this qualified lead to a customer?")) return;
    try {
      await api.post(`/api/v1/leads/${leadId}/convert`);
      fetchLeads();
    } catch (err) {
      alert("Conversion error: " + err);
    }
  };

  const handleRescore = async (leadId: string) => {
    try {
      await api.post(`/api/v1/leads/${leadId}/score`);
      fetchLeads();
    } catch (err) {
      alert("Rescore error: " + err);
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      `${lead.first_name} ${lead.last_name} ${lead.company} ${lead.email}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getScoreBadge = (score?: number | null) => {
    if (score === null || score === undefined) return <span className="text-slate-400">N/A</span>;
    if (score >= 70) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-xs text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
          🔥 {score.toFixed(0)} (Hot)
        </span>
      );
    }
    if (score >= 40) {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
          ⚡ {score.toFixed(0)} (Warm)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
        ❄️ {score.toFixed(0)} (Cold)
      </span>
    );
  };

  const getStatusBadge = (status: LeadStatus) => {
    const map: Record<LeadStatus, { variant: "default" | "success" | "warning" | "danger" | "secondary"; label: string }> = {
      new: { variant: "default", label: "New" },
      contacted: { variant: "warning", label: "Contacted" },
      qualified: { variant: "success", label: "Qualified" },
      unqualified: { variant: "danger", label: "Unqualified" },
      converted: { variant: "secondary", label: "Converted" },
    };
    const s = map[status] || { variant: "secondary", label: status };
    return <Badge variant={s.variant}>{s.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Leads Intelligence
          </h1>
          <p className="text-sm text-slate-500">
            Dual rule-based & ML propensity scoring with transparent provenance
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <UserPlus className="w-4 h-4" />
          Create Lead
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 pb-2">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search leads by name, email, company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-40"
              >
                <option value="all">All Statuses</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="unqualified">Unqualified</option>
                <option value="converted">Converted</option>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchLeads} title="Refresh">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No leads match the specified criteria.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Lead Score</TableHead>
                  <TableHead>Source Provenance</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {lead.first_name} {lead.last_name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {lead.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-slate-800">{lead.company || "—"}</div>
                      <div className="text-xs text-slate-400">{lead.industry || lead.job_title || "—"}</div>
                    </TableCell>
                    <TableCell>{getStatusBadge(lead.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getScoreBadge(lead.lead_score)}
                        {lead.score_reasons && (
                          <button
                            onClick={() => {
                              setSelectedLead(lead);
                              setExplainOpen(true);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                            title="Inspect score calculation"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <SourceBadge source={lead.score_source || "rule_based"} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {formatDate(lead.created_at)}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRescore(lead.id)}
                        title="Recompute Lead Score"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </Button>
                      {lead.status !== "converted" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleConvertToCustomer(lead.id)}
                          className="text-xs gap-1 border-emerald-500 text-emerald-700 hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Convert
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Lead Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Create New Enterprise Lead">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              required
              value={formData.first_name}
              onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
            />
            <Input
              label="Last Name"
              required
              value={formData.last_name}
              onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
            />
          </div>
          <Input
            label="Corporate Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <Input
              label="Company"
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Job Title"
              value={formData.job_title}
              onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
            />
            <Input
              label="Industry"
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Save & Score Lead
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Score Explanation Modal */}
      <Dialog
        open={explainOpen}
        onOpenChange={setExplainOpen}
        title={`Score Factors: ${selectedLead?.first_name} ${selectedLead?.last_name}`}
        description="Inspect rule weights and ML factors contributing to this propensity score"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border">
            <div>
              <p className="text-xs text-slate-500">Calculated Score</p>
              <p className="text-2xl font-bold text-slate-900">
                {selectedLead?.lead_score?.toFixed(1) ?? "N/A"}/100
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Model Engine</p>
              <SourceBadge source={selectedLead?.score_source || "rule_based"} />
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Factor Breakdown
            </h4>
            <div className="rounded-lg border divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {selectedLead?.score_reasons &&
                Object.entries(selectedLead.score_reasons).map(([key, val]: [string, any]) => (
                  <div key={key} className="p-2.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 capitalize">
                      {key.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {typeof val === "object" ? JSON.stringify(val) : String(val)}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setExplainOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
