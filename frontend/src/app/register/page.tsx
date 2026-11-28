"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  UserPlus,
  ArrowRight,
  ArrowLeft,
  Bot,
  BarChart3,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { BrandArt } from "@/components/brand/brand-art";
import { useAuth } from "@/lib/auth";

const ROLE_OPTIONS = [
  { value: "sales_rep", label: "Sales Representative" },
  { value: "sales_manager", label: "Sales Manager (invite code required)" },
  { value: "admin", label: "Admin (invite code required)" },
];

const INVITE_ONLY_ROLES = ["admin", "sales_manager"];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "sales_rep",
    inviteCode: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setField = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (INVITE_ONLY_ROLES.includes(form.role) && !form.inviteCode.trim()) {
      setError("Invite code is required for Admin and Sales Manager roles");
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
        inviteCode: form.inviteCode.trim(),
      });
      router.push("/login?registered=1");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please check your details.");
    } finally {
      setLoading(false);
    }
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
        {/* RIGHT CARD: Live Registration Form                                       */}
        {/* ========================================================================= */}
        <div className="flex flex-col justify-center rounded-[2rem] bg-white/80 backdrop-blur-xl p-8 lg:p-12 border border-white/85 shadow-[0_24px_60px_rgba(20,24,32,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <div className="mb-6">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--crm-line)]">
              <div>
                <h2 className="text-[30px] font-bold tracking-tight text-[#16181c]">Create Account</h2>
                <p className="text-sm text-[#4a4f58] mt-1">Join the AI-Native Enterprise CRM workspace</p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#1c1f24] text-white">
                <UserPlus className="w-5 h-5" />
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Input
              label="Full Name"
              type="text"
              required
              value={form.fullName}
              onChange={setField("fullName")}
              placeholder="Sarah Administrator"
              className="h-[54px] rounded-2xl text-base"
            />

            <Input
              label="Corporate Email"
              type="email"
              required
              value={form.email}
              onChange={setField("email")}
              placeholder="name@crm.internal"
              className="h-[54px] rounded-2xl text-base"
            />

            <div className="w-full space-y-1">
              <label className="block text-xs font-medium text-slate-700">Role</label>
              <select
                value={form.role}
                onChange={setField("role")}
                className="flex h-[54px] w-full crm-input px-3.5 rounded-2xl text-base shadow-xs transition-colors focus:outline-none"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {INVITE_ONLY_ROLES.includes(form.role) && (
              <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                <Input
                  label="Invite Code (Required for Admin & Manager)"
                  type="text"
                  required
                  value={form.inviteCode}
                  onChange={setField("inviteCode")}
                  placeholder="Enter authorized invite code"
                  className="h-[54px] rounded-2xl text-base border-amber-400 focus:border-amber-500"
                />
              </div>
            )}

            <Input
              label="Password (min 8 characters)"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={setField("password")}
              placeholder="••••••••••••"
              className="h-[54px] rounded-2xl text-base"
            />

            <Input
              label="Confirm Password"
              type="password"
              required
              value={form.confirmPassword}
              onChange={setField("confirmPassword")}
              placeholder="••••••••••••"
              className="h-[54px] rounded-2xl text-base"
            />

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="w-full mt-2 h-[58px] rounded-full font-bold shadow-lg shadow-black/10 gap-2 text-base"
              isLoading={loading}
            >
              <span>{loading ? "Creating account..." : "Create Account"}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Return to Login */}
          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-slate-500 before:h-px before:flex-1 before:bg-slate-900/10 after:h-px after:flex-1 after:bg-slate-900/10">
            Already registered?
          </div>
          <Link
            href="/login"
            className="flex h-14 w-full items-center justify-center rounded-full border-[1.5px] border-slate-900/20 bg-white/55 text-[15px] font-semibold text-[#16181c] transition hover:bg-white/80 gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Already have an account? Sign in</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
