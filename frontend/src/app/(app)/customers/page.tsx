"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Customer, CustomerTier } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Building2,
  Search,
  Plus,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  BarChart,
} from "lucide-react";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("all");

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    company_name: "",
    domain: "",
    industry: "",
    tier: "standard" as CustomerTier,
    mrr: 1000,
  });

  // Churn Detail Modal
  const [churnOpen, setChurnOpen] = useState(false);
  const [selectedCust, setSelectedCust] = useState<Customer | null>(null);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await api.get<Customer[]>("/api/v1/customers");
      setCustomers(data);
    } catch (err) {
      console.error("Failed to fetch customers", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await api.post("/api/v1/customers", formData);
      setCreateOpen(false);
      setFormData({
        name: "",
        company_name: "",
        domain: "",
        industry: "",
        tier: "standard",
        mrr: 1000,
      });
      fetchCustomers();
    } catch (err) {
      alert("Error adding customer: " + err);
    } finally {
      setCreating(false);
    }
  };

  const handleRecomputeChurn = async (id: string) => {
    try {
      await api.post(`/api/v1/customers/${id}/churn`);
      fetchCustomers();
    } catch (err) {
      alert("Error recomputing churn: " + err);
    }
  };

  const filtered = customers.filter((cust) => {
    const matchesSearch = `${cust.name} ${cust.company_name} ${cust.domain || ""}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesTier = tierFilter === "all" || cust.tier === tierFilter;
    return matchesSearch && matchesTier;
  });

  const getTierBadge = (tier: CustomerTier) => {
    const map: Record<CustomerTier, { label: string; variant: "default" | "success" | "secondary" | "warning" }> = {
      standard: { label: "Standard", variant: "secondary" },
      premium: { label: "Premium", variant: "default" },
      enterprise: { label: "Enterprise", variant: "success" },
    };
    const t = map[tier] || { label: tier, variant: "secondary" };
    return <Badge variant={t.variant}>{t.label}</Badge>;
  };

  const getChurnRiskBadge = (prob?: number | null) => {
    if (prob === null || prob === undefined) return <span className="text-slate-400">N/A</span>;
    const pct = (prob * 100).toFixed(0);
    if (prob >= 0.5) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-xs text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
          <AlertTriangle className="w-3 h-3" /> {pct}% (High Risk)
        </span>
      );
    }
    if (prob >= 0.25) {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
          ⚡ {pct}% (Medium)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
        ✓ {pct}% (Healthy)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Customer Accounts
          </h1>
          <p className="text-sm text-slate-500">
            Account portfolios, Monthly Recurring Revenue (MRR), and ML churn risk radar
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Customer
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 pb-2">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search customers or domain..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <Select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="w-40"
              >
                <option value="all">All Tiers</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
                <option value="enterprise">Enterprise</option>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchCustomers} title="Refresh">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No customers found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>MRR</TableHead>
                  <TableHead>Churn Risk</TableHead>
                  <TableHead>Provenance</TableHead>
                  <TableHead>Since</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((cust) => (
                  <TableRow key={cust.id}>
                    <TableCell>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{cust.name}</div>
                      <div className="text-xs text-slate-500">
                        {cust.company_name} {cust.domain && `(${cust.domain})`}
                      </div>
                    </TableCell>
                    <TableCell>{getTierBadge(cust.tier)}</TableCell>
                    <TableCell className="font-mono font-medium text-slate-800">
                      {formatCurrency(cust.mrr)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getChurnRiskBadge(cust.churn_risk)}
                        {cust.churn_reasons && (
                          <button
                            onClick={() => {
                              setSelectedCust(cust);
                              setChurnOpen(true);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-slate-100"
                            title="Inspect Churn Risk & SHAP Factors"
                          >
                            <BarChart className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <SourceBadge source={cust.churn_source || "ml_model"} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {formatDate(cust.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRecomputeChurn(cust.id)}
                        title="Recompute ML Churn Probability"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Customer Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Add Enterprise Account">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Primary Contact Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <Input
            label="Company Name"
            required
            value={formData.company_name}
            onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Domain (e.g. acme.com)"
              value={formData.domain}
              onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
            />
            <Input
              label="Industry"
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Tier"
              value={formData.tier}
              onChange={(e) => setFormData({ ...formData, tier: e.target.value as CustomerTier })}
            >
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="enterprise">Enterprise</option>
            </Select>
            <Input
              label="Monthly Recurring Revenue (USD)"
              type="number"
              required
              value={formData.mrr}
              onChange={(e) => setFormData({ ...formData, mrr: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Save Customer
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Churn Risk Modal */}
      <Dialog
        open={churnOpen}
        onOpenChange={setChurnOpen}
        title={`Account Health: ${selectedCust?.company_name}`}
        description="Explainable ML Churn Propensity & Key Drivers"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border">
            <div>
              <p className="text-xs text-slate-500">Churn Probability</p>
              <p className="text-2xl font-bold text-slate-900">
                {selectedCust?.churn_risk ? (selectedCust.churn_risk * 100).toFixed(1) : 0}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Model Engine</p>
              <SourceBadge source={selectedCust?.churn_source || "ml_model"} />
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Contributing Factors & SHAP Drivers
            </h4>
            <div className="rounded-lg border divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {selectedCust?.churn_reasons &&
                Object.entries(selectedCust.churn_reasons).map(([k, v]: [string, any]) => (
                  <div key={k} className="p-2.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 capitalize">
                      {k.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {typeof v === "object" ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setChurnOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
