"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Followup } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import {
  CalendarCheck,
  Plus,
  CheckCircle2,
  Clock,
  RefreshCw,
  Calendar,
} from "lucide-react";

export default function FollowupsPage() {
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("pending");

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    due_date: new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0],
  });

  const fetchFollowups = async () => {
    try {
      setLoading(true);
      const data = await api.get<Followup[]>("/api/v1/followups");
      setFollowups(data);
    } catch (err) {
      console.error("Failed to fetch followups", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowups();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await api.post("/api/v1/followups", formData);
      setCreateOpen(false);
      setFormData({
        title: "",
        description: "",
        due_date: new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0],
      });
      fetchFollowups();
    } catch (err) {
      alert("Error creating follow-up: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleComplete = async (fup: Followup) => {
    const newStatus = fup.status === "completed" ? "pending" : "completed";
    try {
      await api.patch(`/api/v1/followups/${fup.id}`, { status: newStatus });
      fetchFollowups();
    } catch (err) {
      alert("Failed to update status: " + err);
    }
  };

  const filtered = followups.filter((f) => {
    if (statusFilter === "all") return true;
    return f.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Action Tasks & Follow-ups
          </h1>
          <p className="text-sm text-slate-500">
            Commitments, cadence follow-ups, and executed agent proposals
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchFollowups} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Follow-up
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <Button
          variant={statusFilter === "pending" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setStatusFilter("pending")}
        >
          Pending ({followups.filter((f) => f.status === "pending").length})
        </Button>
        <Button
          variant={statusFilter === "completed" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setStatusFilter("completed")}
        >
          Completed ({followups.filter((f) => f.status === "completed").length})
        </Button>
        <Button
          variant={statusFilter === "all" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setStatusFilter("all")}
        >
          All Tasks ({followups.length})
        </Button>
      </div>

      {loading ? (
        <div className="p-16 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center text-slate-500">
          No follow-ups matching this filter.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((fup) => {
            const isCompleted = fup.status === "completed";
            return (
              <Card
                key={fup.id}
                className={`p-4 transition-all ${
                  isCompleted ? "opacity-60 bg-slate-50/50" : "hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleToggleComplete(fup)}
                      className={`mt-0.5 rounded-full p-1 transition-colors ${
                        isCompleted
                          ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                          : "text-slate-300 hover:text-emerald-600 hover:bg-slate-100"
                      }`}
                      title={isCompleted ? "Mark pending" : "Mark completed"}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div>
                      <h4
                        className={`text-sm font-semibold ${
                          isCompleted ? "line-through text-slate-500" : "text-slate-900"
                        }`}
                      >
                        {fup.title}
                      </h4>
                      {fup.description && (
                        <p className="text-xs text-slate-600 mt-1">{fup.description}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Due: {formatDate(fup.due_date)}
                        </span>
                        {fup.completed_at && (
                          <span className="text-emerald-600 font-medium">
                            Completed on {formatDate(fup.completed_at)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Badge variant={isCompleted ? "success" : "warning"}>
                    {isCompleted ? "Completed" : "Pending"}
                  </Badge>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Schedule Follow-up Task">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Task Title"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Follow up with VP of Engineering on technical validation"
          />
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700">Description / Context</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-xs p-2 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Context notes..."
            />
          </div>
          <Input
            label="Due Date"
            type="date"
            required
            value={formData.due_date}
            onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Create Follow-up
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
