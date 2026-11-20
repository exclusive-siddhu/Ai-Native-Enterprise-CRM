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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* ========================================================================= */}
      {/* BENTO GRID LOGIN & CAPABILITY SHOWCASE                                    */}
      {/* ========================================================================= */}
      <div className="w-full max-w-6xl space-y-5">
        
        {/* Top Header Strip */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-black text-white shadow-lg shadow-blue-500/20">
              AI
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  AI-Native Enterprise CRM
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  v1.0.0 · Supabase
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Google ADK Multi-Agent Orchestration · pgvector RAG · SHAP Explainability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Systems Operational</span>
          </div>
        </div>

        {/* Responsive 12-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          
          {/* --------------------------------------------------------------------- */}
          {/* TILE 1: Platform Capabilities Hero Bento Tile (7 cols)                */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900/90 to-blue-950/30 p-6 sm:p-8 shadow-2xl flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Next-Generation Enterprise Architecture
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                Autonomous Agents with Deterministic Governance
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed max-w-xl">
                Experience an AI CRM built from first principles: specialized Google ADK agents, transparent rule + ML propensity scoring, and a mandatory human approval barrier for high-stakes decisions.
              </p>
            </div>

            {/* Inner Bento Grid Features (2x2) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {/* Feature 1 */}
              <div className="p-3.5 rounded-2xl border border-slate-800 bg-slate-950/60 space-y-1.5 hover:border-blue-500/40 transition">
                <div className="flex items-center gap-2 text-blue-400">
                  <Bot className="w-4 h-4" />
                  <span className="font-bold text-xs text-white">ADK Multi-Agent Team</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Coordinator, Lead Intelligence, Customer Health, and RAG specialists orchestrating customer lifecycles.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-3.5 rounded-2xl border border-slate-800 bg-slate-950/60 space-y-1.5 hover:border-purple-500/40 transition">
                <div className="flex items-center gap-2 text-purple-400">
                  <Brain className="w-4 h-4" />
                  <span className="font-bold text-xs text-white">ML Propensity & SHAP</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Transparent feature weights explain every churn probability and lead score with zero black-box mystery.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-3.5 rounded-2xl border border-slate-800 bg-slate-950/60 space-y-1.5 hover:border-amber-500/40 transition">
                <div className="flex items-center gap-2 text-amber-400">
                  <Lock className="w-4 h-4" />
                  <span className="font-bold text-xs text-white">Zero Direct-Write Gate</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Strict human-in-the-loop gatekeeper. Agents draft actions; authorized managers review and approve.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="p-3.5 rounded-2xl border border-slate-800 bg-slate-950/60 space-y-1.5 hover:border-emerald-500/40 transition">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Database className="w-4 h-4" />
                  <span className="font-bold text-xs text-white">Grounded pgvector RAG</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  768-dim embeddings in Supabase PostgreSQL deliver 100% cited answers without hallucination.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/80">
              <span className="flex items-center gap-1.5 text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Live on Supabase Pooler (Port 5432)
              </span>
              <span className="font-mono text-[11px] text-slate-500">FastAPI · Next.js 14</span>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* TILE 2: Authentication & Role Switcher Bento Tile (5 cols)             */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-7 shadow-2xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">Sign In to Workspace</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Enter credentials or choose a pre-seeded demo role</p>
                </div>
                <div className="p-2 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl bg-red-950/60 border border-red-800/80 p-3 text-xs text-red-200">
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
                  className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:border-blue-500"
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:border-blue-500"
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full mt-2 h-10 font-bold shadow-lg shadow-blue-600/20 gap-2"
                  isLoading={loading}
                >
                  <span>Authenticate & Enter Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            </div>

            {/* Quick Demo Fill Buttons */}
            <div className="pt-4 border-t border-slate-800">
              <p className="text-[11px] font-semibold text-slate-400 mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                1-Click Pre-Seeded Roles:
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoAccount("admin@crm.internal")}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-left hover:border-blue-500 hover:bg-slate-900 transition group"
                >
                  <p className="text-xs font-bold text-white group-hover:text-blue-400 transition">Admin</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Full System</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("manager@crm.internal")}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-left hover:border-blue-500 hover:bg-slate-900 transition group"
                >
                  <p className="text-xs font-bold text-white group-hover:text-blue-400 transition">Manager</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Approvals</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("rep@crm.internal")}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-left hover:border-blue-500 hover:bg-slate-900 transition group"
                >
                  <p className="text-xs font-bold text-white group-hover:text-blue-400 transition">Sales Rep</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Pipeline</p>
                </button>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* TILE 3: Bottom Bento Feature Ticker (Full 12 cols)                    */}
          {/* --------------------------------------------------------------------- */}
          <div className="lg:col-span-12 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-200">100% Citation Grounding</p>
                <p className="text-[10px] text-slate-500">Strict chunk verification & anti-injection</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-200">Zero Direct DB Writes</p>
                <p className="text-[10px] text-slate-500">Autonomous actions require human sign-off</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-200">RandomForest + SHAP</p>
                <p className="text-[10px] text-slate-500">Explainable churn risk factor analysis</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-200">Enterprise PostgreSQL</p>
                <p className="text-[10px] text-slate-500">Multi-tenant RLS & immutable audit logs</p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
