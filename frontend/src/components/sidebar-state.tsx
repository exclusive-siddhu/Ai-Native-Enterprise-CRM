"use client";
import * as React from "react";

type Ctx = { collapsed: boolean; toggle: () => void };
const SidebarCtx = React.createContext<Ctx>({ collapsed: false, toggle: () => {} });
export const useSidebar = () => React.useContext(SidebarCtx);
const KEY = "crm.sidebar.collapsed";

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false);

  React.useEffect(() => {
    let saved = false;
    try { saved = localStorage.getItem(KEY) === "1"; } catch {}
    setCollapsed(saved);
    // enable transitions only after the first paint, so a saved state never animates on page load
    const id = requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.setAttribute("data-sb-ready", "")));
    return () => cancelAnimationFrame(id);
  }, []);

  React.useEffect(() => {
    const el = document.documentElement;
    if (collapsed) el.setAttribute("data-sidebar", "collapsed");
    else el.removeAttribute("data-sidebar");
  }, [collapsed]);

  const toggle = React.useCallback(() => {
    setCollapsed((v) => {
      try { localStorage.setItem(KEY, v ? "0" : "1"); } catch {}
      return !v;
    });
  }, []);

  return <SidebarCtx.Provider value={{ collapsed, toggle }}>{children}</SidebarCtx.Provider>;
}
