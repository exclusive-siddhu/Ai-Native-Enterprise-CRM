"use client"

// Landing page: animated hero, floating glass product cards, feature grid, stats and CTA.
// Visual only. "Log in" -> /login, "Get started" / "Create account" -> /register.

import * as React from "react"
import Link from "next/link"
import { CSS } from "./landing-page-css"
import MetallicPaint from "./MetallicPaint"

const BRAND = "AI-Native Enterprise CRM"

const FEATURES = [
  { t: "Lead scoring that explains itself", d: "Every score comes with the signals behind it, so reps know why a deal matters.", i: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" },
  { t: "Forecasts you can trust", d: "Weighted revenue trajectories refresh live as deals move through the pipeline.", i: "M4 19V9m6 10V5m6 14v-7m6 7H2" },
  { t: "One timeline per customer", d: "Emails, calls and notes in a single glass timeline. Nothing gets lost.", i: "M5 6h14M5 12h14M5 18h9" },
]
const STATS = [
  { n: 38, s: "%", l: "faster follow-ups" },
  { n: 2.4, s: "x", l: "pipeline visibility", d: 1 },
  { n: 12, s: "k", l: "deals tracked daily" },
  { n: 99.9, s: "%", l: "uptime", d: 1 },
]

function useReveal() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.18 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, on] as const
}

function Count({ to, dec = 0, suffix = "" }: { to: number; dec?: number; suffix?: string }) {
  const [ref, on] = useReveal()
  const [v, setV] = React.useState(0)
  React.useEffect(() => {
    if (!on) return
    if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (n: number) => {
      const p = Math.min(1, (n - t0) / 1400)
      setV(to * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, to])
  return <div ref={ref}>{v.toFixed(dec)}{suffix}</div>
}

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [ref, on] = useReveal()
  return <div ref={ref} className={`lp-rv ${on ? "is-in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

/** Detects when the landing page is actively visible (waits for full-screen splash overlay to fade). */
function usePageVisible() {
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    const isSplashActive = () => {
      if (typeof document === "undefined") return false
      const splash = Array.from(document.querySelectorAll("div")).find((d) =>
        d.classList.contains("z-[9999]")
      )
      if (!splash) return false
      if (splash.classList.contains("opacity-0") || splash.style.display === "none") return false
      return true
    }

    if (!isSplashActive()) {
      const t = window.setTimeout(() => setReady(true), 120)
      return () => window.clearTimeout(t)
    }

    const observer = new MutationObserver(() => {
      if (!isSplashActive()) {
        observer.disconnect()
        setReady(true)
      }
    })

    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class"] })

    const fallback = window.setTimeout(() => {
      observer.disconnect()
      setReady(true)
    }, 4200)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [])

  return ready
}

/** Letter-by-letter "appear". mode="load" plays once when landing page is visible; mode="scroll" is scrubbed by scroll position. */
function Letters({
  text,
  mode = "scroll",
  delay = 0,
  silver = false,
  ready = true,
}: {
  text: string
  mode?: "load" | "scroll"
  delay?: number
  step?: number
  silver?: boolean
  ready?: boolean
}) {
  const ref = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ls = Array.from(el.querySelectorAll<HTMLElement>(".lp-l"))

    const showAll = () => {
      ls.forEach((l) => {
        l.style.opacity = "1"
        l.style.transform = "none"
        l.style.filter = "none"
      })
    }

    if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      showAll()
      return
    }

    if (mode === "scroll") {
      let raf = 0
      const run = () => {
        raf = 0
        const r = el.getBoundingClientRect()
        const vh = window.innerHeight
        const p = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.42)))
        const n = ls.length
        ls.forEach((l, i) => {
          const k = Math.min(1, Math.max(0, (p * (n + 6) - i) / 6))
          l.style.opacity = String(k)
          l.style.transform = `translateY(${((1 - k) * 0.55).toFixed(3)}em)`
          l.style.filter = k >= 1 ? "none" : `blur(${((1 - k) * 8).toFixed(2)}px)`
        })
      }
      const on = () => { if (!raf) raf = requestAnimationFrame(run) }
      run()
      window.addEventListener("scroll", on, { passive: true })
      window.addEventListener("resize", on)
      return () => {
        window.removeEventListener("scroll", on)
        window.removeEventListener("resize", on)
        if (raf) cancelAnimationFrame(raf)
      }
    }

    if (mode === "load") {
      if (!ready) {
        ls.forEach((l) => {
          l.style.opacity = "0"
          l.style.transform = "translateY(0.55em)"
          l.style.filter = "blur(8px)"
        })
        return
      }

      let raf = 0
      const startAt = performance.now() + delay * 1000
      const duration = 950
      const n = ls.length

      const frame = (now: number) => {
        if (now < startAt) {
          raf = requestAnimationFrame(frame)
          return
        }
        const elapsed = now - startAt
        const p = Math.min(1, elapsed / duration)
        ls.forEach((l, i) => {
          const k = Math.min(1, Math.max(0, (p * (n + 6) - i) / 6))
          l.style.opacity = String(k)
          l.style.transform = `translateY(${((1 - k) * 0.55).toFixed(3)}em)`
          l.style.filter = k >= 1 ? "none" : `blur(${((1 - k) * 8).toFixed(2)}px)`
        })
        if (p < 1) {
          raf = requestAnimationFrame(frame)
        } else {
          showAll()
        }
      }
      raf = requestAnimationFrame(frame)
      return () => {
        if (raf) cancelAnimationFrame(raf)
      }
    }
  }, [mode, ready, delay, text])

  let i = 0
  const total = Math.max(1, text.replace(/ /g, "").length - 1)
  const tone = (n: number) => {
    const k = n / total
    const m = (a: number, b: number) => Math.round(a + (b - a) * k)
    return `rgb(${m(154, 28)},${m(160, 31)},${m(170, 36)})`
  }

  return (
    <span ref={ref} className={`lp-ltr lp-${mode}`} aria-label={text}>
      {text.split(" ").map((w, wi, arr) => (
        <React.Fragment key={wi}>
          <span className="lp-word" aria-hidden>
            {Array.from(w).map((ch) => {
              const idx = i++
              return (
                <span
                  key={idx}
                  className="lp-l"
                  style={{
                    ...(silver ? { color: tone(idx) } : null),
                  }}
                >
                  {ch}
                </span>
              )
            })}
          </span>
          {wi < arr.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  )
}

export function LandingPage() {
  const ready = usePageVisible()
  const stageRef = React.useRef<HTMLDivElement>(null)
  const onMove = (e: React.PointerEvent) => {
    const el = stageRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5).toFixed(3)))
    el.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5).toFixed(3)))
  }

  return (
    <div className="lp">
      <style>{CSS}</style>
      <i className="lp-blob lp-b1" /><i className="lp-blob lp-b2" /><i className="lp-blob lp-b3" />

      <section className="lp-hero">
        <div className="lp-brand-badge">
          <img src="/logo.svg" alt={BRAND} width={30} height={30} />
          <span>{BRAND}</span>
        </div>

        <h1 className="lp-h1" aria-label="Close deals with intelligence.">
          <span className="lp-h1-top">
            <Letters text="Close deals with" mode="load" delay={0.08} ready={ready} />
          </span>
          <span className="lp-metallic-wrap" aria-hidden="true">
            <MetallicPaint
              text="intelligence."
              fontFamily="'Space Grotesk', system-ui, -apple-system, sans-serif"
              fontWeight={600}
              color="#ffffff"
              density={2}
              softness={0.1}
              dispersion={0.3}
              distortion={0.07}
              edgeBend={0.6}
              angle={70}
              scale={0.92}
              speed={1}
              rotation={0}
              mouseTilt={0.5}
              intro
              lightMode={true}
            />
          </span>
        </h1>

        <p className="lp-sub">
          <Letters
            text="Leads, pipeline and forecasts in one calm, frosted workspace, with AI that tells you what to do next."
            mode="load"
            delay={0.88}
            ready={ready}
          />
        </p>

        <div className="lp-cta">
          <Link href="/register" className="lp-btn lp-dark lp-lg">Create free account <span aria-hidden>→</span></Link>
          <Link href="/login" className="lp-btn lp-glass lp-lg">Log in</Link>
        </div>
      </section>

      <section id="product" className="lp-stage" ref={stageRef} onPointerMove={onMove}>
        <div className="lp-panel">
          <div className="lp-bar"><i /><i /><i /><span>dashboard</span></div>
          <div className="lp-pgrid">
            <div className="lp-side">{[0, 1, 2, 3, 4].map((k) => <b key={k} className={k === 0 ? "on" : ""} />)}</div>
            <div className="lp-main">
              <div className="lp-kpis">
                {[["Pipeline", "$1.28M"], ["Win rate", "34%"], ["Open deals", "186"]].map(([a, b], k) => (
                  <div key={a} className="lp-kpi" style={{ animationDelay: `${0.9 + k * 0.12}s` }}><small>{a}</small><strong>{b}</strong></div>
                ))}
              </div>
              <div className="lp-chart">
                <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden>
                  <defs>
                    <linearGradient id="lpA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c3037" stopOpacity=".22" /><stop offset="1" stopColor="#2c3037" stopOpacity="0" /></linearGradient>
                  </defs>
                  <path className="lp-area" d="M0 150 C60 140 90 120 140 126 S230 96 290 92 S390 70 440 54 S540 30 600 18 V180 H0Z" fill="url(#lpA)" />
                  <path className="lp-line" d="M0 150 C60 140 90 120 140 126 S230 96 290 92 S390 70 440 54 S540 30 600 18" fill="none" stroke="#1c1f24" strokeWidth="3.5" strokeLinecap="round" pathLength={1} />
                </svg>
                <span className="lp-pulse" />
              </div>
            </div>
          </div>
        </div>
        <div className="lp-sat lp-s1"><div className="lp-card">
          <small>Lead score</small>
          <div className="lp-ring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(44,48,55,.12)" strokeWidth="5" /><circle className="lp-arc" cx="22" cy="22" r="18" fill="none" stroke="#1c1f24" strokeWidth="5" strokeLinecap="round" pathLength={1} transform="rotate(-90 22 22)" /></svg><b>92</b></div>
          <em>Ready to buy</em>
        </div></div>
        <div className="lp-sat lp-s2"><div className="lp-card">
          <small>AI suggestion</small>
          <p>Send the proposal to <b>Acme Corp</b> today. Their engagement is up 3x.</p>
          <span className="lp-chip">Do it</span>
        </div></div>
      </section>

      <section id="features" className="lp-sec">
        <h2 className="lp-h2"><Letters text="Everything your team needs, nothing it doesn't" /></h2>
        <div className="lp-feats">
          {FEATURES.map((f, k) => (
            <Reveal key={f.t} delay={k * 110}>
              <article className="lp-card lp-feat">
                <span className="lp-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={f.i} /></svg></span>
                <h3>{f.t}</h3><p>{f.d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="numbers" className="lp-sec">
        <Reveal><div className="lp-card lp-stats">
          {STATS.map((s) => (<div key={s.l}><strong><Count to={s.n} dec={s.d ?? 0} suffix={s.s} /></strong><span>{s.l}</span></div>))}
        </div></Reveal>
      </section>

      <section className="lp-sec">
        <Reveal><div className="lp-card lp-final">
          <h2 className="lp-h2"><Letters text="Ready to see your pipeline clearly?" /></h2>
          <p className="lp-sub">Create an account in under a minute, or log in to pick up where you left off.</p>
          <div className="lp-cta">
            <Link href="/register" className="lp-btn lp-dark lp-lg">Create free account <span aria-hidden>→</span></Link>
            <Link href="/login" className="lp-btn lp-glass lp-lg">Log in</Link>
          </div>
        </div></Reveal>
      </section>

      <footer className="lp-foot"><span>© {new Date().getFullYear()} {BRAND}</span><span><Link href="/login">Log in</Link> · <Link href="/register">Register</Link></span></footer>
    </div>
  )
}

export default LandingPage
