import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", label, error, ...props }, ref) => {
    return (
      <div className="w-full space-y-1">
        {label && (
          <label className="block text-xs font-medium text-slate-700">
            {label}
          </label>
        )}
        <input
          type={type}
          className={cn(
            "flex h-9 w-full crm-input px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-[#b4412e] focus:border-[#b4412e]",
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <p className="text-xs text-[#b4412e]">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
