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
  const [ownershipFilter, setOwnershipFilter] = useState<"all" | "needs_my_decision" | "requested_by_me">("all");

  // Inspection & Action Modals
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [payloadOpen, setPayloadOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "error" | "success"; text: string } | null>(null);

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

  const canApprove = user && (user.role === "admin" || user.role === "manager" || user.role === "sales_manager");

  const handleApprove = async (approvalId: string) => {
    if (!canApprove) {
      setToast({ type: "error", text: "Permission Denied: Only Sales Managers and Admins can approve actions." });
      return;
    }

    try {
      setActionLoading(true);
      setToast(null);
      await api.post(`/api/v1/approvals/${approvalId}/approve`);
      window.dispatchEvent(new Event("approvals-updated"));
      setToast({ type: "success", text: "Request approved and executed." });
      fetchApprovals();
    } catch (err: any) {
      setToast({ type: "error", text: err?.message || "Approval execution failed." });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval || !canApprove) return;

    try {
      setActionLoading(true);
      setToast(null);
      const note = rejectReason.trim();
      await api.post(`/api/v1/approvals/${selectedApproval.id}/reject`, {
        reason: note || undefined,
        decision_note: note || undefined,
      });
      window.dispatchEvent(new Event("approvals-updated"));
      setRejectOpen(false);
      setRejectReason("");
      setSelectedApproval(null);
      setToast({ type: "success", text: "Request rejected." });
      fetchApprovals();
    } catch (err: any) {
      setToast({ type: "error", text: err?.message || "Rejection failed." });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredApprovals = approvals.filter((appr) => {
    const tabMatch =
      activeTab === "all"
        ? true
        : activeTab === "pending"
        ? appr.status === "pending"
        : activeTab === "approved"
        ? appr.status === "approved" || appr.status === "executed"
        : activeTab === "rejected"
        ? appr.status === "rejected"
        : true;
    if (!tabMatch) return false;
    if (ownershipFilter === "requested_by_me") {
      return Boolean(user?.id && appr.requested_by_user_id === user.id);
    }
    if (ownershipFilter === "needs_my_decision") {
      return appr.status === "pending" && (!user?.id || appr.requested_by_user_id !== user.id);
    }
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
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-amber-600" />
            Human-in-the-Loop Approval Center
          </h1>
          <p className="text-sm text-[#4a4f58]">
            Authoritative gate for proposed agent mutations: follow-ups, stage progressions, and emails
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchApprovals} title="Refresh approvals">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Toast feedback banner */}
      {toast && (
        <div
          className={`p-3 rounded-2xl crm-tile border text-xs flex items-center justify-between gap-3 ${
            toast.type === "error"
              ? "border-red-300 text-red-900 bg-red-50/70"
              : "border-emerald-300 text-emerald-900 bg-emerald-50/70"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[11px] underline hover:no-underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Role notice banner if sales rep */}
      {!canApprove && (
        <div className="p-3 rounded-2xl crm-tile border border-amber-300 flex items-center gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            You are signed in as <strong>{user?.role.replace("_", " ")}</strong>. Reps can view pending requests; only Managers or Admins have execution authority.
          </span>
        </div>
      )}

      {/* Tab & Ownership filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex items-center gap-2">
          <Button
            variant={ownershipFilter === "all" ? "primary" : "outline"}
            size="sm"
            onClick={() => setOwnershipFilter("all")}
          >
            All requests
          </Button>
          <Button
            variant={ownershipFilter === "needs_my_decision" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setOwnershipFilter("needs_my_decision");
              setActiveTab("pending");
            }}
          >
            Needs my decision ({approvals.filter((a) => a.status === "pending" && (!user?.id || a.requested_by_user_id !== user.id)).length})
          </Button>
          <Button
            variant={ownershipFilter === "requested_by_me" ? "primary" : "outline"}
            size="sm"
            onClick={() => setOwnershipFilter("requested_by_me")}
          >
            Requested by me ({approvals.filter((a) => Boolean(user?.id && a.requested_by_user_id === user.id)).length})
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-16 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#1c1f24] border-t-transparent" />
            </div>
          ) : filteredApprovals.length === 0 ? (
            <div className="p-12 text-center text-[#717885] text-xs italic">
              No approval requests match the current tab filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Proposed Action</TableHead>
                  <TableHead>Requested by</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead className="text-right">Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApprovals.map((appr) => {
                  const isOwnRequest = Boolean(appr.requested_by_user_id && user?.id && appr.requested_by_user_id === user.id);
                  const approveDisabled = !canApprove || actionLoading || isOwnRequest;
                  const rejectDisabled = !canApprove || actionLoading;
                  const decidedTime = appr.decided_at || appr.reviewed_at || appr.executed_at;
                  const decidedNote = appr.decision_note || appr.review_notes || appr.rejection_reason;
                  const sourceLabel =
                    appr.requested_via === "Manual" || appr.requested_by_agent === "user"
                      ? "manual"
                      : `via ${appr.requested_by_agent || "crm_coordinator"}`;

                  return (
                    <TableRow key={appr.id}>
                      <TableCell>
                        <span className="font-mono text-xs font-semibold text-[#16181c] capitalize">
                          {appr.action_type.replace(/_/g, " ")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs text-[#16181c] space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium">
                              {appr.requested_by_name || "Unknown (before tracking)"}
                            </span>
                            {appr.requested_by_role && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                {appr.requested_by_role}
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-[#717885]">{sourceLabel}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(appr.status)}</TableCell>
                      <TableCell className="text-xs text-[#717885]">
                        {formatDateTime(appr.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1 max-w-xs">
                          <p className="text-xs text-[#16181c]">
                            {appr.summary || `${appr.action_type.replace(/_/g, " ")} (see payload)`}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedApproval(appr);
                              setPayloadOpen(true);
                            }}
                            className="text-[11px] text-[#4a4f58] gap-1 px-1.5 h-6"
                          >
                            <Code className="w-3 h-3" /> Inspect Payload
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right space-y-1">
                        {appr.status === "pending" ? (
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center gap-2 flex-wrap justify-end">
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={approveDisabled}
                                title={isOwnRequest ? "You can't approve your own request" : undefined}
                                onClick={() => handleApprove(appr.id)}
                                className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={rejectDisabled}
                                onClick={() => {
                                  setSelectedApproval(appr);
                                  setRejectOpen(true);
                                }}
                                className="text-xs gap-1 text-[#b4412e] border-[#b4412e]/30 hover:bg-[#b4412e]/10 disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" /> {isOwnRequest ? "Withdraw" : "Reject"}
                              </Button>
                            </div>
                            {isOwnRequest ? (
                              <Badge variant="warning" className="text-[10px]">
                                Your request, needs another approver
                              </Badge>
                            ) : (
                              <span className="text-[11px] text-[#717885]">Awaiting review</span>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-[#16181c] space-y-0.5 text-right">
                            <div>
                              {appr.status === "rejected" ? "Rejected by " : "Approved by "}
                              {appr.decided_by_name || "Unknown"}
                              {appr.decided_by_role ? ` (${appr.decided_by_role})` : ""}
                              {decidedTime ? ` on ${formatDateTime(decidedTime)}` : ""}
                            </div>
                            {decidedNote && (
                              <div className="text-[11px] text-[#717885]">Note: {decidedNote}</div>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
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
          <div className="p-3 crm-tile rounded-2xl overflow-x-auto max-h-72 text-[#16181c]">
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
            <label className="block text-xs font-medium text-[#16181c]">Rejection Reason (optional)</label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full text-xs p-2 rounded-xl crm-input"
              placeholder="Optional reason, e.g. Client requested no further outreach until Q2..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--crm-line)]">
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