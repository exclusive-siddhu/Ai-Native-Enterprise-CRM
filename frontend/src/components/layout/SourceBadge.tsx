import React from "react";
import { SourceType } from "@/types/crm";
import { Cpu, Brain, Calculator, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceBadgeProps {
  source?: SourceType | null;
  modelName?: string | null;
  className?: string;
}

export function SourceBadge({ source, modelName, className }: SourceBadgeProps) {
  if (!source) return null;

  const configs: Record<SourceType, { label: string; icon: React.ReactNode; bg: string; text: string; border: string }> = {
    rule_based: {
      label: "Rule-Based",
      icon: <Calculator className="w-3 h-3" />,
      bg: "bg-slate-900/5",
      text: "text-slate-700",
      border: "border-slate-900/10",
    },
    statistical: {
      label: "Statistical",
      icon: <Calculator className="w-3 h-3" />,
      bg: "bg-amber-700/10",
      text: "text-amber-900",
      border: "border-amber-800/20",
    },
    ml_model: {
      label: "ML Model (scikit-learn)",
      icon: <Cpu className="w-3 h-3" />,
      bg: "bg-violet-700/10",
      text: "text-violet-900",
      border: "border-violet-800/20",
    },
    llm: {
      label: modelName ? `LLM (${modelName})` : "LLM (gemini-3.1-flash-lite)",
      icon: <Brain className="w-3 h-3" />,
      bg: "bg-sky-700/10",
      text: "text-sky-900",
      border: "border-sky-800/20",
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
