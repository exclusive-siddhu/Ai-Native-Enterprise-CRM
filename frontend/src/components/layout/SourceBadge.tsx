import React from "react";
import { SourceType } from "@/types/crm";
import { Cpu, Brain, Calculator, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceBadgeProps {
  source?: SourceType | null;
  className?: string;
}

export function SourceBadge({ source, className }: SourceBadgeProps) {
  if (!source) return null;

  const configs: Record<SourceType, { label: string; icon: React.ReactNode; bg: string; text: string; border: string }> = {
    rule_based: {
      label: "Rule-Based",
      icon: <Calculator className="w-3 h-3" />,
      bg: "bg-slate-100 dark:bg-slate-800",
      text: "text-slate-700 dark:text-slate-300",
      border: "border-slate-200 dark:border-slate-700",
    },
    statistical: {
      label: "Statistical",
      icon: <Calculator className="w-3 h-3" />,
      bg: "bg-indigo-50 dark:bg-indigo-950/40",
      text: "text-indigo-700 dark:text-indigo-300",
      border: "border-indigo-200 dark:border-indigo-800",
    },
    ml_model: {
      label: "ML Model (scikit-learn)",
      icon: <Cpu className="w-3 h-3" />,
      bg: "bg-purple-50 dark:bg-purple-950/40",
      text: "text-purple-700 dark:text-purple-300",
      border: "border-purple-200 dark:border-purple-800",
    },
    llm: {
      label: "LLM (Gemini 2.5)",
      icon: <Brain className="w-3 h-3" />,
      bg: "bg-blue-50 dark:bg-blue-950/40",
      text: "text-blue-700 dark:text-blue-300",
      border: "border-blue-200 dark:border-blue-800",
    },
  };

  const config = configs[source] || configs.rule_based;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border shadow-xs transition-colors",
        config.bg,
        config.text,
        config.border,
        className
      )}
      title={`AI/ML Provenance: Generated via ${config.label}`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
}
