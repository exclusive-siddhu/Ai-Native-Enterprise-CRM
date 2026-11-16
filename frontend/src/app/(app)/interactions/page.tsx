"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Interaction, InteractionChannel } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDateTime } from "@/lib/utils";
import {
  MessageSquare,
  Phone,
  Mail,
  Users,
  FileText,
  Sparkles,
  Plus,
  RefreshCw,
  CheckCircle,
} from "lucide-react";

export default function InteractionsPage() {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  // New Interaction Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    channel: "call" as InteractionChannel,
    direction: "outbound" as "inbound" | "outbound" | "internal",
    subject: "",
    content: "",
  });

  // AI Summarize Modal
  const [summarizeOpen, setSummarizeOpen] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [activeInteraction, setActiveInteraction] = useState<Interaction | null>(null);
  const [summaryResult, setSummaryResult] = useState<{
    summary: string;
    action_items: string[];
    suggested_followups: string[];
    source_type: any;
  } | null>(null);

  const fetchInteractions = async () => {
    try {
      setLoading(true);
      const data = await api.get<Interaction[]>("/api/v1/interactions");
      setInteractions(data);
    } catch (err) {
      console.error("Error loading interactions", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await api.post("/api/v1/interactions", formData);
      setCreateOpen(false);
      setFormData({
        channel: "call",
        direction: "outbound",
        subject: "",
        content: "",
      });
      fetchInteractions();
    } catch (err) {
      alert("Failed to log interaction: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleTriggerSummarize = async (interaction: Interaction) => {
    setActiveInteraction(interaction);
    setSummaryResult(null);
    setSummarizeOpen(true);
    setSummarizing(true);
    try {
      const res = await api.post<any>(`/api/v1/interactions/${interaction.id}/summarize`);
      setSummaryResult(res);
      fetchInteractions();
    } catch (err) {
      alert("AI Summarization failed: " + err);
    } finally {
      setSummarizing(false);
    }
  };

  const getChannelIcon = (ch: InteractionChannel) => {
    switch (ch) {
      case "email":
        return <Mail className="w-4 h-4 text-blue-500" />;
      case "call":
        return <Phone className="w-4 h-4 text-emerald-500" />;
      case "meeting":
        return <Users className="w-4 h-4 text-purple-500" />;
      case "note":
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Customer Interactions
          </h1>
          <p className="text-sm text-slate-500">
            Omnichannel call transcripts, emails, and Gemini AI key action item extraction
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchInteractions} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Log Interaction
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : interactions.length === 0 ? (
        <Card className="p-12 text-center text-slate-500">
          No interactions logged yet. Click &quot;Log Interaction&quot; to add notes or call transcripts.
        </Card>
      ) : (
        <div className="space-y-4">
          {interactions.map((item) => (
            <Card key={item.id} className="hover:border-slate-300 transition-colors">
              <CardContent className="p-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 mt-1">
                      {getChannelIcon(item.channel)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{item.subject}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.direction}
                        </span>
                        {item.source_type && <SourceBadge source={item.source_type} />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Logged on {formatDateTime(item.created_at)}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTriggerSummarize(item)}
                    className="gap-1.5 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Summarize
                  </Button>
                </div>

                {/* Content body */}
                <div className="mt-3 text-xs text-slate-700 bg-slate-50/70 p-3 rounded-lg border border-slate-100 font-sans leading-relaxed">
                  {item.content}
                </div>

                {/* If already summarized */}
                {item.summary && (
                  <div className="mt-3 p-3 rounded-lg bg-blue-50/50 border border-blue-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-blue-900 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        AI Summary:
                      </span>
                      <SourceBadge source={item.source_type || "llm"} />
                    </div>
                    <p className="text-xs text-blue-950">{item.summary}</p>
                    {item.action_items && item.action_items.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-blue-200/50">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800 mb-1">
                          Extracted Action Items:
                        </p>
                        <ul className="list-disc pl-4 text-xs text-blue-900 space-y-0.5">
                          {item.action_items.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Log Interaction Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Log Customer Interaction">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Channel"
              value={formData.channel}
              onChange={(e) =>
                setFormData({ ...formData, channel: e.target.value as InteractionChannel })
              }
            >
              <option value="call">Call</option>
              <option value="email">Email</option>
              <option value="meeting">Meeting</option>
              <option value="note">Internal Note</option>
            </Select>
            <Select
              label="Direction"
              value={formData.direction}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  direction: e.target.value as "inbound" | "outbound" | "internal",
                })
              }
            >
              <option value="outbound">Outbound</option>
              <option value="inbound">Inbound</option>
              <option value="internal">Internal</option>
            </Select>
          </div>
          <Input
            label="Subject"
            required
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="e.g. Discovery call regarding enterprise SLA & custom connectors"
          />
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700">Detailed Notes / Transcript</label>
            <textarea
              required
              rows={4}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full text-xs p-2 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Paste call notes or transcript here..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Save Interaction
            </Button>
          </div>
        </form>
      </Dialog>

      {/* AI Summary Modal */}
      <Dialog
        open={summarizeOpen}
        onOpenChange={setSummarizeOpen}
        title="Gemini AI Interaction Analysis"
        description="Structured briefing, key action items, and automated follow-up suggestions"
      >
        <div className="space-y-4">
          {summarizing ? (
            <div className="p-8 text-center space-y-3">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-xs text-slate-500">Gemini LLM is synthesizing notes & extracting actions...</p>
            </div>
          ) : summaryResult ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border">
                <span className="text-xs font-medium text-slate-700">Model Origin</span>
                <SourceBadge source={summaryResult.source_type || "llm"} />
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-800 mb-1">Executive Summary</h4>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border leading-relaxed">
                  {summaryResult.summary}
                </p>
              </div>

              {summaryResult.action_items?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 mb-1">Extracted Action Items</h4>
                  <ul className="rounded-lg border divide-y divide-slate-100 text-xs">
                    {summaryResult.action_items.map((act, i) => (
                      <li key={i} className="p-2.5 flex items-center gap-2 text-slate-700">
                        <CheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {act}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {summaryResult.suggested_followups?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 mb-1">Suggested Follow-ups</h4>
                  <ul className="rounded-lg border divide-y divide-slate-100 text-xs">
                    {summaryResult.suggested_followups.map((fup, i) => (
                      <li key={i} className="p-2.5 flex items-center gap-2 text-amber-700 bg-amber-50/30">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        {fup}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setSummarizeOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
