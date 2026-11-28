import React from "react";
import { SourceType } from "@/types/crm";
import { Cpu, Brain, Calculator, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceBadgeProps {
  source?: SourceType | null;
  modelName?: string | null;
  className?: string;
}

export function SourceBadge(_props: SourceBadgeProps) {
  return null;
}
