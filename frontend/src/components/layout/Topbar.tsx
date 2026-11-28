"use client";

import React, { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Shield, Bot } from "lucide-react";
import ExpandableSearchBar from "@/components/ui/expandable-search-bar";

function TopbarSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const initialQuery = pathname === "/search" ? (searchParams.get("q") ?? "") : "";

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const openBtn = searchWrapRef.current?.querySelector<HTMLButtonElement>(
          'button[aria-label="Open search"]'
        );
        if (openBtn) {
          openBtn.click();
        } else {
          searchWrapRef.current?.querySelector<HTMLInputElement>("input")?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push("/search?q=" + encodeURIComponent(trimmed));
  };

  return (
    <div ref={searchWrapRef} className="flex items-center">
      <ExpandableSearchBar
        expandDirection="right"
        width={360}
        placeholder="Search leads, customers, deals..."
        initialValue={initialQuery}
        onSearch={handleSearch}
      />
    </div>
  );
}

export function Topbar() {
  const { user } = useAuth();

  return (
    <header className="relative z-30 h-16 mx-3 mt-3 rounded-full crm-glass px-6 flex items-center justify-between">
      <Suspense fallback={<div className="w-11 h-11" />}>
        <TopbarSearch />
      </Suspense>

      <div className="flex items-center gap-3">
        <Link
          href="/assistant"
          className="flex items-center gap-2 rounded-full bg-[#1c1f24] px-4 py-1.5 text-sm font-medium text-white hover:brightness-125 transition shadow-md"
        >
          <Bot size={16} />
          AI Assistant
        </Link>

        {user && (
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/70 border border-white/80 font-medium text-slate-700">
              <Shield className="w-3 h-3 text-slate-500" />
              Role: <strong className="capitalize">{user.role.replace("_", " ")}</strong>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
