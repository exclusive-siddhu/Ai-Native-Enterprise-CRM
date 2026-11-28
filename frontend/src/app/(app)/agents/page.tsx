"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AgentRun, ToolCall } from "@/types/agent";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDateTime } from "@/lib/utils";
import {
  Cpu,
  Bot,
  Play,
  CheckCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  Terminal,
  Shield,
  Layers,
} from "lucide-react";

export default function AgentsOpsPage() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTaskPrompt, setActiveTaskPrompt] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("crm_coordinator");
  const [running, setRunning] = useState(false);

  // Tool Call Modal
  const [toolModalOpen, setToolModalOpen] = useState(false);
  const [selectedRun, setSelectedRun] = useState<AgentRun | null>(null);

  const fetchRuns = async () => {
    try {
      setLoading(true);
      const data = await api.get<AgentRun[]>("/api/v1/agents/runs");
      setRuns(data);
    } catch (err) {
      console.error("Failed to load agent runs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const handleTriggerRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskPrompt.trim()) return;

    try {
      setRunning(true);
      await api.post("/api/v1/agents/chat", {
        agent_name: selectedAgent,
        prompt: activeTaskPrompt.trim(),
      });
      setActiveTaskPrompt("");
      fetchRuns();
    } catch (err: any) {
      alert("Agent execution failed: " + err.message);
    } finally {
      setRunning(false);
    }
  };

  const agentCards = [
    {
      name: "crm_coordinator",
      title: "CRM Coordinator (Root)",
      desc: "Routes queries, wraps sub-agents as AgentTools, drafts human approvals.",
      tools: ["lead_intelligence_tool", "customer_intelligence_tool", "sales_intelligence_tool", "knowledge_tool", "propose_followup", "propose_status_change"],
      badge: "Root Coordinator",
    },
    {
      name: "lead_intelligence",
      title: "Lead Intelligence",
      desc: "Evaluates lead velocity, computes dual rule/ML scores, tracks touchpoints.",
      tools: ["get_leads", "get_lead", "get_lead_score"],
      badge: "Specialist",
    },
    {
      name: "customer_intelligence",
      title: "Customer Intelligence",
      desc: "Monitors account health, predicts churn probability, surfaces SHAP factors.",
      tools: ["get_customers", "get_customer", "get_churn_risk"],
      badge: "Specialist",
    },
    {
      name: "sales_intelligence",
      title: "Sales Intelligence",
      desc: "Analyzes pipeline bottlenecks, stalled opportunities, and stage velocities.",
      tools: ["get_opportunities", "get_pipeline_summary"],
      badge: "Specialist",
    },
    {
      name: "knowledge_agent",
      title: "Knowledge RAG Agent",
      desc: "Retrieves customer context from 768-dim embeddings with citations.",
      tools: ["search_documents"],
      badge: "Grounded RAG",
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="success">Completed</Badge>;
      case "running":
        return <Badge variant="warning">Running</Badge>;
      case "awaiting_approval":
        return <Badge variant="default">Awaiting Approval</Badge>;
      case "failed":
      default:
        return <Badge variant="danger">Failed</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c] flex items-center gap-2">
            <Cpu className="w-6 h-6 text-[#16181c]" />
            Agent Operations Center (Module 9)
          </h1>
          <p className="text-sm text-[#4a4f58]">
            Google ADK multi-agent runtime telemetry, tool execution histories, and session traces
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge source="llm" />
          <Button variant="outline" size="sm" onClick={fetchRuns} title="Refresh runs">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Roster of ADK Specialists */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {agentCards.map((ag) => (
          <Card key={ag.name} className="p-3.5 space-y-2 border-[var(--crm-line)]">
            <div className="flex items-center justify-between">
              <Bot className="w-4 h-4 text-blue-600" />
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {ag.badge}
              </span>
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#16181c]">{ag.title}</h4>
              <p className="text-[11px] text-[#4a4f58] mt-1 leading-snug">{ag.desc}</p>
            </div>
            <div className="pt-2 border-t border-[var(--crm-line)]">
              <p className="text-[9px] font-mono text-[#717885]">
                Tools: {ag.tools.length} permitted
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* Manual Task Submission Box */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Play className="w-4 h-4 text-emerald-600" />
            <CardTitle className="text-sm font-semibold text-[#16181c]">Dispatch Agent Task</CardTitle>
          </div>
          <CardDescription className="text-xs text-[#4a4f58]">
            Trigger a controlled agent run directly through the Google ADK execution harness
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTriggerRun} className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="text-xs py-2 px-3 crm-input"
            >
              <option value="crm_coordinator">Coordinator (Full Workflow)</option>
              <option value="lead_intelligence">Lead Specialist Only</option>
              <option value="customer_intelligence">Customer Specialist Only</option>
              <option value="sales_intelligence">Sales Specialist Only</option>
              <option value="knowledge_agent">Knowledge RAG Only</option>
            </select>
            <input
              type="text"
              value={activeTaskPrompt}
              onChange={(e) => setActiveTaskPrompt(e.target.value)}
              placeholder="Enter instruction for agent harness..."
              className="flex-1 text-xs px-3 py-2 crm-input"
            />
            <Button type="submit" variant="primary" size="sm" isLoading={running} className="gap-1.5">
              <Play className="w-3.5 h-3.5" /> Run Task
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Execution Runs History */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#16181c]" />
              <CardTitle className="text-base text-[#16181c]">Execution Run History</CardTitle>
            </div>
            <span className="text-xs text-[#717885]">{runs.length} Recorded Runs</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#1c1f24] border-t-transparent" />
            </div>
          ) : runs.length === 0 ? (
            <div className="p-12 text-center text-[#717885] text-xs italic">
              No agent runs logged yet. Submit a task above or chat with the Assistant.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Prompt</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tools Invoked</TableHead>
                  <TableHead>Executed At</TableHead>
                  <TableHead className="text-right">Inspection</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {run.agent_name}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-[#16181c]">
                      {run.prompt || run.input_prompt || "—"}
                    </TableCell>
                    <TableCell>{getStatusBadge(run.status)}</TableCell>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-[#16181c] bg-black/5 px-2 py-0.5 rounded-full">
                        {run.tool_calls?.length || 0} tools
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-[#717885]">
                      {formatDateTime(run.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRun(run);
                          setToolModalOpen(true);
                        }}
                        className="text-xs text-[#16181c] font-semibold hover:bg-black/5"
                      >
                        View Logs
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Tool Call Log Inspector Modal */}
      <Dialog
        open={toolModalOpen}
        onOpenChange={setToolModalOpen}
        title={`Telemetry Trace: ${selectedRun?.agent_name}`}
        description="Inspect tool invocation latency, arguments, and return payload"
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="p-3 crm-tile text-xs space-y-1">
            <p className="font-bold text-[#16181c]">Instruction Prompt:</p>
            <p className="text-[#4a4f58] italic">{selectedRun?.prompt || selectedRun?.input_prompt || "No prompt recorded"}</p>
          </div>

          {(selectedRun?.response || selectedRun?.output_result) && (
            <div className="p-3 crm-tile text-xs space-y-1">
              <p className="font-bold text-[#16181c]">Agent Response:</p>
              <div className="text-[#4a4f58] whitespace-pre-wrap max-h-48 overflow-y-auto">
                {selectedRun?.response || selectedRun?.output_result}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#16181c] uppercase tracking-wider">
              Tool Calls ({selectedRun?.tool_calls?.length || 0})
            </h4>

            {(!selectedRun?.tool_calls || selectedRun.tool_calls.length === 0) ? (
              <p className="text-xs text-[#717885] italic">No tools were invoked during this run.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {selectedRun.tool_calls.map((tc, idx) => (
                  <div key={idx} className="p-3 rounded-2xl crm-tile space-y-2 font-mono text-[11px]">
                    <div className="flex items-center justify-between border-b border-[var(--crm-line)] pb-1 font-sans">
                      <span className="font-bold text-blue-700">{tc.tool_name}()</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                        {tc.status} · {tc.latency_ms ?? tc.duration_ms ?? 12}ms
                      </span>
                    </div>
                    <div>
                      <p className="text-[#4a4f58] font-bold">Input Arguments:</p>
                      <pre className="text-[#16181c] bg-black/5 p-2 rounded-xl overflow-x-auto text-[10px]">
                        {JSON.stringify(tc.arguments, null, 2)}
                      </pre>
                    </div>
                    {(tc.result || tc.result_summary) && (
                      <div>
                        <p className="text-[#4a4f58] font-bold">Return Result:</p>
                        <pre className="text-[#16181c] bg-black/5 p-2 rounded-xl overflow-x-auto text-[10px] whitespace-pre-wrap">
                          {typeof (tc.result ?? tc.result_summary) === "string"
                            ? (tc.result ?? tc.result_summary)
                            : JSON.stringify(tc.result ?? tc.result_summary, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--crm-line)]">
            <Button variant="outline" onClick={() => setToolModalOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}