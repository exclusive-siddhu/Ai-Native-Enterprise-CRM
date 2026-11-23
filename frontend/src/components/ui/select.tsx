import React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, children, ...props }, ref) => {
    return (
      <div className="w-full space-y-1">
        {label && (
          <label className="block text-xs font-medium text-slate-700">
            {label}
          </label>
        )}
        <select
          className={cn(
            "flex h-9 w-full crm-input px-3 py-1 text-sm shadow-xs transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-[#b4412e] focus:border-[#b4412e]",
            className
          )}
          ref={ref}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[#b4412e]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";
