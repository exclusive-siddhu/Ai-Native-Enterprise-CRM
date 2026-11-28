"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { LandingPage } from "@/components/landing-page";

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <div className="flex h-screen items-center justify-center bg-transparent text-[#16181c]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1c1f24] border-t-transparent" />
          <p className="text-sm font-medium text-[#4a4f58]">
            {user ? "Redirecting to dashboard..." : "Loading AI CRM Platform..."}
          </p>
        </div>
      </div>
    );
  }

  return <LandingPage />;
}
