"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { ChatMessage, ToolCall } from "@/types/agent";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDateTime } from "@/lib/utils";
import {
  Bot,
  User,
  Send,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Cpu,
  Clock,
  ArrowRight,
  Info,
} from "lucide-react";

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initial welcome message
  useEffect(() => {
    setMessages([
      {
        id: "msg-welcome",
        sender: "assistant",
        content:
          "Hello! I am your Enterprise CRM Coordinator. I orchestrate our specialist agents (Lead Intelligence, Customer Intelligence, Sales Intelligence, and Grounded Knowledge RAG). How can I assist with your pipeline today?",
        created_at: new Date().toISOString(),
      },
    ]);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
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
      });

      const assistantMessage: ChatMessage = {
        id: runRes.id || `msg-${Date.now() + 1}`,
        sender: "assistant",
        content: runRes.response || runRes.output_result || "Task processed successfully.",
        tool_calls: runRes.tool_calls || [],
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
          content: `Error processing agent workflow: ${err.message}`,
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleToolExpand = (id: string) => {
    setExpandedTools((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const quickPrompts = [
    "Analyze and prioritize our open leads",
    "Identify enterprise customers at churn risk",
    "Summarize delayed deals in the pipeline",
    "What is the enterprise support SLA guarantee?",
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bot className="w-6 h-6 text-blue-600" />
            CRM AI Assistant & Coordinator
          </h1>
          <p className="text-sm text-slate-500">
            Natural language interface to specialist tools and human-in-the-loop workflows
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge source="llm" />
          <Link href="/agents">
            <Button variant="outline" size="sm" className="text-xs gap-1">
              <Cpu className="w-3.5 h-3.5" /> Agent Ops
            </Button>
          </Link>
        </div>
      </div>

      {/* Chat Messages Box */}
      <Card className="flex-1 flex flex-col overflow-hidden p-0 bg-slate-50/50">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === "user";

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isUser
                      ? "bg-slate-800 text-white"
                      : "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Body */}
                <div className="space-y-2">
                  <div
                    className={`rounded-2xl p-4 text-xs leading-relaxed shadow-xs ${
                      isUser
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : "bg-white text-slate-900 border border-slate-200/80 rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  {/* Tool Call Logs */}
                  {!isUser && msg.tool_calls && msg.tool_calls.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-slate-400" />
                        Executed Specialist Tools ({msg.tool_calls.length}):
                      </p>
                      {msg.tool_calls.map((tool, idx) => {
                        const isExpanded = !!expandedTools[`${msg.id}-${idx}`];
                        return (
                          <div
                            key={idx}
                            className="rounded-lg border border-slate-200 bg-white p-2 text-[11px] shadow-2xs"
                          >
                            <button
                              onClick={() => toggleToolExpand(`${msg.id}-${idx}`)}
                              className="w-full flex items-center justify-between text-left font-semibold text-slate-700 hover:text-blue-600"
                            >
                              <span className="font-mono text-blue-700">
                                {tool.tool_name}()
                              </span>
                              <div className="flex items-center gap-2">
                                {tool.latency_ms && (
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {tool.latency_ms}ms
                                  </span>
                                )}
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-700">
                                  {tool.status}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3 text-slate-400" />
                                ) : (
                                  <ChevronDown className="w-3 h-3 text-slate-400" />
                                )}
                              </div>
                            </button>

                            {isExpanded && (
                              <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 font-mono text-[10px] bg-slate-50 p-2 rounded">
                                <p className="text-slate-500 font-bold">Arguments:</p>
                                <pre className="text-slate-700 overflow-x-auto">
                                  {JSON.stringify(tool.arguments, null, 2)}
                                </pre>
                                {tool.result && (
                                  <>
                                    <p className="text-slate-500 font-bold mt-1">Output Result:</p>
                                    <pre className="text-slate-700 overflow-x-auto max-h-36">
                                      {JSON.stringify(tool.result, null, 2)}
                                    </pre>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Pending Approval Notice Banner */}
                  {msg.proposed_approval_id && (
                    <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-center justify-between gap-3 shadow-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <strong className="font-semibold">Action Created in Pending State</strong>
                          <p className="text-[11px] text-amber-700">
                            Proposal requires human review before execution.
                          </p>
                        </div>
                      </div>
                      <Link href="/approvals">
                        <Button
                          variant="primary"
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] px-2.5 py-1 gap-1"
                        >
                          Review in Center <ArrowRight className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  )}

                  <span className="block text-[10px] text-slate-400">
                    {formatDateTime(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
                <span>Coordinator is delegating to specialist agents...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts Bar */}
        <div className="p-2 border-t border-slate-200 bg-white/80 overflow-x-auto flex gap-2">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(qp)}
              disabled={loading}
              className="text-[11px] px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-500 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 border-t border-slate-200 bg-white">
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
              placeholder="Ask coordinator: e.g. Schedule a follow-up for Acme Corp next Monday..."
              disabled={loading}
              className="flex-1 text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
