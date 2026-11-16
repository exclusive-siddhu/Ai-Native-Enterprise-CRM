"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldCheck, UserCheck, Sparkles } from "lucide-react";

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
    setPassword("password123");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 font-bold text-white shadow-lg shadow-blue-500/25">
            AI
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AI-Native Enterprise CRM</h1>
          <p className="text-xs text-slate-400">
            Powered by Google ADK, Gemini, scikit-learn SHAP, and pgvector RAG
          </p>
        </div>

        <Card className="border-slate-800 bg-slate-900/90 text-white shadow-2xl backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-lg text-white">Sign In to Workspace</CardTitle>
            <CardDescription className="text-slate-400">
              Enter your corporate credentials or choose a pre-seeded demo role
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 rounded-lg bg-red-950/50 border border-red-800 p-3 text-xs text-red-200">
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
                className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500 focus:border-blue-500"
              />
              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500 focus:border-blue-500"
              />

              <Button type="submit" variant="primary" className="w-full mt-2" isLoading={loading}>
                Sign In
              </Button>
            </form>

            {/* Quick Demo Fill Buttons */}
            <div className="mt-6 pt-5 border-t border-slate-800">
              <p className="text-[11px] font-medium text-slate-400 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Quick-Fill Demo Credentials:
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoAccount("admin@crm.internal")}
                  className="rounded border border-slate-800 bg-slate-950 p-2 text-left hover:border-blue-500 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-white">Admin</p>
                  <p className="text-[9px] text-slate-500">Full System</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("manager@crm.internal")}
                  className="rounded border border-slate-800 bg-slate-950 p-2 text-left hover:border-blue-500 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-white">Manager</p>
                  <p className="text-[9px] text-slate-500">Approvals Gate</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount("rep@crm.internal")}
                  className="rounded border border-slate-800 bg-slate-950 p-2 text-left hover:border-blue-500 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-white">Sales Rep</p>
                  <p className="text-[9px] text-slate-500">Scoped Pipeline</p>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
