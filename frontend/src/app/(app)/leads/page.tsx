"use client";

import React, { useEffect, useState, useMemo } from "react";
import { api } from "@/lib/api";
import { Lead, LeadStatus } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDate, formatDateTime } from "@/lib/utils";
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
  LayoutGrid,
  Columns,
  Table as TableIcon,
  Download,
  Filter,
  Flame,
  Zap,
  Snowflake,
  PhoneCall,
  Calendar,
  MessageSquare,
  ArrowUpRight,
  TrendingUp,
  UserCheck,
  ChevronDown,
  ArrowUpDown,
  Send,
} from "lucide-react";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [scoreTierFilter, setScoreTierFilter] = useState<string>("all"); // all | hot | warm | cold

  // View Mode: 'split' (Master-Detail) or 'grid' (Spreadsheet / Data-Grid)
  const [viewMode, setViewMode] = useState<"split" | "grid">("split");

  // Selected Lead for Master-Detail View
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Bulk Selection for Spreadsheet Data-Grid View
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Sort State for Data-Grid
  const [sortField, setSortField] = useState<"name" | "company" | "score" | "status" | "date">("score");
  const [sortAsc, setSortAsc] = useState(false);

  // Quick Inline Note Logger for Master-Detail Right Pane
  const [noteType, setNoteType] = useState<"call" | "meeting" | "email" | "note">("call");
  const [quickNote, setQuickNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSuccess, setNoteSuccess] = useState(false);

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

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const data = await api.get<Lead[]>("/api/v1/leads");
      setLeads(data);
      if (data.length > 0 && !selectedLeadId) {
        setSelectedLeadId(data[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch leads", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const getEffectiveScore = (lead: Lead): number => {
    return (lead.lead_score ?? (lead as any).score ?? 0) as number;
  };

  const getEffectiveFactors = (lead: Lead): Record<string, any> => {
    return (lead.score_reasons ?? (lead as any).score_factors ?? {}) as Record<string, any>;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const created = await api.post<Lead>("/api/v1/leads", formData);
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
      await fetchLeads();
      if (created?.id) setSelectedLeadId(created.id);
    } catch (err) {
      alert("Error creating lead: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStatus = async (leadId: string, newStatus: LeadStatus) => {
    try {
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
      );
      await api.patch(`/api/v1/leads/${leadId}`, { status: newStatus });
    } catch (err) {
      console.error("Failed to update status:", err);
      fetchLeads();
    }
  };

  const handleRescore = async (leadId: string) => {
    try {
      const updated = await api.post<Lead>(`/api/v1/leads/${leadId}/score`);
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, ...updated } : l)));
    } catch (err) {
      alert("Rescore error: " + err);
    }
  };

  const handleConvertToCustomer = async (leadId: string) => {
    if (!confirm("Are you sure you want to convert this qualified lead to a customer?")) return;
    try {
      await api.post(`/api/v1/leads/${leadId}/convert`);
      alert("Lead successfully converted to Customer and linked Deal!");
      fetchLeads();
    } catch (err) {
      alert("Conversion error: " + err);
    }
  };

  const handleSaveQuickNote = async (leadId: string) => {
    if (!quickNote.trim()) return;
    try {
      setSavingNote(true);
      await api.post("/api/v1/interactions", {
        lead_id: leadId,
        type: noteType,
        raw_notes: quickNote,
      });
      setQuickNote("");
      setNoteSuccess(true);
      setTimeout(() => setNoteSuccess(false), 2500);
    } catch (err) {
      alert("Failed to log interaction: " + err);
    } finally {
      setSavingNote(false);
    }
  };

  // Bulk Operations
  const handleBulkStatusChange = async (newStatus: LeadStatus) => {
    try {
      const ids = Array.from(selectedRowIds);
      await Promise.all(
        ids.map((id) => api.patch(`/api/v1/leads/${id}`, { status: newStatus }))
      );
      setSelectedRowIds(new Set());
      fetchLeads();
    } catch (err) {
      alert("Bulk update error: " + err);
    }
  };

  const handleBulkRescore = async () => {
    try {
      const ids = Array.from(selectedRowIds);
      await Promise.all(ids.map((id) => api.post(`/api/v1/leads/${id}/score`)));
      setSelectedRowIds(new Set());
      fetchLeads();
    } catch (err) {
      alert("Bulk rescore error: " + err);
    }
  };

  // CSV Export
  const handleExportCSV = (exportSelectedOnly: boolean = false) => {
    const listToExport = exportSelectedOnly
      ? leads.filter((l) => selectedRowIds.has(l.id))
      : leads;

    if (listToExport.length === 0) {
      alert("No leads to export.");
      return;
    }

    const headers = ["First Name", "Last Name", "Email", "Phone", "Company", "Job Title", "Industry", "Score", "Status", "Created At"];
    const rows = listToExport.map((l) => [
      `"${l.first_name || ""}"`,
      `"${l.last_name || ""}"`,
      `"${l.email || ""}"`,
      `"${l.phone || ""}"`,
      `"${l.company || ""}"`,
      `"${l.job_title || ""}"`,
      `"${l.industry || ""}"`,
      getEffectiveScore(l),
      `"${l.status}"`,
      `"${l.created_at}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `crm_leads_${exportSelectedOnly ? "selected" : "all"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter & Sort Pipeline
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const q = search.toLowerCase();
      const matchesSearch =
        `${lead.first_name} ${lead.last_name} ${lead.company || ""} ${lead.email}`
          .toLowerCase()
          .includes(q);

      const matchesStatus = statusFilter === "all" || lead.status === statusFilter;

      const score = getEffectiveScore(lead);
      let matchesScore = true;
      if (scoreTierFilter === "hot") matchesScore = score >= 70;
      else if (scoreTierFilter === "warm") matchesScore = score >= 40 && score < 70;
      else if (scoreTierFilter === "cold") matchesScore = score < 40;

      return matchesSearch && matchesStatus && matchesScore;
    });
  }, [leads, search, statusFilter, scoreTierFilter]);

  const sortedLeads = useMemo(() => {
    return [...filteredLeads].sort((a, b) => {
      let valA: any = "";
      let valB: any = "";

      if (sortField === "name") {
        valA = `${a.first_name} ${a.last_name}`.toLowerCase();
        valB = `${b.first_name} ${b.last_name}`.toLowerCase();
      } else if (sortField === "company") {
        valA = (a.company || "").toLowerCase();
        valB = (b.company || "").toLowerCase();
      } else if (sortField === "score") {
        valA = getEffectiveScore(a);
        valB = getEffectiveScore(b);
      } else if (sortField === "status") {
        valA = a.status;
        valB = b.status;
      } else if (sortField === "date") {
        valA = new Date(a.created_at).getTime();
        valB = new Date(b.created_at).getTime();
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [filteredLeads, sortField, sortAsc]);

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || sortedLeads[0] || null;

  const getScoreBadge = (score: number) => {
    if (score >= 70) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-xs text-red-700 bg-red-100 dark:bg-red-950/60 dark:text-red-300 px-2 py-0.5 rounded-full">
          <Flame className="w-3 h-3 text-red-600 fill-red-500" /> {score.toFixed(0)} Hot
        </span>
      );
    }
    if (score >= 40) {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full">
          <Zap className="w-3 h-3 text-amber-600" /> {score.toFixed(0)} Warm
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 px-2 py-0.5 rounded-full">
        <Snowflake className="w-3 h-3 text-blue-600" /> {score.toFixed(0)} Cold
      </span>
    );
  };

  const getStatusColor = (status: LeadStatus) => {
    switch (status) {
      case "qualified":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300";
      case "contacted":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300";
      case "converted":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300";
      case "unqualified":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-300";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300";
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedRowIds.size === sortedLeads.length) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(sortedLeads.map((l) => l.id)));
    }
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Top Header & Pattern Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
              {viewMode === "split" ? "📑 Master-Detail Split View" : "📊 Spreadsheet Data-Grid UI"}
            </span>
            <SourceBadge source="ml_model" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Leads Intelligence & Rapid Triage
          </h1>
          <p className="text-xs text-slate-500">
            {viewMode === "split"
              ? "High-volume calling and inbox triage. Compact list on left, live profile on right with zero page reloads."
              : "Dense editable rows with inline filters, tags, bulk actions, and instant CSV export."}
          </p>
        </div>

        {/* View Mode Toggle Button Group */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("split")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === "split"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Split View
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === "grid"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Data-Grid
            </button>
          </div>

          <Button onClick={() => setCreateOpen(true)} className="gap-2 shadow-sm">
            <UserPlus className="w-4 h-4" />
            Create Lead
          </Button>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by name, email, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Quick Score Filter Pills */}
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => setScoreTierFilter("all")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                scoreTierFilter === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              All ({leads.length})
            </button>
            <button
              onClick={() => setScoreTierFilter("hot")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition ${
                scoreTierFilter === "hot"
                  ? "bg-red-600 text-white"
                  : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
              }`}
            >
              <Flame className="w-3 h-3" /> Hot
            </button>
            <button
              onClick={() => setScoreTierFilter("warm")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition ${
                scoreTierFilter === "warm"
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
              }`}
            >
              <Zap className="w-3 h-3" /> Warm
            </button>
            <button
              onClick={() => setScoreTierFilter("cold")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition ${
                scoreTierFilter === "cold"
                  ? "bg-blue-600 text-white"
                  : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
              }`}
            >
              <Snowflake className="w-3 h-3" /> Cold
            </button>
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden md:block" />

          {/* Status Dropdown Filter */}
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-36 text-xs h-8"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="unqualified">Unqualified</option>
            <option value="converted">Converted</option>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLeads}
            title="Refresh Leads"
            className="h-8 px-2.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>

          {/* CSV Export Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExportCSV(false)}
            title="Export to CSV"
            className="h-8 gap-1 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PATTERN 3: MASTER-DETAIL SPLIT VIEW                                       */}
      {/* ========================================================================= */}
      {viewMode === "split" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[640px]">
          {/* Left Column: Compact List (5 cols / ~38%) */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col overflow-hidden max-h-[750px]">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Inbox Triage Queue ({sortedLeads.length})
              </span>
              <span className="text-[11px] text-slate-400">Click lead to inspect</span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <div className="p-12 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                </div>
              ) : sortedLeads.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs italic">
                  No leads found matching criteria.
                </div>
              ) : (
                sortedLeads.map((lead) => {
                  const score = getEffectiveScore(lead);
                  const isSelected = lead.id === selectedLeadId;

                  return (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className={`p-3.5 cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-blue-600 pl-2.5"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40 border-l-4 border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Initials Avatar */}
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-sm"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {lead.first_name[0]}
                          {lead.last_name[0]}
                        </div>

                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {lead.first_name} {lead.last_name}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                            <Building className="w-3 h-3 text-slate-400 shrink-0" />
                            {lead.company || "No Company"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        {getScoreBadge(score)}
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${getStatusColor(
                            lead.status
                          )}`}
                        >
                          {lead.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Live 360° Lead Profile Inspector (7 cols / ~62%) */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 flex flex-col justify-between overflow-y-auto max-h-[750px]">
            {selectedLead ? (
              <div className="space-y-6">
                {/* Profile Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-base flex items-center justify-center shadow-md">
                      {selectedLead.first_name[0]}
                      {selectedLead.last_name[0]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                          {selectedLead.first_name} {selectedLead.last_name}
                        </h2>
                        {selectedLead.converted_customer_id && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">
                            Converted
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {selectedLead.job_title || "Prospective Client"} at{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {selectedLead.company || "Independent"}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Status Dropdown & Conversion */}
                  <div className="flex items-center gap-2">
                    <Select
                      value={selectedLead.status}
                      onChange={(e) =>
                        handleUpdateStatus(selectedLead.id, e.target.value as LeadStatus)
                      }
                      className="text-xs h-8 w-32"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="unqualified">Unqualified</option>
                      <option value="converted">Converted</option>
                    </Select>

                    {selectedLead.status === "qualified" && !selectedLead.converted_customer_id && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleConvertToCustomer(selectedLead.id)}
                        className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Convert
                      </Button>
                    )}
                  </div>
                </div>

                {/* Contact Card & Quick Reach */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Email</span>
                    <a
                      href={`mailto:${selectedLead.email}`}
                      className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1.5 mt-1 truncate"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{selectedLead.email}</span>
                    </a>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Phone</span>
                    <a
                      href={`tel:${selectedLead.phone || ""}`}
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-1 truncate"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{selectedLead.phone || "No phone listed"}</span>
                    </a>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Industry</span>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-1 truncate">
                      <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{selectedLead.industry || "General Commercial"}</span>
                    </p>
                  </div>
                </div>

                {/* Dual Scoring Breakdown Card */}
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-slate-50/50 to-blue-50/20 dark:from-slate-900 dark:to-blue-950/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Dual Scoring Breakdown & Propensity Factors
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <SourceBadge source={selectedLead.score_source || "ml_model"} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRescore(selectedLead.id)}
                        className="h-7 text-[11px] gap-1 px-2"
                      >
                        <RefreshCw className="w-3 h-3" /> Rescore
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 font-medium">Composite Score</span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                          {getEffectiveScore(selectedLead).toFixed(0)}
                        </span>
                        <span className="text-[11px] text-slate-400">/ 100</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 font-medium">Conversion Tier</span>
                      <div className="mt-1">{getScoreBadge(getEffectiveScore(selectedLead))}</div>
                    </div>
                  </div>

                  {/* Factor Chips */}
                  <div>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Identified Signal Contributors:
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {Object.entries(getEffectiveFactors(selectedLead)).length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">No score factors generated yet.</p>
                      ) : (
                        Object.entries(getEffectiveFactors(selectedLead)).map(([k, v]) => (
                          <span
                            key={k}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          >
                            <span className="font-semibold text-blue-600">{k}:</span>{" "}
                            {typeof v === "object" ? JSON.stringify(v) : String(v)}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Interaction & Call Logger */}
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                      Rapid Activity Logger (No Page Reload)
                    </span>
                    {noteSuccess && (
                      <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Logged!
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {(["call", "meeting", "email", "note"] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setNoteType(type)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition ${
                          noteType === type
                            ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder={`Log ${noteType} notes (e.g. Scheduled demo for next Tuesday, very interested in API)...`}
                      value={quickNote}
                      onChange={(e) => setQuickNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSaveQuickNote(selectedLead.id);
                        }
                      }}
                      className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSaveQuickNote(selectedLead.id)}
                      disabled={savingNote || !quickNote.trim()}
                      className="text-xs h-9 px-3 gap-1 shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {savingNote ? "Saving..." : "Log"}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                Select a lead from the list to view their 360° profile.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PATTERN 4: SPREADSHEET / DATA-GRID UI                                     */}
      {/* ========================================================================= */}
      {viewMode === "grid" && (
        <div className="space-y-3">
          {/* Bulk Action Toolbar */}
          {selectedRowIds.size > 0 && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-xs animate-in fade-in">
              <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300 font-semibold">
                <span>{selectedRowIds.size} leads selected</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkStatusChange("contacted")}
                  className="h-7 text-xs bg-white dark:bg-slate-900"
                >
                  Mark Contacted
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkStatusChange("qualified")}
                  className="h-7 text-xs bg-white dark:bg-slate-900"
                >
                  Mark Qualified
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleBulkRescore}
                  className="h-7 text-xs bg-white dark:bg-slate-900 gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Rescore
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleExportCSV(true)}
                  className="h-7 text-xs gap-1 shadow-sm"
                >
                  <Download className="w-3 h-3" /> Export Selected
                </Button>
              </div>
            </div>
          )}

          {/* High-Density Data Table */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800 text-[10px]">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedRowIds.size === sortedLeads.length && sortedLeads.length > 0}
                        onChange={handleToggleSelectAll}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th
                      className="p-3 cursor-pointer hover:text-slate-900 transition"
                      onClick={() => {
                        setSortField("name");
                        setSortAsc(!sortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        Lead Contact <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th
                      className="p-3 cursor-pointer hover:text-slate-900 transition"
                      onClick={() => {
                        setSortField("company");
                        setSortAsc(!sortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        Company & Title <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th
                      className="p-3 cursor-pointer hover:text-slate-900 transition"
                      onClick={() => {
                        setSortField("score");
                        setSortAsc(!sortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        Score <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th
                      className="p-3 cursor-pointer hover:text-slate-900 transition"
                      onClick={() => {
                        setSortField("status");
                        setSortAsc(!sortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        Inline Status Editor <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="p-3">Source</th>
                    <th
                      className="p-3 cursor-pointer hover:text-slate-900 transition"
                      onClick={() => {
                        setSortField("date");
                        setSortAsc(!sortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        Added <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center">
                        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                      </td>
                    </tr>
                  ) : sortedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                        No leads found.
                      </td>
                    </tr>
                  ) : (
                    sortedLeads.map((lead) => {
                      const score = getEffectiveScore(lead);
                      const isRowChecked = selectedRowIds.has(lead.id);

                      return (
                        <tr
                          key={lead.id}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                            isRowChecked ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                          }`}
                        >
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={isRowChecked}
                              onChange={() => handleToggleSelectRow(lead.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>

                          <td className="p-3">
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {lead.first_name} {lead.last_name}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {lead.email}
                            </div>
                          </td>

                          <td className="p-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {lead.company || "—"}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {lead.job_title || lead.industry || "—"}
                            </div>
                          </td>

                          <td className="p-3">{getScoreBadge(score)}</td>

                          {/* INLINE STATUS SELECTOR DROPDOWN */}
                          <td className="p-3">
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                handleUpdateStatus(lead.id, e.target.value as LeadStatus)
                              }
                              className={`text-[11px] font-semibold py-1 px-2 rounded-lg border focus:outline-none focus:ring-1 focus:ring-blue-500 ${getStatusColor(
                                lead.status
                              )}`}
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="qualified">Qualified</option>
                              <option value="unqualified">Unqualified</option>
                              <option value="converted">Converted</option>
                            </select>
                          </td>

                          <td className="p-3">
                            <SourceBadge source={lead.score_source || "ml_model"} />
                          </td>

                          <td className="p-3 text-slate-400 text-[11px]">
                            {formatDate(lead.created_at)}
                          </td>

                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRescore(lead.id)}
                                title="Rescore with AI"
                                className="h-7 w-7 p-0"
                              >
                                <RefreshCw className="w-3 h-3" />
                              </Button>

                              {lead.status === "qualified" && !lead.converted_customer_id && (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleConvertToCustomer(lead.id)}
                                  className="h-7 px-2 text-[10px] bg-emerald-600 hover:bg-emerald-700"
                                >
                                  Convert
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal for creating a Lead */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Prospective Lead"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                First Name *
              </label>
              <Input
                required
                placeholder="Jane"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Last Name *
              </label>
              <Input
                required
                placeholder="Doe"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address *
              </label>
              <Input
                type="email"
                required
                placeholder="jane.doe@enterprise.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Phone Number
              </label>
              <Input
                placeholder="+1 (555) 234-5678"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Company Name *
              </label>
              <Input
                required
                placeholder="Apex Technologies"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Job Title
              </label>
              <Input
                placeholder="VP of Engineering"
                value={formData.job_title}
                onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Industry
            </label>
            <Input
              placeholder="FinTech / SaaS"
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            />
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
              {creating ? "Saving..." : "Create Lead"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
