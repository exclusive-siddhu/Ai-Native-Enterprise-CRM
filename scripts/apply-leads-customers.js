import fs from "node:fs";
import path from "node:path";

function transformLeads() {
  const filePath = path.join("frontend", "src", "app", "(app)", "leads", "page.tsx");
  let content = fs.readFileSync(filePath, "utf8");

  const replacements = [
    // Top banner badge
    [
      'className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"',
      'className="crm-pill bg-white/70 text-slate-800 border border-black/10"'
    ],
    // Titles
    [
      'className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1"',
      'className="text-2xl font-bold tracking-tight text-[#16181c] mt-1"'
    ],
    [
      'className="text-xs text-slate-500"',
      'className="text-xs text-[#4a4f58]"'
    ],
    // View mode switch container
    [
      'className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"',
      'className="flex items-center p-1 rounded-xl crm-tile"'
    ],
    // View mode buttons
    [
      'viewMode === "split"\n                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"\n                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"',
      'viewMode === "split"\n                  ? "bg-[#1c1f24] text-[#f7f8fa] shadow-sm"\n                  : "text-[#4a4f58] hover:text-[#16181c]"'
    ],
    [
      'viewMode === "grid"\n                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"\n                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"',
      'viewMode === "grid"\n                  ? "bg-[#1c1f24] text-[#f7f8fa] shadow-sm"\n                  : "text-[#4a4f58] hover:text-[#16181c]"'
    ],
    // Filter bar container
    [
      'className="flex flex-col md:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"',
      'className="flex flex-col md:flex-row items-center justify-between gap-3 p-3.5 rounded-3xl crm-glass shadow-sm"'
    ],
    // Search input
    [
      'className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:outline-none focus:ring-1 focus:ring-blue-500"',
      'className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl crm-input focus:outline-none"'
    ],
    // Filter pill buttons
    [
      'scoreTierFilter === "all"\n                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"\n                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"',
      'scoreTierFilter === "all"\n                  ? "bg-[#1c1f24] text-[#f7f8fa]"\n                  : "bg-white/60 text-[#4a4f58] hover:bg-white border border-black/10"'
    ],
    [
      'scoreTierFilter === "hot"\n                  ? "bg-red-600 text-white"\n                  : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"',
      'scoreTierFilter === "hot"\n                  ? "bg-[#b4412e] text-white"\n                  : "bg-rose-50/80 text-[#b4412e] border border-rose-200/60"'
    ],
    [
      'scoreTierFilter === "warm"\n                  ? "bg-amber-600 text-white"\n                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"',
      'scoreTierFilter === "warm"\n                  ? "bg-[#9a6a00] text-white"\n                  : "bg-amber-50/80 text-[#9a6a00] border border-amber-200/60"'
    ],
    [
      'scoreTierFilter === "cold"\n                  ? "bg-blue-600 text-white"\n                  : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"',
      'scoreTierFilter === "cold"\n                  ? "bg-[#3b5a8c] text-white"\n                  : "bg-blue-50/80 text-[#3b5a8c] border border-blue-200/60"'
    ],
    // Divider
    [
      'className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden md:block"',
      'className="h-4 w-px bg-black/10 hidden md:block"'
    ],
    // Score badges function
    [
      'className="inline-flex items-center gap-1 font-bold text-xs text-red-700 bg-red-100 dark:bg-red-950/60 dark:text-red-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill font-bold text-xs text-[#b4412e] bg-rose-50/90 border border-rose-200/70"'
    ],
    [
      'className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill font-semibold text-xs text-[#9a6a00] bg-amber-50/90 border border-amber-200/70"'
    ],
    [
      'className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill text-xs text-[#3b5a8c] bg-blue-50/90 border border-blue-200/70"'
    ],
    // getStatusColor
    [
      '"bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"',
      '"bg-emerald-50 text-emerald-800 border-emerald-300"'
    ],
    [
      '"bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300"',
      '"bg-amber-50 text-amber-800 border-amber-300"'
    ],
    [
      '"bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300"',
      '"bg-purple-50 text-purple-800 border-purple-300"'
    ],
    [
      '"bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-300"',
      '"bg-rose-50 text-rose-800 border-rose-300"'
    ],
    [
      '"bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300"',
      '"bg-blue-50 text-blue-800 border-blue-300"'
    ],
    // Split View: Left Column
    [
      'className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col overflow-hidden max-h-[750px]"',
      'className="lg:col-span-5 rounded-3xl crm-glass shadow-sm flex flex-col overflow-hidden max-h-[750px]"'
    ],
    [
      'className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between text-xs"',
      'className="p-3.5 border-b border-black/10 bg-white/40 flex items-center justify-between text-xs"'
    ],
    [
      'className="font-bold text-slate-700 dark:text-slate-300"',
      'className="font-bold text-[#16181c]"'
    ],
    [
      'className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80"',
      'className="flex-1 overflow-y-auto divide-y divide-black/5"'
    ],
    [
      'isSelected\n                          ? "bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-blue-600 pl-2.5"\n                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40 border-l-4 border-transparent"',
      'isSelected\n                          ? "crm-tile border-l-4 border-l-[#16181c] bg-white/80 pl-2.5"\n                          : "hover:bg-white/40 border-l-4 border-transparent"'
    ],
    [
      'isSelected\n                              ? "bg-blue-600 text-white shadow-sm"\n                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"',
      'isSelected\n                              ? "bg-[#1c1f24] text-[#f7f8fa] shadow-sm"\n                              : "bg-white/70 text-slate-700 border border-black/10"'
    ],
    [
      'className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate"',
      'className="text-xs font-bold text-[#16181c] truncate"'
    ],
    [
      'className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1"',
      'className="text-[11px] text-[#4a4f58] truncate flex items-center gap-1"'
    ],
    // Split View: Right Column
    [
      'className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 flex flex-col justify-between overflow-y-auto max-h-[750px]"',
      'className="lg:col-span-7 rounded-3xl crm-glass shadow-sm p-6 flex flex-col justify-between overflow-y-auto max-h-[750px]"'
    ],
    [
      'className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800"',
      'className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-black/10"'
    ],
    [
      'className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-base flex items-center justify-center shadow-md"',
      'className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-extrabold text-base flex items-center justify-center shadow-md"'
    ],
    [
      'className="text-lg font-bold text-slate-900 dark:text-slate-100"',
      'className="text-lg font-bold text-[#16181c]"'
    ],
    [
      'className="text-slate-800 dark:text-slate-200"',
      'className="text-[#16181c]"'
    ],
    // Contact sub-cards
    [
      'className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"',
      'className="p-3 rounded-2xl crm-tile"'
    ],
    // Scoring Breakdown Card
    [
      'className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-slate-50/50 to-blue-50/20 dark:from-slate-900 dark:to-blue-950/20 p-4 space-y-3"',
      'className="rounded-2xl crm-tile p-4 space-y-3"'
    ],
    [
      'className="text-xs font-bold text-slate-900 dark:text-slate-100"',
      'className="text-xs font-bold text-[#16181c]"'
    ],
    [
      'className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700"',
      'className="p-2.5 rounded-xl bg-white/80 border border-black/10"'
    ],
    [
      'className="text-xl font-black text-slate-900 dark:text-slate-100"',
      'className="text-xl font-black text-[#16181c]"'
    ],
    [
      'className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"',
      'className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/90 border border-black/10 text-slate-700"'
    ],
    // Activity Logger
    [
      'className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"',
      'className="rounded-2xl crm-tile p-4 space-y-3"'
    ],
    [
      'noteType === type\n                            ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"\n                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"',
      'noteType === type\n                            ? "bg-[#1c1f24] text-[#f7f8fa]"\n                            : "bg-white/70 text-[#4a4f58] hover:bg-white border border-black/10"'
    ],
    [
      'className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"',
      'className="flex-1 text-xs px-3 py-2 rounded-xl crm-input focus:outline-none"'
    ],
    // Pattern 4: Data-Grid
    [
      'className="flex items-center justify-between p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-xs animate-in fade-in"',
      'className="flex items-center justify-between p-3 rounded-2xl crm-glass text-xs animate-in fade-in"'
    ],
    [
      'className="h-7 text-xs bg-white dark:bg-slate-900"',
      'className="h-7 text-xs crm-btn-secondary"'
    ],
    [
      'className="h-7 text-xs bg-white dark:bg-slate-900 gap-1"',
      'className="h-7 text-xs crm-btn-secondary gap-1"'
    ],
    [
      'className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"',
      'className="rounded-3xl crm-glass shadow-sm overflow-hidden"'
    ],
    [
      'className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800 text-[10px]"',
      'className="bg-white/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-black/10 text-[10px]"'
    ],
    [
      'className="divide-y divide-slate-100 dark:divide-slate-800/80"',
      'className="divide-y divide-black/5"'
    ],
    [
      '`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${\n                            isRowChecked ? "bg-blue-50/40 dark:bg-blue-950/20" : ""\n                          }`',
      '`hover:bg-white/50 transition-colors ${\n                            isRowChecked ? "bg-blue-50/60" : ""\n                          }`'
    ]
  ];

  for (const [target, replacement] of replacements) {
    if (content.includes(target)) {
      content = content.replaceAll(target, replacement);
    } else {
      console.warn("Could not find in leads:", target.slice(0, 40));
    }
  }

  fs.writeFileSync(filePath, content, "utf8");
  console.log("Transformed leads/page.tsx");
}

function transformCustomers() {
  const filePath = path.join("frontend", "src", "app", "(app)", "customers", "page.tsx");
  let content = fs.readFileSync(filePath, "utf8");

  const replacements = [
    // Header badge
    [
      'className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"',
      'className="crm-pill bg-white/70 text-slate-800 border border-black/10"'
    ],
    // Titles
    [
      'className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1"',
      'className="text-2xl font-bold tracking-tight text-[#16181c] mt-1"'
    ],
    [
      'className="text-xs text-slate-500"',
      'className="text-xs text-[#4a4f58]"'
    ],
    // Tier badge map
    [
      'standard: { label: "Standard", bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-700 dark:text-slate-300" }',
      'standard: { label: "Standard", bg: "bg-white/80 border border-black/10", text: "text-slate-700" }'
    ],
    [
      'premium: { label: "Premium", bg: "bg-blue-100 dark:bg-blue-900/60", text: "text-blue-700 dark:text-blue-300" }',
      'premium: { label: "Premium", bg: "bg-blue-50 border border-blue-200/60", text: "text-blue-700" }'
    ],
    [
      'enterprise: { label: "Enterprise", bg: "bg-purple-100 dark:bg-purple-900/60", text: "text-purple-700 dark:text-purple-300" }',
      'enterprise: { label: "Enterprise", bg: "bg-purple-50 border border-purple-200/60", text: "text-purple-700" }'
    ],
    // Churn risk badges
    [
      'className="inline-flex items-center gap-1 font-bold text-xs text-red-700 bg-red-100 dark:bg-red-950/60 dark:text-red-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill font-bold text-xs text-[#b4412e] bg-rose-50/90 border border-rose-200/70"'
    ],
    [
      'className="inline-flex items-center gap-1 font-semibold text-xs text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill font-semibold text-xs text-[#9a6a00] bg-amber-50/90 border border-amber-200/70"'
    ],
    [
      'className="inline-flex items-center gap-1 font-semibold text-xs text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full"',
      'className="crm-pill font-semibold text-xs text-[#0b6b57] bg-emerald-50/90 border border-emerald-200/70"'
    ],
    // Account Selector Strip
    [
      'className="flex items-center gap-3 overflow-x-auto p-2 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"',
      'className="flex items-center gap-3 overflow-x-auto p-2 rounded-3xl crm-glass shadow-sm"'
    ],
    [
      'className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"',
      'className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl crm-input focus:outline-none"'
    ],
    [
      'className="h-5 w-px bg-slate-200 dark:bg-slate-800 shrink-0"',
      'className="h-5 w-px bg-black/10 shrink-0"'
    ],
    [
      'isSelected\n                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"\n                    : "bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200"',
      'isSelected\n                    ? "bg-[#1c1f24] text-[#f7f8fa] shadow-sm"\n                    : "crm-tile text-slate-700 hover:bg-white/80"'
    ],
    // Column 1: Account Card
    [
      'className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4"',
      'className="rounded-3xl crm-glass p-5 shadow-sm space-y-4"'
    ],
    [
      'className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black text-base flex items-center justify-center shadow-md"',
      'className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-black text-base flex items-center justify-center shadow-md"'
    ],
    [
      'className="text-sm font-bold text-slate-900 dark:text-slate-100"',
      'className="text-sm font-bold text-[#16181c]"'
    ],
    [
      'className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs"',
      'className="pt-3 border-t border-black/10 space-y-2.5 text-xs"'
    ],
    [
      'className="font-semibold text-slate-800 dark:text-slate-200"',
      'className="font-semibold text-[#16181c]"'
    ],
    // Column 1: Churn Radar Card
    [
      'className="rounded-2xl border border-red-200/80 dark:border-red-900/50 bg-gradient-to-br from-white via-red-50/20 to-amber-50/20 dark:from-slate-900 dark:to-red-950/20 p-5 shadow-sm space-y-4"',
      'className="rounded-3xl crm-glass border-l-4 border-l-[#b4412e] p-5 shadow-sm space-y-4"'
    ],
    [
      'className="text-xs font-bold text-slate-900 dark:text-slate-100"',
      'className="text-xs font-bold text-[#16181c]"'
    ],
    [
      'className="p-3 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800 flex items-center justify-between"',
      'className="p-3 rounded-2xl crm-tile flex items-center justify-between"'
    ],
    [
      'className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"',
      'className="flex items-center justify-between text-xs p-2 rounded-xl crm-tile"'
    ],
    // Column 2: Briefing
    [
      'className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/60 to-indigo-50/30 dark:from-blue-950/30 dark:to-indigo-950/20 p-4 shadow-sm space-y-2"',
      'className="rounded-3xl crm-tile p-4 space-y-2"'
    ],
    [
      'className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed"',
      'className="text-xs text-[#16181c] leading-relaxed"'
    ],
    // Column 2: Logger
    [
      'className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3"',
      'className="rounded-3xl crm-glass p-4 shadow-sm space-y-3"'
    ],
    [
      'newLogType === type\n                        ? "bg-blue-600 text-white shadow-xs"\n                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"',
      'newLogType === type\n                        ? "bg-[#1c1f24] text-[#f7f8fa] shadow-xs"\n                        : "crm-tile text-slate-600 hover:bg-white"'
    ],
    [
      'className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"',
      'className="w-full text-xs p-2.5 rounded-xl crm-input focus:outline-none"'
    ],
    // Column 2: Feed
    [
      'className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4 space-y-3"',
      'className="rounded-3xl crm-glass shadow-sm p-4 space-y-3"'
    ],
    [
      'className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800"',
      'className="flex items-center justify-between pb-2 border-b border-black/10"'
    ],
    [
      'className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5"',
      'className="p-3 rounded-2xl crm-tile space-y-1.5"'
    ],
    [
      'className="text-xs text-slate-700 dark:text-slate-300"',
      'className="text-xs text-[#4a4f58]"'
    ],
    [
      'className="p-2 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-[11px] text-blue-900 dark:text-blue-300"',
      'className="p-2 rounded-xl bg-blue-50/70 border border-blue-200/60 text-[11px] text-blue-900"'
    ],
    // Column 3: Opportunities
    [
      'className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"',
      'className="p-2.5 rounded-2xl crm-tile"'
    ],
    // Column 3: Tasks
    [
      'className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-start justify-between gap-2"',
      'className="p-2.5 rounded-2xl crm-tile flex items-start justify-between gap-2"'
    ],
    [
      'className={`text-xs font-semibold ${f.status === "completed" ? "line-through text-slate-400" : "text-slate-800 dark:text-slate-200"}`}',
      'className={`text-xs font-semibold ${f.status === "completed" ? "line-through text-slate-400" : "text-[#16181c]"}`}'
    ],
    // Column 3: RAG
    [
      'className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"',
      'className="w-full text-xs px-2.5 py-1.5 rounded-xl crm-input focus:outline-none"'
    ],
    [
      'className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 text-xs text-slate-800 dark:text-slate-200 leading-relaxed mt-2"',
      'className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/60 text-xs text-slate-800 leading-relaxed mt-2"'
    ]
  ];

  for (const [target, replacement] of replacements) {
    if (content.includes(target)) {
      content = content.replaceAll(target, replacement);
    } else {
      console.warn("Could not find in customers:", target.slice(0, 40));
    }
  }

  fs.writeFileSync(filePath, content, "utf8");
  console.log("Transformed customers/page.tsx");
}

transformLeads();
transformCustomers();
