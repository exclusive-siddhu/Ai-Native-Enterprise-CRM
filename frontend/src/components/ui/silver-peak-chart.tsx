"use client"

// Silver Peak Chart.
// Adapted from "Peak Chart" by Louis Studios (21st.dev). Same reveal engine: comet-head line draw,
// count-up headline, pulsing peak dot, morphing data, hover readout. Re-styled for a light
// chrome-glass UI (graphite ink on frosted silver) and made to fit wide panels as well as tall cards.

import * as React from "react"

/* Timeline (seconds). */
const T_GRID = 0.9
const T_DRAW0 = 0.25
const T_DRAW = 2.1
const T_NUM0 = 1.0
const T_NUM = 1.7
const T_ARROW = 2.65
const T_REST = 3.3
const T_MORPH = 0.75

/* Ink (graphite on silver). */
const INK = "#16181c"
const INK_RGB = "44,48,55"
const MUTED = "#5a606a"
const SOFT = "#7a808a"
const GOOD = "#0b6b57"
const BAD = "#b4412e"

const LINE_W = 3.6
const DOT_R = 7.5

export interface SilverPeakChartProps {
  /** Series drawn as the line, oldest first. Changing it morphs the line. */
  data: number[]
  /** Optional point labels (for the hover readout and the axis), one per data point. */
  labels?: string[]
  /** Headline number. Counts up from zero when revealed and re-tweens when it changes. */
  value?: number
  valueSuffix?: string
  valuePrefix?: string
  decimals?: number
  /** Small label above the headline number. */
  title?: string
  /** Caption below the headline number. */
  caption?: string
  /** Small status text in the top-left corner. */
  updatedText?: string
  trend?: "up" | "down" | "none"
  /** Options for the period dropdown. Fewer than two hides the dropdown. */
  periods?: string[]
  period?: string
  defaultPeriod?: string
  onPeriodChange?: (period: string) => void
  /** Panel height in px (width follows the parent). */
  height?: number
  /** Seconds per reveal cycle. 0 plays the reveal once, when the panel scrolls into view. */
  loop?: number
  /** Formats the hover readout value. */
  formatValue?: (value: number) => string
  /** Font stack. Defaults to the app UI font variable. */
  font?: string
  className?: string
  style?: React.CSSProperties
}

/* ---------- maths ---------- */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }
const easeInOut = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
const backOut = (x: number) => { const t = clamp01(x); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) }
function inverseEase(target: number) {
  let lo = 0, hi = 1
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (easeInOut(m) < target) lo = m; else hi = m }
  return (lo + hi) / 2
}

/* ---------- layout ---------- */
interface Lay { W: number; H: number; pad: number; wide: boolean; leftW: number; x0: number; x1: number; top: number; bottom: number }
function computeLayout(W: number, H: number): Lay {
  const pad = 28
  const wide = W >= 680
  const leftW = wide ? Math.min(300, Math.max(220, W * 0.26)) : 0
  const x0 = wide ? pad + leftW + 28 : pad + 6
  const x1 = W - pad - 6
  const top = wide ? 92 : 196
  const bottom = H - 46
  return { W, H, pad, wide, leftW, x0, x1, top, bottom }
}

/* ---------- curve ---------- */
type Curve = { ys: Float32Array; peakX: number; lo: number; hi: number; n: number }

/** Monotone cubic (Steffen) through evenly spaced points, sampled once per pixel. It never overshoots,
    so the highest data point is the top of the curve and the dot sits on it. */
function buildCurve(data: number[], L: Lay): Curve {
  const vals = data.length >= 2 ? data : data.length === 1 ? [data[0], data[0]] : [0, 0]
  const n = vals.length
  let lo = Infinity, hi = -Infinity, pk = 0
  for (let i = 0; i < n; i++) {
    if (vals[i] < lo) lo = vals[i]
    if (vals[i] > hi) { hi = vals[i]; pk = i }
  }
  const span = hi - lo || 1
  const yv = vals.map((v) => (hi === lo ? (L.top + L.bottom) / 2 : L.top + (1 - (v - lo) / span) * (L.bottom - L.top)))
  const h = (L.x1 - L.x0) / (n - 1)
  const sl: number[] = []
  for (let i = 0; i < n - 1; i++) sl.push((yv[i + 1] - yv[i]) / h)
  const m: number[] = [sl[0]]
  for (let i = 1; i < n - 1; i++) {
    const a = sl[i - 1], b = sl[i]
    m.push((Math.sign(a) + Math.sign(b)) * Math.min(Math.abs(a), Math.abs(b), 0.25 * Math.abs(a + b)))
  }
  m.push(sl[n - 2])
  const size = Math.ceil(L.W)
  const ys = new Float32Array(size + 1)
  for (let x = 0; x <= size; x++) {
    let y: number
    if (x <= L.x0) y = yv[0] + (x - L.x0) * m[0]
    else if (x >= L.x1) y = yv[n - 1] + (x - L.x1) * m[n - 1]
    else {
      const t = (x - L.x0) / h
      const i = Math.min(n - 2, Math.floor(t))
      const f = t - i
      const f2 = f * f, f3 = f2 * f
      y = (2 * f3 - 3 * f2 + 1) * yv[i] + (f3 - 2 * f2 + f) * h * m[i] + (-2 * f3 + 3 * f2) * yv[i + 1] + (f3 - f2) * h * m[i + 1]
    }
    ys[x] = y
  }
  return { ys, peakX: L.x0 + pk * h, lo, hi, n }
}
function curveY(ys: Float32Array, x: number) {
  const max = ys.length - 1
  const xc = Math.max(0, Math.min(max, x))
  const i = Math.min(max - 1, Math.floor(xc))
  const f = xc - i
  return ys[i] * (1 - f) + ys[i + 1] * f
}

/* ---------- timeline ---------- */
type Frame = { grid: number; draw: number; erase: number; dotS: number; dotA: number; num: number; numA: number; numY: number; arrow: number; arrowA: number; breath: number; sheen: number }
function frameAt(t: number, loop: number): Frame {
  const f: Frame = {
    grid: smooth(t / T_GRID),
    draw: easeInOut((t - T_DRAW0) / T_DRAW),
    erase: 0,
    dotS: backOut((t - T_DRAW0) / 0.4),
    dotA: smooth((t - T_DRAW0) / 0.2),
    num: easeOut((t - T_NUM0) / T_NUM),
    numA: smooth((t - T_NUM0) / 0.45),
    numY: 1 - easeOut((t - T_NUM0) / 0.7),
    arrow: backOut((t - T_ARROW) / 0.45),
    arrowA: smooth((t - T_ARROW) / 0.18),
    breath: 0,
    sheen: 0,
  }
  if (loop > 0) {
    const L = loop
    const out = (a: number, d: number) => 1 - smooth((t - (L - a)) / d)
    f.erase = easeInOut((t - (L - 1.4)) / 1.15)
    const dk = out(1.05, 0.45)
    f.dotA *= dk
    f.dotS *= 0.6 + 0.4 * dk
    const nk = out(1.3, 0.55)
    f.numA *= nk
    f.arrowA *= nk
    f.numY -= (1 - nk) * 0.7
    f.grid *= out(1.1, 0.85)
    const s = (((t - (L - 2.2)) % L) + L) % L
    const p = clamp01(s / 4.6)
    f.breath = p > 0 && p < 1 ? Math.pow(Math.sin(Math.PI * p), 2) : 0
    f.sheen = p
  } else if (t > T_REST) {
    const p = clamp01((t - T_REST) / 7)
    f.breath = 0.6 * Math.pow(Math.sin(Math.PI * p), 2)
    f.sheen = p
  }
  return f
}

/* ---------- component ---------- */
export function SilverPeakChart({
  data,
  labels,
  value = 0,
  valueSuffix = "",
  valuePrefix = "",
  decimals = 0,
  title = "Trend",
  caption = "",
  updatedText = "",
  trend = "up",
  periods = [],
  period,
  defaultPeriod,
  onPeriodChange,
  height,
  loop = 0,
  formatValue,
  font = 'var(--font-ui), "Space Grotesk", Inter, system-ui, sans-serif',
  className,
  style,
}: SilverPeakChartProps) {
  const [innerPeriod, setInnerPeriod] = React.useState(defaultPeriod ?? periods[0] ?? "")
  const current = period ?? innerPeriod
  const [open, setOpen] = React.useState(false)
  const [size, setSize] = React.useState<{ w: number }>({ w: 0 })

  const rootRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const digitsRef = React.useRef<HTMLSpanElement>(null)
  const numRef = React.useRef<HTMLDivElement>(null)
  const arrowRef = React.useRef<SVGSVGElement>(null)
  const readRef = React.useRef<HTMLDivElement>(null)
  const readValRef = React.useRef<HTMLSpanElement>(null)
  const readLabRef = React.useRef<HTMLSpanElement>(null)
  const pillRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)

  const W = size.w
  const H = height ?? (W >= 680 ? 300 : 380)
  const lay = React.useMemo(() => computeLayout(W || 1, H), [W, H])

  const live = React.useRef({
    series: data, lay, curve: null as Curve | null, from: null as Curve | null, morph: 1,
    labels, value, shownValue: 0, valueFrom: 0, valueT: 1,
    hover: null as number | null, hoverX: 0, hoverMix: 0,
    fmt: formatValue, suffix: valueSuffix, prefix: valuePrefix, decimals, loop,
    clock: 0, started: false, kick: () => {},
  })
  live.current.series = data
  live.current.labels = labels
  live.current.fmt = formatValue
  live.current.suffix = valueSuffix
  live.current.prefix = valuePrefix
  live.current.decimals = decimals
  live.current.loop = loop
  live.current.lay = lay

  // measure the width of the parent
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const set = () => setSize({ w: Math.round(el.getBoundingClientRect().width) })
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // data changes morph the line
  const key = data.join(",")
  const firstData = React.useRef(true)
  React.useEffect(() => {
    if (firstData.current) { firstData.current = false; return }
    const L = live.current
    if (!L.curve) return
    const next = buildCurve(data, L.lay)
    const t = easeInOut(L.morph)
    if (L.from && L.morph < 1) {
      const ys = new Float32Array(L.curve.ys.length)
      for (let x = 0; x < ys.length; x++) ys[x] = L.from.ys[x] + (L.curve.ys[x] - L.from.ys[x]) * t
      L.from = { ...L.curve, ys, peakX: L.from.peakX + (L.curve.peakX - L.from.peakX) * t }
    } else L.from = L.curve
    L.curve = next
    L.morph = 0
    L.kick()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // headline value changes re-tween the number
  React.useEffect(() => {
    const L = live.current
    if (L.value === value) return
    L.valueFrom = L.shownValue
    L.value = value
    L.valueT = 0
    L.kick()
  }, [value])

  // the render loop
  React.useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root || W < 2) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const L = live.current
    const lay = L.lay
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    canvas.width = Math.round(lay.W * dpr)
    canvas.height = Math.round(lay.H * dpr)
    canvas.style.width = `${lay.W}px`
    canvas.style.height = `${lay.H}px`
    const ff = getComputedStyle(root).fontFamily || "system-ui, sans-serif"

    L.curve = buildCurve(L.series, lay)
    L.from = null
    L.morph = 1
    if (reduce) { L.clock = T_REST + 0.01; L.started = true }
    const tLand = (frac: number) => T_DRAW0 + T_DRAW * inverseEase(frac)

    let visible = true
    let raf = 0
    let last = performance.now()

    const draw = (dt: number) => {
      const loopS = L.loop > 0 ? Math.max(6, L.loop) : 0
      const hovering = L.hover !== null
      if (L.started && !reduce) {
        const tl = loopS ? L.clock % loopS : L.clock
        const frozen = hovering && tl >= T_REST && (!loopS || tl < loopS - 2.2)
        if (!frozen) L.clock += dt
      }
      const t = loopS ? L.clock % loopS : L.clock
      const F = L.started ? frameAt(t, loopS) : frameAt(0, 0)
      if (reduce) F.breath = 0

      if (L.morph < 1) L.morph = reduce ? 1 : Math.min(1, L.morph + dt / T_MORPH)
      const mk = easeInOut(L.morph)
      const C = L.curve!
      const morphing = !!L.from && L.morph < 1
      const ys = morphing ? new Float32Array(C.ys.length) : C.ys
      if (morphing && L.from) for (let x = 0; x < ys.length; x++) ys[x] = L.from.ys[x] + (C.ys[x] - L.from.ys[x]) * mk
      const peakX = morphing && L.from ? L.from.peakX + (C.peakX - L.from.peakX) * mk : C.peakX
      const lo = morphing && L.from ? L.from.lo + (C.lo - L.from.lo) * mk : C.lo
      const hi = morphing && L.from ? L.from.hi + (C.hi - L.from.hi) * mk : C.hi

      const restX = peakX + 4
      const landed = t >= tLand((restX - lay.x0) / (lay.x1 - lay.x0)) && F.erase <= 0 && F.dotA > 0.99
      const wantHover = hovering && (landed || reduce)
      if (L.hover !== null) L.hoverX = reduce ? L.hover : L.hoverX + (L.hover - L.hoverX) * (1 - Math.exp(-dt * 14))
      L.hoverMix = reduce ? (wantHover ? 1 : 0) : L.hoverMix + ((wantHover ? 1 : 0) - L.hoverMix) * (1 - Math.exp(-dt * 10))

      // headline number
      if (L.valueT < 1) L.valueT = reduce ? 1 : Math.min(1, L.valueT + dt / 0.9)
      const target = L.valueFrom + (L.value - L.valueFrom) * easeOut(L.valueT)
      const shown = target * F.num
      L.shownValue = shown
      if (digitsRef.current) {
        const txt = shown.toLocaleString("en-US", { minimumFractionDigits: L.decimals, maximumFractionDigits: L.decimals })
        if (digitsRef.current.textContent !== txt) digitsRef.current.textContent = txt
      }
      if (numRef.current) {
        numRef.current.style.opacity = String(F.numA)
        numRef.current.style.transform = `translateY(${(F.numY * 6).toFixed(2)}px)`
        const blur = Math.abs(F.numY) * 6
        numRef.current.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : ""
      }
      if (arrowRef.current) {
        arrowRef.current.style.opacity = String(F.arrowA)
        arrowRef.current.style.transform = `scale(${Math.max(0, F.arrow).toFixed(3)})`
      }

      // canvas
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingQuality = "high"

      // soft sheen that drifts across the panel while it rests
      if (F.breath > 0.002) {
        const cx = -lay.W * 0.2 + F.sheen * lay.W * 1.4
        const g = ctx.createLinearGradient(cx - 160, 0, cx + 160, lay.H)
        g.addColorStop(0, "rgba(255,255,255,0)")
        g.addColorStop(0.5, `rgba(255,255,255,${(0.5 * F.breath).toFixed(3)})`)
        g.addColorStop(1, "rgba(255,255,255,0)")
        ctx.fillStyle = g
        ctx.fillRect(0, 0, lay.W, lay.H)
      }

      // grid + axis labels
      if (F.grid > 0.002) {
        const gw = lay.x1 - lay.x0
        const rows = 4
        ctx.lineWidth = 1
        for (let r = 0; r <= rows; r++) {
          const y = lay.top + ((lay.bottom - lay.top) * r) / rows
          const g = ctx.createLinearGradient(lay.x0, 0, lay.x1, 0)
          g.addColorStop(0, `rgba(${INK_RGB},0)`)
          g.addColorStop(0.12, `rgba(${INK_RGB},${(0.1 * F.grid).toFixed(3)})`)
          g.addColorStop(0.88, `rgba(${INK_RGB},${(0.1 * F.grid).toFixed(3)})`)
          g.addColorStop(1, `rgba(${INK_RGB},0)`)
          ctx.strokeStyle = g
          ctx.beginPath(); ctx.moveTo(lay.x0, y + 0.5); ctx.lineTo(lay.x1, y + 0.5); ctx.stroke()
        }
        const cols = Math.max(4, Math.round(gw / 64))
        for (let c = 0; c <= cols; c++) {
          const x = lay.x0 + (gw * c) / cols
          const edge = Math.min(c, cols - c) / (cols / 2)
          const g = ctx.createLinearGradient(0, lay.top, 0, lay.bottom)
          g.addColorStop(0, `rgba(${INK_RGB},0)`)
          g.addColorStop(1, `rgba(${INK_RGB},${(0.09 * F.grid * (0.35 + 0.65 * Math.min(1, edge * 1.6))).toFixed(3)})`)
          ctx.strokeStyle = g
          ctx.beginPath(); ctx.moveTo(x + 0.5, lay.top); ctx.lineTo(x + 0.5, lay.bottom); ctx.stroke()
        }
        const labs = L.labels
        if (labs && labs.length > 1) {
          ctx.font = `500 11px ${ff}`
          ctx.fillStyle = `rgba(${INK_RGB},${(0.62 * F.grid).toFixed(3)})`
          ctx.textBaseline = "alphabetic"
          const picks = Math.min(5, labs.length)
          for (let k = 0; k < picks; k++) {
            const idx = Math.round((k * (labs.length - 1)) / (picks - 1))
            const x = lay.x0 + (gw * idx) / (labs.length - 1)
            ctx.textAlign = k === 0 ? "left" : k === picks - 1 ? "right" : "center"
            ctx.fillText(labs[idx], x, lay.bottom + 24)
          }
        }
      }

      // area under the line + the line itself
      const x0 = lay.x0 - 20 + F.erase * (lay.x1 - lay.x0 + 40)
      const x1 = lay.x0 - 20 + F.draw * (lay.x1 - lay.x0 + 40)
      if (x1 - x0 > 0.5) {
        const a = Math.floor(x0)
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(x0, lay.bottom)
        ctx.lineTo(x0, curveY(ys, x0))
        for (let x = a + 1; x < x1; x++) ctx.lineTo(x, ys[x])
        ctx.lineTo(x1, curveY(ys, x1))
        ctx.lineTo(x1, lay.bottom)
        ctx.closePath()
        const ag = ctx.createLinearGradient(0, lay.top, 0, lay.bottom)
        ag.addColorStop(0, `rgba(${INK_RGB},0.16)`)
        ag.addColorStop(1, `rgba(${INK_RGB},0)`)
        ctx.fillStyle = ag
        ctx.fill()
        ctx.restore()

        const g = ctx.createLinearGradient(lay.x0 - 20, 0, lay.x1 + 20, 0)
        const head = 1 - smooth((F.draw - 0.85) / 0.15)
        const span = lay.x1 - lay.x0 + 40
        for (let i = 0; i <= 40; i++) {
          const x = lay.x0 - 20 + (i / 40) * span
          let al = 0.38 + 0.62 * Math.exp(-Math.pow(Math.abs(x - peakX) / (span * 0.34), 1.5))
          if (head > 0.001 && x <= x1 + 8) al = Math.max(al, head * Math.exp(-Math.max(0, x1 - x) / 90))
          if (F.erase > 0) al *= smooth((x - x0) / 60)
          g.addColorStop(i / 40, `rgba(${INK_RGB},${clamp01(al).toFixed(3)})`)
        }
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        const path = () => {
          ctx.beginPath()
          ctx.moveTo(x0, curveY(ys, x0))
          for (let x = a + 1; x < x1; x++) ctx.lineTo(x, ys[x])
          ctx.lineTo(x1, curveY(ys, x1))
        }
        ctx.strokeStyle = `rgba(${INK_RGB},0.10)`
        ctx.lineWidth = LINE_W * 3.2
        path(); ctx.stroke()
        ctx.strokeStyle = g
        ctx.lineWidth = LINE_W
        path(); ctx.stroke()
      }

      // dot: rides the drawing tip, rests on the peak, follows the pointer while hovering
      if (F.dotA > 0.001) {
        const baseX = Math.min(x1, restX)
        const dx = baseX + (L.hoverX - baseX) * L.hoverMix
        const dy = curveY(ys, dx)
        const sinceLand = t - tLand((restX - lay.x0) / (lay.x1 - lay.x0))
        const pulse = sinceLand > 0 && sinceLand < 1.1 && !reduce ? sinceLand / 1.1 : -1
        // hover guide
        if (L.hoverMix > 0.01) {
          ctx.strokeStyle = `rgba(${INK_RGB},${(0.18 * L.hoverMix).toFixed(3)})`
          ctx.lineWidth = 1
          ctx.setLineDash([3, 4])
          ctx.beginPath(); ctx.moveTo(dx + 0.5, lay.top - 6); ctx.lineTo(dx + 0.5, lay.bottom); ctx.stroke()
          ctx.setLineDash([])
        }
        ctx.save()
        ctx.globalAlpha = F.dotA
        ctx.translate(dx, dy)
        ctx.scale(F.dotS, F.dotS)
        const boost = pulse >= 0 ? Math.sin(Math.PI * Math.min(1, pulse * 1.6)) : 0
        const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 30)
        hg.addColorStop(0, `rgba(255,255,255,${Math.min(1, 0.95 + 0.05 * boost).toFixed(3)})`)
        hg.addColorStop(0.45, `rgba(255,255,255,${(0.55 + 0.3 * boost).toFixed(3)})`)
        hg.addColorStop(1, "rgba(255,255,255,0)")
        ctx.fillStyle = hg
        ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill()
        if (pulse >= 0) {
          const r = DOT_R + 26 * easeOut(pulse)
          ctx.strokeStyle = `rgba(${INK_RGB},${(0.5 * (1 - pulse) * (1 - pulse)).toFixed(3)})`
          ctx.lineWidth = 2 * (1 - pulse) + 0.6
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke()
        }
        ctx.shadowColor = "rgba(20,24,32,0.35)"
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 3
        const bg = ctx.createLinearGradient(0, -DOT_R, 0, DOT_R)
        bg.addColorStop(0, "#4b505a")
        bg.addColorStop(1, "#14161a")
        ctx.fillStyle = bg
        ctx.beginPath(); ctx.arc(0, 0, DOT_R, 0, Math.PI * 2); ctx.fill()
        ctx.shadowColor = "transparent"
        ctx.strokeStyle = "rgba(255,255,255,0.9)"
        ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(0, 0, DOT_R, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()

        const rd = readRef.current
        if (rd) {
          rd.style.opacity = L.hoverMix.toFixed(3)
          rd.style.transform = `translate(${dx.toFixed(1)}px, ${(dy - 20).toFixed(1)}px) translate(-50%, -100%) scale(${(0.92 + 0.08 * L.hoverMix).toFixed(3)})`
          if (L.hoverMix > 0.01) {
            const v = lo + ((lay.bottom - curveY(ys, dx)) / (lay.bottom - lay.top)) * (hi - lo)
            const txt = L.fmt ? L.fmt(v) : `${L.prefix}${Math.round(v).toLocaleString("en-US")}${L.suffix}`
            if (readValRef.current && readValRef.current.textContent !== txt) readValRef.current.textContent = txt
            const n = C.n
            const idx = Math.round(((Math.max(lay.x0, Math.min(lay.x1, dx)) - lay.x0) / (lay.x1 - lay.x0)) * (n - 1))
            const lab = L.labels?.[idx] ?? ""
            if (readLabRef.current && readLabRef.current.textContent !== lab) readLabRef.current.textContent = lab
            if (readLabRef.current) readLabRef.current.style.display = lab ? "" : "none"
          }
        }
      }
    }

    const busy = () => {
      if (!L.started) return false
      if (reduce) return L.morph < 1 || Math.abs(L.hoverMix - (L.hover !== null ? 1 : 0)) > 0.001
      return true
    }
    const tick = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
      last = now
      draw(dt)
      if (visible && !document.hidden && busy()) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }
    L.kick = kick
    draw(0)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) { L.started = true; kick() }
      else if (raf) { cancelAnimationFrame(raf); raf = 0 }
    })
    io.observe(root)
    const onVis = () => { if (!document.hidden) kick() }
    document.addEventListener("visibilitychange", onVis)
    return () => {
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      if (raf) cancelAnimationFrame(raf)
      L.kick = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H])

  // close the dropdown on outside press and Escape
  React.useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      const t = e.target as Node
      if (menuRef.current?.contains(t) || pillRef.current?.contains(t)) return
      setOpen(false)
    }
    const keyh = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); pillRef.current?.focus() } }
    window.addEventListener("pointerdown", down)
    window.addEventListener("keydown", keyh)
    return () => { window.removeEventListener("pointerdown", down); window.removeEventListener("keydown", keyh) }
  }, [open])

  const choose = (p: string) => {
    setOpen(false)
    if (p === current) return
    if (period === undefined) setInnerPeriod(p)
    onPeriodChange?.(p)
  }

  const onMove = (e: React.PointerEvent) => {
    const r = rootRef.current!.getBoundingClientRect()
    const x = e.clientX - r.left
    const L = live.current
    const nx = Math.max(lay.x0, Math.min(lay.x1, x))
    if (L.hover === null && L.hoverMix < 0.02) L.hoverX = nx
    L.hover = nx
    L.kick()
  }
  const onLeave = () => { live.current.hover = null; live.current.kick() }

  const trendColor = trend === "down" ? BAD : GOOD
  const finalDigits = value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  const hasMenu = periods.length >= 2
  const valueSize = lay.wide ? 56 : 52
  const textTop = lay.wide ? 0 : 0

  return (
    <div
      ref={rootRef}
      className={className}
      data-silver-peak-chart=""
      style={{
        position: "relative", width: "100%", height: H, overflow: "hidden", borderRadius: 28, fontFamily: font, color: INK,
        background: "linear-gradient(160deg, rgba(255,255,255,0.62), rgba(236,239,243,0.5))",
        border: "1px solid rgba(255,255,255,0.85)", boxShadow: "0 18px 44px rgba(20,24,32,0.12), inset 0 1px 0 rgba(255,255,255,0.95)",
        backdropFilter: "blur(18px) saturate(1.2)", WebkitBackdropFilter: "blur(18px) saturate(1.2)",
        userSelect: "none", WebkitUserSelect: "none", ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />

      {/* hover surface over the plot */}
      <div
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={onLeave}
        onPointerCancel={onLeave}
        style={{ position: "absolute", left: lay.x0 - 14, top: lay.top - 24, width: lay.x1 - lay.x0 + 28, height: lay.bottom - lay.top + 40, touchAction: "pan-y", cursor: "crosshair" }}
      />

      {updatedText && (
        <p style={{ position: "absolute", left: lay.pad, top: 26, margin: 0, fontSize: 12.5, fontWeight: 500, color: SOFT, lineHeight: 1, letterSpacing: "0.01em", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 7 }}>
          <i style={{ width: 7, height: 7, borderRadius: "50%", background: GOOD, display: "inline-block" }} />
          {updatedText}
        </p>
      )}

      {hasMenu && (
        <>
          <button
            ref={pillRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            style={{
              position: "absolute", right: lay.pad, top: 18, height: 34, borderRadius: 17, border: "1px solid rgba(20,24,32,0.1)", padding: "0 14px 0 16px",
              display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.75)", cursor: "pointer", color: INK, fontFamily: font, fontSize: 13, fontWeight: 500, outlineOffset: 2,
            }}
          >
            {current}
            <svg viewBox="0 0 12 7" aria-hidden style={{ width: 11, height: 7, overflow: "visible", transition: "transform .2s ease", transform: open ? "rotate(180deg)" : "none" }}>
              <path d="M0.8 0.8 L6 6 L11.2 0.8" fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div
            ref={menuRef}
            role="listbox"
            aria-label="Period"
            style={{
              position: "absolute", right: lay.pad, top: 58, minWidth: 140, padding: 6, borderRadius: 16, zIndex: 3,
              background: "rgba(250,251,252,0.92)", border: "1px solid rgba(20,24,32,0.1)", boxShadow: "0 18px 40px -12px rgba(20,24,32,0.3)",
              backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", transformOrigin: "top right",
              transition: "opacity .18s ease, transform .22s cubic-bezier(.2,.9,.3,1.2), visibility .22s",
              opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-6px) scale(0.96)", visibility: open ? "visible" : "hidden",
            }}
          >
            {periods.map((p) => (
              <button
                key={p}
                type="button"
                role="option"
                aria-selected={p === current}
                onClick={() => choose(p)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: 34, padding: "0 12px", border: 0, borderRadius: 10,
                  background: p === current ? "rgba(20,24,32,0.07)" : "transparent", cursor: "pointer", color: INK, fontFamily: font, fontSize: 13.5, textAlign: "left",
                }}
                onPointerEnter={(e) => { if (p !== current) e.currentTarget.style.background = "rgba(20,24,32,0.04)" }}
                onPointerLeave={(e) => { if (p !== current) e.currentTarget.style.background = "transparent" }}
              >
                {p}
                {p === current && (
                  <svg viewBox="0 0 12 9" aria-hidden style={{ width: 12, height: 9 }}>
                    <path d="M1 4.6 L4.4 8 L11 1" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {/* hover readout */}
      <div
        ref={readRef}
        aria-hidden
        style={{
          position: "absolute", left: 0, top: 0, opacity: 0, pointerEvents: "none", zIndex: 2, display: "flex", alignItems: "baseline", gap: 8, padding: "7px 12px", borderRadius: 12,
          background: "rgba(255,255,255,0.9)", border: "1px solid rgba(20,24,32,0.1)", boxShadow: "0 10px 24px -8px rgba(20,24,32,0.3)", whiteSpace: "nowrap",
        }}
      >
        <span ref={readValRef} style={{ fontSize: 14, fontWeight: 700, color: INK }} />
        <span ref={readLabRef} style={{ fontSize: 12, color: MUTED }} />
      </div>

      {/* headline block */}
      <div style={{ position: "absolute", left: lay.pad, top: lay.wide ? 78 : 62, width: lay.wide ? lay.leftW : lay.W - lay.pad * 2 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: MUTED, lineHeight: 1.2 }}>{title}</p>
        <div ref={numRef} style={{ opacity: 0, marginTop: 12 + textTop }}>
          <div style={{ position: "relative", display: "inline-block", fontSize: valueSize, fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1, whiteSpace: "nowrap" }}>
            {valuePrefix}
            <span style={{ position: "relative", display: "inline-block", fontVariantNumeric: "tabular-nums" }}>
              <span style={{ visibility: "hidden" }}>{finalDigits}</span>
              <span ref={digitsRef} style={{ position: "absolute", right: 0, top: 0 }}>{finalDigits}</span>
            </span>
            <span style={{ fontSize: valueSize * 0.62, marginLeft: 2, color: MUTED, fontWeight: 500 }}>{valueSuffix}</span>
            {trend !== "none" && (
              <svg
                ref={arrowRef}
                viewBox="0 0 8 8"
                aria-hidden
                style={{ position: "absolute", left: "100%", marginLeft: 8, top: 8, width: 14, height: 14, overflow: "visible", transformOrigin: "0% 100%", opacity: 0, rotate: trend === "down" ? "90deg" : undefined }}
              >
                <path d="M0.6 7.4 L7.2 0.8 M2 0.6 L7.4 0.6 L7.4 6" fill="none" stroke={trendColor} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>
        {caption && <p style={{ margin: "14px 0 0", fontSize: 13, color: SOFT, lineHeight: 1.3 }}>{caption}</p>}
      </div>
    </div>
  )
}

export default SilverPeakChart

