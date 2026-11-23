"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  UserCheck,
  Sparkles,
  Bot,
  Brain,
  Database,
  Lock,
  ArrowRight,
  TrendingUp,
  Radar,
  CheckCircle2,
  Zap,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const setDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    if (demoEmail.startsWith("admin")) setPassword("AdminPass123!");
    else if (demoEmail.startsWith("manager")) setPassword("ManagerPass123!");
    else setPassword("RepPass123!");
  };

  return (
    <div className="min-h-screen text-[#16181c] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* ========================================================================= */}
      {/* BENTO GRID LOGIN & CAPABILITY SHOWCASE                                    */}
      {/* ========================================================================= */}
      <div className="w-full max-w-6xl space-y-5">
        
        {/* Top Header Strip */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-2 border-b border-[var(--crm-line)]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#1c1f24] flex items-center justify-center font-black text-white shadow-md">
              AI
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#16181c]">
                  AI-Native Enterprise CRM
                </h1>
                <span className="crm-pill">
                  v1.0.0 · Supabase
                </span>
              </div>
              <p className="text-xs text-[#4a4f58]">
                Google ADK Multi-Agent Orchestration · pgvector RAG · SHAP Explainability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#4a4f58] font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Systems Operational</span>
          </div>
        </div>

        {/* Responsive 12-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          
          {/* --------------------------------------------------------------------- */}
          {/* TILE 1: Platform Capabilities Hero Bento Tile (7 cols)                */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-7 crm-glass rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Next-Generation Enterprise Architecture
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#16181c] leading-tight">
                Autonomous Agents with Deterministic Governance
              </h2>
              <p className="text-xs sm:text-sm text-[#4a4f58] mt-2 leading-relaxed max-w-xl">
                Experience an AI CRM built from first principles: specialized Google ADK agents, transparent rule + ML propensity scoring, and a mandatory human approval barrier for high-stakes decisions.
              </p>
            </div>

            {/* Inner Bento Grid Features (2x2) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {/* Feature 1 */}
              <div className="p-3.5 crm-tile space-y-1.5 hover:border-black/20 transition">
                <div className="flex items-center gap-2 text-[#16181c]">
                  <Bot className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-xs text-[#16181c]">ADK Multi-Agent Team</span>
                </div>
                <p className="text-[11px] text-[#4a4f58] leading-normal">
                  Coordinator, Lead Intelligence, Customer Health, and RAG specialists orchestrating customer lifecycles.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-3.5 crm-tile space-y-1.5 hover:border-black/20 transition">
                <div className="flex items-center gap-2 text-[#16181c]">
                  <Brain className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-xs text-[#16181c]">ML Propensity & SHAP</span>
                </div>
                <p className="text-[11px] text-[#4a4f58] leading-normal">
                  Transparent feature weights explain every churn probability and lead score with zero black-box mystery.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-3.5 crm-tile space-y-1.5 hover:border-black/20 transition">
                <div className="flex items-center gap-2 text-[#16181c]">
                  <Lock className="w-4 h-4 text-amber-600" />
                  <span className="font-bold text-xs text-[#16181c]">Zero Direct-Write Gate</span>
                </div>
                <p className="text-[11px] text-[#4a4f58] leading-normal">
                  Strict human-in-the-loop gatekeeper. Agents draft actions; authorized managers review and approve.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="p-3.5 crm-tile space-y-1.5 hover:border-black/20 transition">
                <div className="flex items-center gap-2 text-[#16181c]">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-xs text-[#16181c]">Grounded pgvector RAG</span>
                </div>
                <p className="text-[11px] text-[#4a4f58] leading-normal">
                  768-dim embeddings in Supabase PostgreSQL deliver 100% cited answers without hallucination.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-[#717885] border-t border-[var(--crm-line)]">
              <span className="flex items-center gap-1.5 text-[#4a4f58]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Live on Supabase Pooler (Port 5432)
              </span>
              <span className="font-mono text-[11px] text-[#717885]">FastAPI · Next.js 14</span>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* TILE 2: Authentication & Role Switcher Bento Tile (5 cols)             */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-5 crm-glass-strong rounded-3xl p-6 sm:p-7 shadow-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[var(--crm-line)]">
                <div>
                  <h3 className="text-base font-bold text-[#16181c]">Sign In to Workspace</h3>
                  <p className="text-xs text-[#4a4f58] mt-0.5">Enter credentials or choose a pre-seeded demo role</p>
                </div>
                <div className="p-2 rounded-2xl bg-[#1c1f24] text-white">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <Input
                  label="Corporate Email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@crm.internal"
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full mt-2 h-10 font-bold shadow-lg shadow-black/10 gap-2"
                  isLoading={loading}
                >
                  <span>Authenticate & Enter Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            </div>

            {/* Quick Demo Fill Buttons */}
            <div className="pt-4 border-t border-[var(--crm-line)]">
              <p className="text-[11px] font-semibold text-[#4a4f58] mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                1-Click Pre-Seeded Roles:
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoAccount("admin@crm.internal")}
                  className="rounded-xl crm-tile p-2.5 text-left hover:border-black/30 hover:bg-white transition group"
                >
                  <p className="text-xs font-bold text-[#16181c] group-hover:text-blue-700 transition">Admin</p>
                  <p className="text-[10px] text-[#717885] mt-0.5">Full System</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("manager@crm.internal")}
                  className="rounded-xl crm-tile p-2.5 text-left hover:border-black/30 hover:bg-white transition group"
                >
                  <p className="text-xs font-bold text-[#16181c] group-hover:text-blue-700 transition">Manager</p>
                  <p className="text-[10px] text-[#717885] mt-0.5">Approvals</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("rep@crm.internal")}
                  className="rounded-xl crm-tile p-2.5 text-left hover:border-black/30 hover:bg-white transition group"
                >
                  <p className="text-xs font-bold text-[#16181c] group-hover:text-blue-700 transition">Sales Rep</p>
                  <p className="text-[10px] text-[#717885] mt-0.5">Pipeline</p>
                </button>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* TILE 3: Bottom Bento Feature Ticker (Full 12 cols)                    */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-12 crm-glass rounded-2xl p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#16181c]">100% Citation Grounding</p>
                <p className="text-[10px] text-[#717885]">Strict chunk verification & anti-injection</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#16181c]">Zero Direct DB Writes</p>
                <p className="text-[10px] text-[#717885]">Autonomous actions require human sign-off</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#16181c]">RandomForest + SHAP</p>
                <p className="text-[10px] text-[#717885]">Explainable churn risk factor analysis</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#16181c]">Enterprise PostgreSQL</p>
                <p className="text-[10px] text-[#717885]">Multi-tenant RLS & immutable audit logs</p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}