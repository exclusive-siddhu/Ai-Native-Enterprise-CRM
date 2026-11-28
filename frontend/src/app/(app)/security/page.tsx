"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Shield,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UserCheck,
  ShieldCheck,
  Mail,
  User as UserIcon,
  Clock,
  Sparkles,
  RefreshCw,
  LayoutDashboard,
  ShieldAlert,
  Server,
  Key,
} from "lucide-react";
import { cn, formatDateTime } from "@/lib/utils";

interface UserAccountItem {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at?: string | null;
}

interface UsersStats {
  total_users: number;
  active_users: number;
  by_role: Record<string, number>;
  users: UserAccountItem[];
}

export default function SecurityPage() {
  const { user } = useAuth();

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Manager/Admin team stats
  const [stats, setStats] = useState<UsersStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const userRole = (user?.role || "sales_rep").toLowerCase();
  const isManagerOrAdmin =
    userRole === "manager" || userRole === "sales_manager" || userRole === "admin";

  const fetchStats = async () => {
    if (!isManagerOrAdmin) return;
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await api.get<UsersStats>("/api/v1/auth/users-stats");
      setStats(res);
    } catch (err: any) {
      setStatsError(err.message || "Failed to load team account statistics");
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (isManagerOrAdmin) {
      fetchStats();
    }
  }, [isManagerOrAdmin]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPwError("New password cannot be identical to the current password.");
      return;
    }

    setPwLoading(true);
    try {
      const res = await api.post<{ message: string }>("/api/v1/auth/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPwSuccess(res.message || "Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPwError(err.message || "Failed to update password. Please check your current password.");
    } finally {
      setPwLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    const r = role.toLowerCase();
    if (r === "admin") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
          Administrator
        </span>
      );
    }
    if (r === "manager" || r === "sales_manager") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
          Sales Manager
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        Sales Representative
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="crm-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              Security & Access Governance
            </span>
            <span className="crm-badge">Enterprise RBAC</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c] mt-1">
            App & Security Operations
          </h1>
          <p className="text-xs text-[#4a4f58]">
            Manage your credentials, multi-role security controls, and active enterprise account directory
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={fetchStats}
              disabled={statsLoading}
              className="crm-btn-secondary cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5 text-blue-600", statsLoading && "animate-spin")} />
              <span>Refresh Users</span>
            </button>
          )}

          <Link href="/dashboard">
            <Button variant="primary" size="sm" className="gap-2 shadow-sm">
              <LayoutDashboard className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>

      {/* Account Profile Header Card */}
      <Card className="crm-glass-strong p-6 rounded-3xl border border-white/60 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-slate-900 via-slate-800 to-blue-900 flex items-center justify-center text-white font-bold text-2xl shadow-lg border border-white/20">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-[#16181c]">{user?.full_name || "Account User"}</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Session
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                <span className="flex items-center gap-1 font-mono">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {user?.email}
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1 font-mono">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  HttpOnly Authenticated
                </span>
              </div>
            </div>
          </div>

          <div className="flex md:flex-col md:items-end gap-1.5 border-t md:border-t-0 pt-3 md:pt-0 border-black/10">
            <span className="text-[11px] uppercase font-mono text-slate-400 font-semibold tracking-wider">
              Assigned Access Role
            </span>
            <div>{getRoleBadge(user?.role || "sales_rep")}</div>
          </div>
        </div>
      </Card>

      {/* Two Column Grid: Password Change & Security Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card: Password Change (7 cols) */}
        <Card className="lg:col-span-7 crm-glass p-6 rounded-3xl shadow-sm">
          <CardHeader className="p-0 pb-4 border-b border-black/10">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-[#16181c] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-700" />
                  Update Account Password
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Change your password to maintain enterprise security hygiene (minimum 8 characters).
                </p>
              </div>
              <span className="crm-badge">Bcrypt Hash</span>
            </div>
          </CardHeader>

          <CardContent className="p-0 pt-5">
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {pwSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{pwSuccess}</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      Your credentials have been securely re-hashed and saved.
                    </p>
                  </div>
                </div>
              )}

              {pwError && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Update Failed</p>
                    <p className="text-[11px] text-red-700 mt-0.5">{pwError}</p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full text-xs px-3.5 py-2.5 pr-10 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full text-xs px-3.5 py-2.5 pr-10 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full text-xs px-3.5 py-2.5 pr-10 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  type="submit"
                  disabled={pwLoading}
                  variant="primary"
                  className="gap-2 px-5 py-2.5 shadow-sm"
                >
                  {pwLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save New Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right Card: Security Specifications (5 cols) */}
        <Card className="lg:col-span-5 crm-glass p-6 rounded-3xl shadow-sm">
          <CardHeader className="p-0 pb-4 border-b border-black/10">
            <CardTitle className="text-base font-semibold text-[#16181c] flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              Security Architecture
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Live enterprise defenses and cryptographic standards.
            </p>
          </CardHeader>

          <CardContent className="p-0 pt-4 space-y-3.5 text-xs">
            <div className="p-3 rounded-2xl bg-white/60 border border-black/5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#16181c]">Password Cryptography</p>
                <p className="text-[11px] text-slate-500">Bcrypt adaptive hashing with automatic salt</p>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                ACTIVE
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 border border-black/5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#16181c]">Session Protection</p>
                <p className="text-[11px] text-slate-500">HttpOnly cookie preventing XSS extraction</p>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                ENABLED
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 border border-black/5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#16181c]">Tool & Mutation Governance</p>
                <p className="text-[11px] text-slate-500">Human-in-the-Loop required for CRM mutations</p>
              </div>
              <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                ENFORCED
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 border border-black/5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#16181c]">Access Control Policy</p>
                <p className="text-[11px] text-slate-500">Strict Role-Based Access Control (RBAC)</p>
              </div>
              <span className="text-[11px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                ROLE GATE
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Manager & Admin View: Active User Accounts & Team Directory */}
      {isManagerOrAdmin ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="crm-pill">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Manager & Admin Intelligence
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#16181c] mt-1">
                Active User Accounts Directory ({stats?.total_users ?? 0} Accounts)
              </h3>
              <p className="text-xs text-slate-500">
                Complete overview of authorized CRM accounts, team assignments, and credentials.
              </p>
            </div>
          </div>

          {statsError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span>{statsError}</span>
            </div>
          )}

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="crm-glass p-4 rounded-3xl shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
                Total Users
              </p>
              <p className="text-2xl font-bold text-[#16181c] mt-1">{stats?.total_users ?? "—"}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Registered CRM accounts</p>
            </Card>

            <Card className="crm-glass p-4 rounded-3xl shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
                Active Users
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats?.active_users ?? "—"}</p>
              <p className="text-[10px] text-emerald-600/80 mt-0.5">Authorized & enabled</p>
            </Card>

            <Card className="crm-glass p-4 rounded-3xl shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
                Managers
              </p>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                {(stats?.by_role?.manager || 0) + (stats?.by_role?.sales_manager || 0)}
              </p>
              <p className="text-[10px] text-blue-600/80 mt-0.5">Management & approvals</p>
            </Card>

            <Card className="crm-glass p-4 rounded-3xl shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
                Sales Reps
              </p>
              <p className="text-2xl font-bold text-slate-700 mt-1">
                {stats?.by_role?.sales_rep || 0}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Field operations agents</p>
            </Card>
          </div>

          {/* Interactive User Table */}
          <Card className="crm-glass rounded-3xl overflow-hidden shadow-sm border border-black/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-white/60 border-b border-black/10 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-5">Account Member</th>
                    <th className="py-3 px-5">Email Address</th>
                    <th className="py-3 px-5">Role Permission</th>
                    <th className="py-3 px-5">Account Status</th>
                    <th className="py-3 px-5">Account ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {stats?.users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                            {u.full_name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-[#16181c]">{u.full_name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-600">{u.email}</td>
                      <td className="py-3.5 px-5">{getRoleBadge(u.role)}</td>
                      <td className="py-3.5 px-5">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11px] text-slate-400">
                        {u.id.substring(0, 8)}...
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        /* Regular Sales Rep Notice */
        <Card className="crm-glass p-6 rounded-3xl shadow-sm text-center">
          <div className="max-w-md mx-auto space-y-2">
            <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="text-sm font-semibold text-[#16181c]">Team Directory Access</h4>
            <p className="text-xs text-slate-500">
              Account telemetry and team-wide credential provisioning are visible to Sales Managers and Administrators.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
