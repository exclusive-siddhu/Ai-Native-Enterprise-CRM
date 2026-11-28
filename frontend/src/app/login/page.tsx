"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Bot,
  BarChart3,
} from "lucide-react";
import { BrandArt } from "@/components/brand/brand-art";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");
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
      await login(email.trim().toLowerCase(), password);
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
    <main className="grid min-h-screen w-full place-items-center px-4 py-8 sm:px-6">
      {/* Systems Operational fixed top-right pill */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2 text-xs text-[#4a4f58] font-mono crm-glass px-3.5 py-1.5 rounded-full shadow-sm">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>Systems Operational</span>
      </div>

      <div className="grid w-full max-w-[1480px] grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-stretch">
        {/* ========================================================================= */}
        {/* LEFT CARD: Brand Showcase & Art                                          */}
        {/* ========================================================================= */}
        <section className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[2rem] border border-white/85 bg-[rgba(246,248,250,0.62)] p-8 shadow-[0_24px_60px_rgba(20,24,32,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl lg:min-h-[min(78vh,720px)] lg:p-[52px] font-sans">
          {/* decorative illustration, blurred and transparent in z-0 layer */}
          <BrandArt className="brand-art-cards pointer-events-none absolute -right-2.5 -top-8 hidden h-[700px] w-[700px] [mask-image:linear-gradient(100deg,transparent_22%,#000_55%)] [-webkit-mask-image:linear-gradient(100deg,transparent_22%,#000_55%)] lg:block z-0" />
          <img src="/logo.svg" alt="" className="relative z-[2] h-16 w-16 drop-shadow-[0_8px_14px_rgba(20,24,32,0.3)]" />
          <div className="relative z-[2]">
            <h1 className="brand-headline relative z-[2] text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-[#16181c] xl:text-[80px]">
              AI-Native<br />Enterprise CRM
            </h1>
            <p className="brand-tagline relative z-[2] mt-5 text-lg font-medium text-slate-600 xl:text-[22px]">
              AI agents that act. You stay in control.
            </p>
          </div>
          <ul className="relative z-[2] flex flex-wrap gap-2.5">
            {[{ icon: Bot, label: "Multi-agent team" }, { icon: BarChart3, label: "Explainable ML" }, { icon: ShieldCheck, label: "Human approval" }].map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 rounded-full border border-white/90 bg-white/70 px-4 py-2.5 text-sm font-medium text-slate-800">
                <Icon className="h-4 w-4 text-[#16181c]" />{label}
              </li>
            ))}
          </ul>
        </section>

        {/* ========================================================================= */}
        {/* RIGHT CARD: Sign In Form & Demo Role Selectors                            */}
        {/* ========================================================================= */}
        <div className="flex flex-col justify-center rounded-[2rem] bg-white/80 backdrop-blur-xl p-8 lg:p-12 border border-white/85 shadow-[0_24px_60px_rgba(20,24,32,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <div className="mb-6">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--crm-line)]">
              <div>
                <h2 className="text-[30px] font-bold tracking-tight text-[#16181c]">Sign In to Workspace</h2>
                <p className="text-sm text-[#4a4f58] mt-1">Enter credentials or choose a pre-seeded demo role</p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#1c1f24] text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {registered && !error && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Account created successfully! Please authenticate with your credentials.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Corporate Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@crm.internal"
              className="h-[54px] rounded-2xl text-base"
            />
            <Input
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="h-[54px] rounded-2xl text-base"
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2 h-[58px] rounded-full font-bold shadow-lg shadow-black/10 gap-2 text-base"
              isLoading={loading}
            >
              <span>Authenticate & Enter Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Register Link */}
          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-slate-500 before:h-px before:flex-1 before:bg-slate-900/10 after:h-px after:flex-1 after:bg-slate-900/10">
            New here?
          </div>
          <Link
            href="/register"
            className="flex h-14 w-full items-center justify-center rounded-full border-[1.5px] border-slate-900/20 bg-white/55 text-[15px] font-semibold text-[#16181c] transition hover:bg-white/80"
          >
            Create an account
          </Link>

          {/* Quick Demo Fill Buttons */}
          <div className="pt-4 border-t border-[var(--crm-line)] mt-1">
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
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full" />}>
      <LoginForm />
    </Suspense>
  );
}
