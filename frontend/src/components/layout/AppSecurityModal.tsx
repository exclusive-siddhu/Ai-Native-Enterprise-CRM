"use client";

import React, { useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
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
  ShieldAlert,
  Building,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

interface AppSecurityModalProps {
  open: boolean;
  onClose: () => void;
}

export function AppSecurityModal({ open, onClose }: AppSecurityModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"security" | "team">("security");

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Users stats state (for manager/admin)
  const [stats, setStats] = useState<UsersStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const userRole = (user?.role || "sales_rep").toLowerCase();
  const isManagerOrAdmin =
    userRole === "manager" || userRole === "sales_manager" || userRole === "admin";

  useEffect(() => {
    if (open && isManagerOrAdmin) {
      fetchUsersStats();
    }
    if (!open) {
      // Reset form states on close
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess(null);
      setPwError(null);
    }
  }, [open, isManagerOrAdmin]);

  const fetchUsersStats = async () => {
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
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
          Administrator
        </span>
      );
    }
    if (r === "manager" || r === "sales_manager") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
          Sales Manager
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        Sales Representative
      </span>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="App & Security Settings"
      description="Manage your account profile, password, and enterprise security policies"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Account Profile Card */}
        <div className="p-4 rounded-2xl bg-white/70 border border-black/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-700 flex items-center justify-center text-white font-bold text-base shadow-md">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-semibold text-[#16181c]">{user?.full_name || "Account User"}</h4>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">{user?.email}</p>
            </div>
          </div>
          <div className="flex sm:flex-col sm:items-end gap-1">
            <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold tracking-wider">
              Assigned Role
            </span>
            <div>{getRoleBadge(user?.role || "sales_rep")}</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-black/10 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-xs font-medium border-b-2 transition-colors",
              activeTab === "security"
                ? "border-slate-900 text-[#16181c] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Password & Security
          </button>

          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs font-medium border-b-2 transition-colors",
                activeTab === "team"
                  ? "border-slate-900 text-[#16181c] font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <Users className="w-3.5 h-3.5" />
              Active User Accounts
              {stats && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-900 text-white">
                  {stats.total_users}
                </span>
              )}
            </button>
          )}
        </div>

        {/* TAB 1: Password Change */}
        {activeTab === "security" && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4 pt-1">
            <div>
              <h5 className="text-sm font-semibold text-[#16181c] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-slate-700" />
                Change Password
              </h5>
              <p className="text-xs text-slate-500 mt-0.5">
                Ensure your account uses a strong password of at least 8 characters.
              </p>
            </div>

            {pwSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{pwSuccess}</span>
              </div>
            )}

            {pwError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{pwError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
                <div className="relative">
                  <input
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter your current password"
                    className="w-full text-xs px-3 py-2 pr-9 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showNew ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full text-xs px-3 py-2 pr-9 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full text-xs px-3 py-2 pr-9 rounded-xl border border-black/15 bg-white/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={pwLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#16181c] text-white hover:bg-black transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {pwLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save New Password
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: Active User Accounts (Manager & Admin View) */}
        {activeTab === "team" && isManagerOrAdmin && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <h5 className="text-sm font-semibold text-[#16181c] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-700" />
                  Enterprise User Accounts Overview
                </h5>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live directory of authorized team members and credentials in this CRM instance.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchUsersStats}
                disabled={statsLoading}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                title="Refresh user statistics"
              >
                <Loader2 className={cn("w-4 h-4", statsLoading && "animate-spin")} />
              </button>
            </div>

            {statsError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span>{statsError}</span>
              </div>
            )}

            {/* Metric counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-white/70 border border-black/10">
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Total Users</p>
                <p className="text-xl font-bold text-[#16181c] mt-0.5">{stats?.total_users ?? "—"}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Registered accounts</p>
              </div>

              <div className="p-3 rounded-2xl bg-white/70 border border-black/10">
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Active Users</p>
                <p className="text-xl font-bold text-emerald-600 mt-0.5">{stats?.active_users ?? "—"}</p>
                <p className="text-[10px] text-emerald-600/80 mt-0.5">Enabled access</p>
              </div>

              <div className="p-3 rounded-2xl bg-white/70 border border-black/10">
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Managers</p>
                <p className="text-xl font-bold text-blue-600 mt-0.5">
                  {(stats?.by_role?.manager || 0) + (stats?.by_role?.sales_manager || 0)}
                </p>
                <p className="text-[10px] text-blue-600/80 mt-0.5">Team leads</p>
              </div>

              <div className="p-3 rounded-2xl bg-white/70 border border-black/10">
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Sales Reps</p>
                <p className="text-xl font-bold text-slate-700 mt-0.5">{stats?.by_role?.sales_rep || 0}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Field agents</p>
              </div>
            </div>

            {/* User roster */}
            <div className="border border-black/10 rounded-2xl overflow-hidden bg-white/60">
              <div className="px-3 py-2 bg-slate-50/80 border-b border-black/5 text-[11px] font-semibold text-slate-600 uppercase tracking-wider font-mono flex justify-between">
                <span>Account Member</span>
                <span>Role & Status</span>
              </div>
              <div className="divide-y divide-black/5 max-h-52 overflow-y-auto">
                {stats?.users.map((u) => (
                  <div key={u.id} className="p-3 flex items-center justify-between hover:bg-white/80 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center">
                        {u.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#16181c]">{u.full_name}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getRoleBadge(u.role)}
                      {u.is_active ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-500" title="Active Account" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-slate-300" title="Inactive Account" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
