import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "danger" | "outline";
}

export function Badge({ className, variant = "default", children, ...props }: BadgeProps) {
  const variantStyles = {
    default: "bg-slate-900/10 text-slate-800 border border-slate-900/20",
    secondary: "crm-pill",
    success: "bg-emerald-700/10 text-emerald-800 border border-emerald-800/20",
    warning: "bg-amber-700/10 text-amber-800 border border-amber-800/25",
    danger: "bg-[#b4412e]/10 text-[#b4412e] border border-[#b4412e]/25",
    outline: "border border-black/10 text-slate-700 bg-white/50",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
