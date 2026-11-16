"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Approval, ApprovalStatus } from "@/types/crm";
import { useAuth } from "@/lib/auth";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Code,
  ShieldAlert,
  Bot,
} from "lucide-react";

export default function ApprovalsPage() {
  const { user } = useAuth();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");

  // Inspection & Action Modals
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [payloadOpen, setPayloadOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const data = await api.get<Approval[]>("/api/v1/approvals");
      setApprovals(data);
    } catch (err) {
      console.error("Failed to load approvals", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const canApprove = user && (user.role === "admin" || user.role === "sales_manager");

  const handleApprove = async (approvalId: string) => {
    if (!canApprove) {
      alert("Permission Denied: Only Sales Managers and Admins can approve actions.");
      return;
    }

    try {
      setActionLoading(true);
      await api.post(`/api/v1/approvals/${approvalId}/approve`);
      fetchApprovals();
    } catch (err: any) {
      alert("Approval execution failed: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval || !canApprove) return;

    try {
      setActionLoading(true);
      await api.post(`/api/v1/approvals/${selectedApproval.id}/reject`, {
        reason: rejectReason.trim() || "Rejected by supervisor.",
      });
      setRejectOpen(false);
      setRejectReason("");
      setSelectedApproval(null);
      fetchApprovals();
    } catch (err: any) {
      alert("Rejection failed: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredApprovals = approvals.filter((appr) => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return appr.status === "pending";
    if (activeTab === "approved") return appr.status === "approved" || appr.status === "executed";
    if (activeTab === "rejected") return appr.status === "rejected";
    return true;
  });

  const getStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Pending Review</Badge>;
      case "approved":
      case "executed":
        return <Badge variant="success">Approved & Executed</Badge>;
      case "rejected":
        return <Badge variant="danger">Rejected</Badge>;
      case "failed":
      default:
        return <Badge variant="secondary">Failed</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-amber-600" />
            Human-in-the-Loop Approval Center
          </h1>
          <p className="text-sm text-slate-500">
            Authoritative gate for proposed agent mutations: follow-ups, stage progressions, and emails
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchApprovals} title="Refresh approvals">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Role notice banner if sales rep */}
      {!canApprove && (
        <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-center gap-3 text-xs text-amber-800">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            You are signed in as <strong>{user?.role.replace("_", " ")}</strong>. Reps can view pending requests; only Managers or Admins have execution authority.
          </span>
        </div>
      )}

      {/* Tab filters */}
      <div className="flex items-center gap-2">
        <Button
          variant={activeTab === "pending" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setActiveTab("pending")}
        >
          Pending ({approvals.filter((a) => a.status === "pending").length})
        </Button>
        <Button
          variant={activeTab === "approved" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setActiveTab("approved")}
        >
          Executed ({approvals.filter((a) => a.status === "approved" || a.status === "executed").length})
        </Button>
        <Button
          variant={activeTab === "rejected" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setActiveTab("rejected")}
        >
          Rejected ({approvals.filter((a) => a.status === "rejected").length})
        </Button>
        <Button
          variant={activeTab === "all" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setActiveTab("all")}
        >
          All ({approvals.length})
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-16 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
            </div>
          ) : filteredApprovals.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs italic">
              No approval requests match the current tab filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Proposed Action</TableHead>
                  <TableHead>Agent / Creator</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Payload Preview</TableHead>
                  <TableHead className="text-right">Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApprovals.map((appr) => (
                  <TableRow key={appr.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-slate-900 capitalize">
                        {appr.action_type.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <Bot className="w-3.5 h-3.5 text-blue-600" />
                        <span>{appr.requested_by_agent || "crm_coordinator"}</span>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(appr.status)}</TableCell>
                    <TableCell className="text-xs text-slate-400">
                      {formatDateTime(appr.created_at)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedApproval(appr);
                          setPayloadOpen(true);
                        }}
                        className="text-xs text-slate-600 gap-1"
                      >
                        <Code className="w-3.5 h-3.5" /> Inspect Payload
                      </Button>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {appr.status === "pending" ? (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!canApprove || actionLoading}
                            onClick={() => handleApprove(appr.id)}
                            className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!canApprove || actionLoading}
                            onClick={() => {
                              setSelectedApproval(appr);
                              setRejectOpen(true);
                            }}
                            className="text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400 italic font-mono">
                          {appr.status === "rejected"
                            ? `Reason: ${appr.rejection_reason || "Declined"}`
                            : `Executed at ${formatDateTime(appr.executed_at)}`}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Payload JSON Inspector Modal */}
      <Dialog
        open={payloadOpen}
        onOpenChange={setPayloadOpen}
        title={`Action Payload: ${selectedApproval?.action_type}`}
        description="Review proposed parameter mutations before authorizing execution"
        maxWidth="lg"
      >
        <div className="space-y-3 font-mono text-xs">
          <div className="p-3 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto max-h-72">
            <pre>{JSON.stringify(selectedApproval?.payload, null, 2)}</pre>
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setPayloadOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Reject Modal */}
      <Dialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Reject Proposed Action"
        description="Provide feedback to the agent explaining why this proposal was rejected"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700">Rejection Reason</label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full text-xs p-2 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-red-500"
              placeholder="e.g. Client requested no further outreach until Q2..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={actionLoading}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
