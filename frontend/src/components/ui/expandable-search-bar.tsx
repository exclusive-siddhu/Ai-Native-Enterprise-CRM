"use client"

// Expandable search bar. Adapted from the 21st.dev "Expandable Search Bar", restyled for the
// white / silver frosted-glass theme. The icon expands into an input; Enter runs onSearch.
// No suggestions or quick-action list: it only collects the query and hands it to onSearch.

import React, { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { Search, X, ArrowRight } from "lucide-react"

export type ExpandableSearchBarProps = {
  expandDirection?: "left" | "right"
  placeholder?: string
  onSearch?: (query: string) => void
  className?: string
  defaultOpen?: boolean
  initialValue?: string
  /** Expanded width in px. */
  width?: number
}

const SIZE = 44
const INK = "#16181c"
const GLASS: React.CSSProperties = {
  background: "linear-gradient(160deg, rgba(255,255,255,0.82), rgba(240,243,246,0.66))",
  border: "1px solid rgba(255,255,255,0.95)",
  boxShadow: "0 10px 26px rgba(20,24,32,0.12), inset 0 1px 0 #fff",
  backdropFilter: "blur(16px) saturate(1.2)",
  WebkitBackdropFilter: "blur(16px) saturate(1.2)",
}

export default function ExpandableSearchBar({
  expandDirection = "right",
  placeholder = "Search...",
  onSearch,
  className = "",
  defaultOpen = false,
  initialValue = "",
  width = 340,
}: ExpandableSearchBarProps) {
  const [open, setOpen] = useState(defaultOpen || Boolean(initialValue))
  const [value, setValue] = useState(initialValue)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const reduce = useReducedMotion()
  const right = expandDirection === "right"
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 26 }

  useEffect(() => {
    if (initialValue) {
      setValue(initialValue)
      setOpen(true)
    }
  }, [initialValue])

  // close when clicking outside (only while the field is empty, so a typed query is never lost)
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (open && value === "" && !containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open, value])

  // focus on open, clear on close
  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 120)
      return () => clearTimeout(id)
    }
    setValue("")
  }, [open])

  // Escape closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = value.trim()
    if (q) onSearch?.(q)
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: "relative", display: "inline-block", flex: "none", width: SIZE, height: SIZE, zIndex: open ? 40 : undefined }}
    >
      <button
        type="button"
        aria-label={open ? "Close search" : "Open search"}
        aria-expanded={open}
        onClick={() => setOpen((s) => !s)}
        style={{ ...GLASS, position: "absolute", inset: 0, zIndex: 20, display: "grid", placeItems: "center", borderRadius: 999, color: INK, cursor: "pointer", transition: "transform .2s ease" }}
        onPointerDown={(e) => (e.currentTarget.style.transform = "scale(0.94)")}
        onPointerUp={(e) => (e.currentTarget.style.transform = "")}
        onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "x" : "s"}
            initial={reduce ? false : { opacity: 0, rotate: -60, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, rotate: 60, scale: 0.7 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
            style={{ display: "grid", placeItems: "center" }}
          >
            {open ? <X size={17} /> : <Search size={17} />}
          </motion.span>
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.form
            key="form"
            role="search"
            onSubmit={submit}
            style={{
              ...GLASS,
              position: "absolute", top: 0, height: SIZE, borderRadius: 999, overflow: "hidden", display: "flex", alignItems: "center",
              ...(right ? { left: 0 } : { right: 0 }),
            }}
            initial={{ width: SIZE, opacity: 0.98 }}
            animate={{ width, opacity: 1 }}
            exit={{ width: SIZE, opacity: 0, transition: spring }}
            transition={spring}
          >
            <div style={{ position: "relative", flex: 1, minWidth: 0, display: "flex", alignItems: "center", [right ? "paddingLeft" : "paddingRight"]: SIZE } as React.CSSProperties}>
              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                autoComplete="off"
                style={{ width: "100%", background: "transparent", border: 0, outline: "none", fontSize: 14, color: INK, fontFamily: "inherit", whiteSpace: "nowrap", padding: "0 6px 0 4px" }}
              />
            </div>
            <AnimatePresence initial={false}>
              <motion.button
                key="go"
                type="submit"
                aria-label="Search"
                disabled={!value.trim()}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: value.trim() ? 1 : 0.45, scale: 1 }}
                transition={{ duration: reduce ? 0 : 0.15 }}
                style={{
                  width: 32, height: 32, margin: "0 6px", borderRadius: 999, border: 0, display: "grid", placeItems: "center", flex: "none",
                  background: "linear-gradient(180deg,#3a3f48,#14161a)", color: "#fff", cursor: value.trim() ? "pointer" : "default",
                  order: right ? 2 : 0,
                }}
              >
                <ArrowRight size={15} />
              </motion.button>
            </AnimatePresence>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}

