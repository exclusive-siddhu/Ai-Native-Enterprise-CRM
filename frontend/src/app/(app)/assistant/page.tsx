"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { ActionDraft, ChatMessage } from "@/types/agent";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDateTime } from "@/lib/utils";
import {
  Bot,
  User,
  Send,
  ShieldCheck,
  Cpu,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

const HIDDEN_EDIT_KEYS = new Set([
  "owner_id",
  "assigned_to",
  "created_by_type",
  "lead_id",
  "customer_id",
  "opportunity_id",
  "followup_id",
  "interaction_id",
  "entity_id",
  "new_owner_id",
]);

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activeModel, setActiveModel] = useState<string>("gemini-3.1-flash-lite");
  const [draftPayloads, setDraftPayloads] = useState<Record<string, Record<string, any>>>({});
  const [draftEditing, setDraftEditing] = useState<Record<string, boolean>>({});
  const [draftBusy, setDraftBusy] = useState<Record<string, boolean>>({});
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const welcomeMessage = (): ChatMessage => ({
    id: "msg-welcome",
    sender: "assistant",
    content:
      "Hello! Ask me about your leads, deals, churn risk, uploaded documents, or ask me to create or update CRM records.",
    agents_used: [{ id: "crm_coordinator", label: "Workflow Coordinator" }],
    created_at: new Date().toISOString(),
  });

  useEffect(() => {
    setMessages([welcomeMessage()]);
  }, []);

  const handleNewChat = () => {
    if (loading) return;
    setSessionId(null);
    setDraftPayloads({});
    setDraftEditing({});
    setDraftErrors({});
    setMessages([welcomeMessage()]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputPrompt).trim();
    if (!prompt || loading) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: "user",
      content: prompt,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputPrompt("");
    setLoading(true);

    try {
      const runRes = await api.post<any>("/api/v1/agents/chat", {
        prompt,
        ...(sessionId ? { session_id: sessionId } : {}),
      });

      if (runRes.session_id) setSessionId(runRes.session_id);
      if (runRes.model_name) setActiveModel(runRes.model_name);

      const drafts: ActionDraft[] = Array.isArray(runRes.action_drafts) ? runRes.action_drafts : [];
      if (drafts.length > 0) {
        setDraftPayloads((prev) => {
          const next = { ...prev };
          for (const d of drafts) {
            next[d.id] = { ...(d.payload || {}) };
          }
          return next;
        });
      }

      const assistantMessage: ChatMessage = {
        id: runRes.id || `msg-${Date.now() + 1}`,
        sender: "assistant",
        content: runRes.response || runRes.output_result || "Done.",
        agents_used: runRes.agents_used || [],
        action_drafts: drafts,
        proposed_approval_id: runRes.proposed_approval_id,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-err-${Date.now()}`,
          sender: "assistant",
          content: err?.message || "Unable to reach the server right now. Please try again.",
          agents_used: [{ id: "crm_coordinator", label: "Workflow Coordinator" }],
          retryPrompt: prompt,
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const updateDraftField = (draftId: string, key: string, value: string) => {
    setDraftPayloads((prev) => ({
      ...prev,
      [draftId]: {
        ...(prev[draftId] || {}),
        [key]: value,
      },
    }));
  };

  const handleConfirmDraft = async (msgId: string, draft: ActionDraft) => {
    if (draftBusy[draft.id]) return;
    setDraftBusy((prev) => ({ ...prev, [draft.id]: true }));
    setDraftErrors((prev) => ({ ...prev, [draft.id]: "" }));
    try {
      const payloadToSend = draftPayloads[draft.id] || draft.payload;
      const res = await api.post<any>(`/api/v1/assistant/actions/${draft.id}/confirm`, {
        payload: payloadToSend,
      });
      api.clearCache();
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== msgId
            ? m
            : {
                ...m,
                action_drafts: (m.action_drafts || []).map((d) =>
                  d.id !== draft.id ? d : { ...d, status: "CONFIRMED", result: res }
                ),
              }
        )
      );
    } catch (err: any) {
      setDraftErrors((prev) => ({
        ...prev,
        [draft.id]: err?.message || "Could not confirm this action.",
      }));
    } finally {
      setDraftBusy((prev) => ({ ...prev, [draft.id]: false }));
    }
  };

  const handleCancelDraft = async (msgId: string, draft: ActionDraft) => {
    if (draftBusy[draft.id]) return;
    setDraftBusy((prev) => ({ ...prev, [draft.id]: true }));
    setDraftErrors((prev) => ({ ...prev, [draft.id]: "" }));
    try {
      await api.post<any>(`/api/v1/assistant/actions/${draft.id}/cancel`, {});
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== msgId
            ? m
            : {
                ...m,
                action_drafts: (m.action_drafts || []).map((d) =>
                  d.id !== draft.id ? d : { ...d, status: "CANCELLED" }
                ),
              }
        )
      );
    } catch (err: any) {
      setDraftErrors((prev) => ({
        ...prev,
        [draft.id]: err?.message || "Could not cancel this draft.",
      }));
    } finally {
      setDraftBusy((prev) => ({ ...prev, [draft.id]: false }));
    }
  };

  const quickPrompts = [
    "Create a lead",
    "Which deals are delayed?",
    "What should I do about a customer at risk of churn?",
    "List my overdue follow-ups",
    "What is the enterprise support SLA guarantee?",
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c] flex items-center gap-2">
            <Bot className="w-6 h-6 text-[#16181c]" />
            CRM AI Assistant & Coordinator
          </h1>
          <p className="text-sm text-[#4a4f58]">
            Natural language interface to specialist agents and human-in-the-loop workflows
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge source="llm" modelName={activeModel} />
          <Button variant="outline" size="sm" onClick={handleNewChat} disabled={loading} className="text-xs">
            New chat
          </Button>
          <Link href="/agents">
            <Button variant="outline" size="sm" className="text-xs gap-1">
              <Cpu className="w-3.5 h-3.5" /> Agent Ops
            </Button>
          </Link>
        </div>
      </div>

      {/* Chat Messages Box */}
      <Card className="flex-1 flex flex-col overflow-hidden p-0 crm-glass rounded-3xl">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === "user";

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#1c1f24] text-white shadow-md">
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-1.5">
                  <div
                    className={`rounded-2xl p-4 text-xs leading-relaxed shadow-xs ${
                      isUser
                        ? "bg-[#1c1f24] text-white rounded-tr-none"
                        : "crm-tile text-[#16181c] rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  {/* Pending Approval Notice Banner */}
                  {msg.proposed_approval_id && (
                    <div className="p-3 rounded-2xl crm-tile border border-amber-300 text-amber-900 text-xs flex items-center justify-between gap-3 shadow-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <strong className="font-semibold">Approval needed</strong>
                          <p className="text-[11px] text-amber-800">
                            This proposal is waiting for a manager to review it before anything changes.
                          </p>
                        </div>
                      </div>
                      <Link href="/approvals">
                        <Button
                          variant="primary"
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] px-2.5 py-1 gap-1"
                        >
                          Open Approval Center <ArrowRight className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  )}

                  {/* Action Draft Confirmation Cards */}
                  {msg.action_drafts &&
                    msg.action_drafts.map((draft) => {
                      const currentPayload = draftPayloads[draft.id] || draft.payload || {};
                      const editableEntries = Object.entries(currentPayload).filter(
                        ([k, v]) => !HIDDEN_EDIT_KEYS.has(k) && v !== null && v !== undefined && typeof v !== "object"
                      );
                      const isBusy = Boolean(draftBusy[draft.id]);
                      const errMsg = draftErrors[draft.id];

                      return (
                        <div
                          key={draft.id}
                          className="p-3.5 rounded-2xl crm-tile border border-[var(--crm-line)] text-xs space-y-2.5 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#16181c]">{draft.summary}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                draft.tier === "tier2"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {draft.tier === "tier2" ? "Manager approval required" : "Draft action"}
                            </span>
                          </div>

                          {draft.duplicate_warning && (
                            <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{draft.duplicate_warning}</span>
                            </div>
                          )}

                          {draft.status === "DRAFT" && draftEditing[draft.id] && editableEntries.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {editableEntries.map(([key, val]) => (
                                <label key={key} className="block space-y-0.5">
                                  <span className="text-[10px] uppercase tracking-wide text-[#717885]">
                                    {key.replace(/_/g, " ")}
                                  </span>
                                  <input
                                    type="text"
                                    value={String(val)}
                                    onChange={(e) => updateDraftField(draft.id, key, e.target.value)}
                                    disabled={isBusy}
                                    className="w-full rounded-lg border border-[var(--crm-line)] bg-white/80 px-2.5 py-1 text-xs text-[#16181c] focus:outline-none focus:ring-1 focus:ring-[#1c1f24]"
                                  />
                                </label>
                              ))}
                            </div>
                          )}

                          {draft.status === "DRAFT" && (
                            <div className="flex items-center gap-2 pt-1">
                              <Button
                                type="button"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleConfirmDraft(msg.id, draft)}
                                className="text-[11px] px-3 py-1"
                              >
                                {isBusy ? "Working..." : draft.tier === "tier2" ? "Submit for Approval" : "Confirm"}
                              </Button>
                              {editableEntries.length > 0 && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setDraftEditing((prev) => ({ ...prev, [draft.id]: !prev[draft.id] }))
                                  }
                                  className="text-[11px] px-3 py-1"
                                >
                                  {draftEditing[draft.id] ? "Done editing" : "Edit"}
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleCancelDraft(msg.id, draft)}
                                className="text-[11px] px-3 py-1"
                              >
                                Cancel
                              </Button>
                            </div>
                          )}

                          {draft.status === "CONFIRMED" && (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                              <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                {draft.tier === "tier2"
                                  ? draft.result?.status === "executed"
                                    ? "Confirmed and executed (auto-approved for Admin)."
                                    : "Sent to the Approval Center for manager review."
                                  : draft.result?.label || "Confirmed and saved."}
                              </span>
                              <Link
                                href={draft.result?.link || (draft.tier === "tier2" ? "/approvals" : "/dashboard")}
                                className="font-medium underline hover:no-underline flex items-center gap-1 shrink-0"
                              >
                                {draft.tier === "tier2" ? "Open Approval Center" : "View in CRM"}
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          )}

                          {draft.status === "CANCELLED" && (
                            <div className="flex items-center gap-1.5 text-[11px] text-[#717885]">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Draft cancelled. Nothing was changed.</span>
                            </div>
                          )}

                          {errMsg && <p className="text-[11px] text-red-600">{errMsg}</p>}
                        </div>
                      );
                    })}

                  {!isUser && msg.retryPrompt && (
                    <div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loading}
                        onClick={() => handleSendMessage(msg.retryPrompt)}
                        className="text-[11px] px-3 py-1"
                      >
                        Retry
                      </Button>
                    </div>
                  )}

                  {!isUser && msg.agents_used && msg.agents_used.length > 0 && (
                    <span className="block text-[10px] text-[#717885]">
                      Handled by {msg.agents_used.map((a) => a.label).join(", ")}
                    </span>
                  )}

                  <span className="block text-[10px] text-[#717885]">
                    {formatDateTime(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#1c1f24] text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 rounded-2xl crm-tile text-xs text-[#4a4f58] flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
                <span>Workflow Coordinator & specialist agents working...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts Bar */}
        <div className="p-2 border-t border-[var(--crm-line)] overflow-x-auto flex gap-2">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(qp)}
              disabled={loading}
              className="crm-pill hover:border-black/30 hover:text-[#16181c] cursor-pointer whitespace-nowrap shrink-0"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 border-t border-[var(--crm-line)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ask about leads, deals, churn risk, uploaded documents, or follow-up proposals..."
              disabled={loading}
              className="flex-1 text-xs px-3 py-2.5 crm-input"
            />
            <Button type="submit" variant="primary" disabled={loading || !inputPrompt.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
