"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface ProtectedRouteProps {
  allow?: string[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allow, children }: ProtectedRouteProps) {
  const router = useRouter();
  const [state, setState] = useState<{ loading: boolean; user: any | null }>({
    loading: true,
    user: null,
  });

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const userData = d?.user || d || null;
        setState({ loading: false, user: userData });
      })
      .catch(() => setState({ loading: false, user: null }));
  }, []);

  if (state.loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-transparent text-[#16181c]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1c1f24] border-t-transparent" />
          <p className="text-sm font-medium text-[#4a4f58]">Verifying role permissions...</p>
        </div>
      </div>
    );
  }

  if (!state.user) {
    if (typeof window !== "undefined") {
      router.push("/login");
    }
    return null;
  }

  const userRole = (state.user.role || "").toLowerCase();
  const normalizedAllow = allow?.map((r) => r.toLowerCase());

  if (normalizedAllow && !normalizedAllow.includes(userRole)) {
    const hasManagerEquivalence =
      (userRole === "sales_manager" && normalizedAllow.includes("manager")) ||
      (userRole === "manager" && normalizedAllow.includes("sales_manager"));

    if (!hasManagerEquivalence) {
      if (typeof window !== "undefined") {
        router.push("/access-denied");
      }
      return null;
    }
  }

  return <>{children}</>;
}

export default ProtectedRoute;
