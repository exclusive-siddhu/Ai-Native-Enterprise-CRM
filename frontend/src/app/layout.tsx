import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { IntroSplash } from "@/components/intro-splash";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "AI-Native Enterprise CRM",
  description: "Next-generation CRM with Google ADK Agents, SHAP Explainability, pgvector RAG, and Human Approval Gates",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} min-h-screen text-slate-900 antialiased`}>
        <IntroSplash />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
