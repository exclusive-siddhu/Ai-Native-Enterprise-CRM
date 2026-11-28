"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import {
  Customer,
  Followup,
  Interaction,
  Lead,
  Opportunity,
} from "@/types/crm";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckSquare,
  Kanban,
  MessageSquare,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q || !text) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-blue-100/80 px-0.5 text-[#16181c] font-semibold">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function SearchContent() {
  const searchParams = useSearchParams();
  const query = (searchParams.get("q") || "").trim();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [followups, setFollowups] = useState<Followup[]>([]);

  const fetchAll = useCallback(async (signal: AbortSignal) => {
    if (!query) return;
    setLoading(true);
    setError(null);
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const getJson = async <T,>(path: string): Promise<T> => {
        const res = await fetch(path, { credentials: "include", headers, signal });
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json() as Promise<T>;
      };

      const [l, c, o, i, f] = await Promise.all([
        getJson<Lead[]>("/api/v1/leads?limit=200"),
        getJson<Customer[]>("/api/v1/customers?limit=200"),
        getJson<Opportunity[]>("/api/v1/opportunities?limit=200"),
        getJson<Interaction[]>("/api/v1/interactions?limit=100"),
        getJson<Followup[]>("/api/v1/followups"),
      ]);
      if (signal.aborted) return;
      setLeads(l);
      setCustomers(c);
      setOpportunities(o);
      setInteractions(i);
      setFollowups(f);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to load search results.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAll(controller.signal);
    return () => controller.abort();
  }, [fetchAll, reloadTick]);

  const qLower = query.toLowerCase();

  const matchedLeads = useMemo(
    () =>
      !qLower
        ? []
        : leads.filter((l) =>
            `${l.first_name} ${l.last_name} ${l.email} ${l.company} ${l.status}`
              .toLowerCase()
              .includes(qLower)
          ),
    [leads, qLower]
  );

  const matchedCustomers = useMemo(
    () =>
      !qLower
        ? []
        : customers.filter((c) =>
            `${c.name} ${c.company_name || ""} ${c.industry || ""} ${c.tier}`.toLowerCase().includes(qLower)
          ),
    [customers, qLower]
  );

  const matchedOpportunities = useMemo(
    () =>
      !qLower
        ? []
        : opportunities.filter((o) =>
            `${o.title} ${o.stage}`.toLowerCase().includes(qLower)
          ),
    [opportunities, qLower]
  );

  const matchedInteractions = useMemo(
    () =>
      !qLower
        ? []
        : interactions.filter((it) =>
            `${it.type} ${it.raw_notes} ${it.ai_summary || ""}`
              .toLowerCase()
              .includes(qLower)
          ),
    [interactions, qLower]
  );

  const matchedFollowups = useMemo(
    () =>
      !qLower
        ? []
        : followups.filter((fu) =>
            `${fu.title} ${fu.description || ""} ${fu.status}`
              .toLowerCase()
              .includes(qLower)
          ),
    [followups, qLower]
  );

  const totalResults =
    matchedLeads.length +
    matchedCustomers.length +
    matchedOpportunities.length +
    matchedInteractions.length +
    matchedFollowups.length;

  if (!query) {
    return (
      <div className="crm-glass rounded-3xl p-12 text-center space-y-2">
        <Search className="w-8 h-8 text-[#717885] mx-auto" />
        <h2 className="text-base font-bold text-[#16181c]">Search Workspace</h2>
        <p className="text-xs text-[#4a4f58]">
          Use the search bar above (or press Ctrl/Cmd + K) to search leads, customers, deals, interactions, and follow-ups.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c]">
            Search Results
          </h1>
          <p className="text-xs text-[#4a4f58] mt-0.5">
            {loading
              ? `Searching CRM records for "${query}"...`
              : `${totalResults} matching record${totalResults === 1 ? "" : "s"} for "${query}"`}
          </p>
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="crm-glass rounded-3xl p-5 space-y-3 animate-pulse">
              <div className="h-4 w-32 rounded bg-black/10" />
              <div className="h-10 w-full rounded-2xl bg-black/5" />
              <div className="h-10 w-full rounded-2xl bg-black/5" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="crm-glass rounded-3xl p-6 border border-red-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#16181c]">Could not load search results</p>
              <p className="text-xs text-[#4a4f58]">{error}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadTick((t) => t + 1)}
            className="gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && totalResults === 0 && (
        <div className="crm-glass rounded-3xl p-12 text-center space-y-2">
          <Search className="w-8 h-8 text-[#717885] mx-auto" />
          <h2 className="text-base font-bold text-[#16181c]">
            No results for &lsquo;{query}&rsquo;
          </h2>
          <p className="text-xs text-[#4a4f58]">
            Try searching by lead name, company, deal title, interaction notes, or follow-up task.
          </p>
        </div>
      )}

      {!loading && !error && totalResults > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {matchedLeads.length > 0 && (
            <section className="crm-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#16181c] flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  Leads ({matchedLeads.length})
                </h2>
                <Link href="/leads" className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {matchedLeads.slice(0, 5).map((l) => (
                  <Link
                    key={l.id}
                    href="/leads"
                    className="block rounded-2xl crm-tile p-3 hover:border-black/20 transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#16181c]">
                      <HighlightMatch text={`${l.first_name} ${l.last_name}`} query={query} />
                    </p>
                    <p className="text-[11px] text-[#4a4f58] mt-0.5">
                      <HighlightMatch text={`${l.company} · ${l.email}`} query={query} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedCustomers.length > 0 && (
            <section className="crm-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#16181c] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  Customers ({matchedCustomers.length})
                </h2>
                <Link href="/customers" className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {matchedCustomers.slice(0, 5).map((c) => (
                  <Link
                    key={c.id}
                    href="/customers"
                    className="block rounded-2xl crm-tile p-3 hover:border-black/20 transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#16181c]">
                      <HighlightMatch text={c.name} query={query} />
                    </p>
                    <p className="text-[11px] text-[#4a4f58] mt-0.5">
                      <HighlightMatch text={`${c.company_name || c.industry || "Enterprise"} · ${c.tier}`} query={query} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedOpportunities.length > 0 && (
            <section className="crm-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#16181c] flex items-center gap-2">
                  <Kanban className="w-4 h-4 text-indigo-600" />
                  Pipeline Deals ({matchedOpportunities.length})
                </h2>
                <Link href="/pipeline" className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {matchedOpportunities.slice(0, 5).map((o) => (
                  <Link
                    key={o.id}
                    href="/pipeline"
                    className="block rounded-2xl crm-tile p-3 hover:border-black/20 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#16181c]">
                        <HighlightMatch text={o.title} query={query} />
                      </p>
                      <span className="text-xs font-bold text-[#16181c]">
                        {formatCurrency(o.value || 0)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#4a4f58] mt-0.5 capitalize">
                      Stage: <HighlightMatch text={o.stage.replace("_", " ")} query={query} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedInteractions.length > 0 && (
            <section className="crm-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#16181c] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-purple-600" />
                  Interactions ({matchedInteractions.length})
                </h2>
                <Link href="/interactions" className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {matchedInteractions.slice(0, 5).map((it) => (
                  <Link
                    key={it.id}
                    href="/interactions"
                    className="block rounded-2xl crm-tile p-3 hover:border-black/20 transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#16181c] uppercase">
                      {it.type} Interaction
                    </p>
                    <p className="text-[11px] text-[#4a4f58] mt-0.5 line-clamp-2">
                      <HighlightMatch text={it.raw_notes} query={query} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedFollowups.length > 0 && (
            <section className="crm-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#16181c] flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-amber-600" />
                  Follow-ups ({matchedFollowups.length})
                </h2>
                <Link href="/followups" className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {matchedFollowups.slice(0, 5).map((fu) => (
                  <Link
                    key={fu.id}
                    href="/followups"
                    className="block rounded-2xl crm-tile p-3 hover:border-black/20 transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#16181c]">
                      <HighlightMatch text={fu.title} query={query} />
                    </p>
                    <p className="text-[11px] text-[#4a4f58] mt-0.5 capitalize">
                      Status: <HighlightMatch text={fu.status} query={query} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="crm-glass rounded-3xl p-8 text-xs text-[#4a4f58]">
          Loading search...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
