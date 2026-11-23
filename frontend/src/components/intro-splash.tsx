"use client"

import * as React from "react"
import { GlassIconReveal } from "@/components/ui/liquid-glass-logo-reveal"
import { LOGO_MARK_SVG } from "@/components/brand/logo-mark"

/**
 * Brand intro: plays the liquid-glass logo reveal once whenever the site is opened (full page load),
 * then fades away and shows whatever page the app's own routing already chose (login or dashboard).
 * Purely visual: no navigation, no auth, no storage.
 */
export function IntroSplash() {
  const [phase, setPhase] = React.useState<"play" | "fade" | "done">("play")

  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const play = reduce ? 1200 : 3700 // reveal lasts about 3.5 s
    const t1 = window.setTimeout(() => setPhase("fade"), play)
    const t2 = window.setTimeout(() => setPhase("done"), play + 600)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [])

  if (phase === "done") return null

  return (
    <div
      aria-hidden="true"
      className={
        "fixed inset-0 z-[9999] bg-[#e9ecf0] transition-opacity duration-500 " +
        (phase === "fade" ? "opacity-0 pointer-events-none" : "opacity-100")
      }
    >
      <GlassIconReveal
        logo={LOGO_MARK_SVG}
        label="AI-Native Enterprise CRM"
        look="light"
        background="#e9ecf0"
        logoColor="#1c1f24"
        logoScale={0.6}
        finalScale={0.8}
        loop={false}
        tuning={{ startZoom: 2.3 }}
        className="h-full w-full"
      />
    </div>
  )
}

export default IntroSplash
