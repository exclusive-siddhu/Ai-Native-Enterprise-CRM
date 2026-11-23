"use client"

/**
 * LiquidNavWater: a decorative "liquid drop" active indicator for a VERTICAL sidebar nav.
 *
 * Vertical port of the Nimbus UI "Waterline" navbar (guglielmogiannattasio.it).
 * The drop stretches toward the item you pick, splits into droplets on long jumps, merges
 * back with a ripple, the cursor lifts a meniscus, every tap sends a wave, and each icon
 * plays its own little scene. Drawn by a tiny WebGL shader (paused when idle or off-screen);
 * without WebGL it falls back to a CSS pill. No dependencies besides React.
 *
 * It is purely visual. It owns no app state, it never touches your routes or handlers: it
 * only READS which link is active (a[aria-current="page"]) and listens to pointer events.
 * Render it as the LAST child of a `position: relative` nav that has the class `liquid-nav`.
 */

import * as React from "react"

export type LiquidScene = "pop" | "hop" | "spin" | "wave" | "drop" | "plane" | "none"

export type LiquidNavWaterProps = {
  /** selector (inside the parent nav) of the currently active link */
  activeSelector?: string
  /** "ink" = dark mercury drop (matches a dark active pill), "water" = clear light drop */
  variant?: "ink" | "water"
  /** icon scene played on tap, keyed by the link's href */
  scenes?: Record<string, LiquidScene>
  /** keep the surface gently moving at all times (uses more GPU) */
  ambient?: boolean
}

const DEFAULT_SCENES: Record<string, LiquidScene> = {
  "/dashboard": "hop",
  "/leads": "wave",
  "/customers": "pop",
  "/pipeline": "drop",
  "/interactions": "plane",
  "/followups": "pop",
  "/analytics": "hop",
  "/knowledge": "spin",
  "/agents": "spin",
  "/approvals": "wave",
}

const CSS = `
.liquid-nav{position:relative;scrollbar-width:none;-ms-overflow-style:none}
.liquid-nav::-webkit-scrollbar{display:none;width:0;height:0}
.liquid-nav:not([data-liquid-ready]) a[aria-current="page"]{background:rgba(255,255,255,0.45);box-shadow:inset 0 1px 1px rgba(255,255,255,.8),0 4px 12px rgba(0,0,0,.08)}
.liquid-water,.liquid-drop-fallback{position:absolute!important;left:0;top:0;margin:0!important;z-index:0;pointer-events:none}
.liquid-drop-fallback{border-radius:999px;background:rgba(255,255,255,0.45);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  border:1px solid rgba(255,255,255,.6);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.8),0 4px 12px -2px rgba(10,14,22,.12);
  transition:transform .5s cubic-bezier(.3,1.5,.5,1),opacity .25s}
.liquid-nav a[data-liquid-fx] svg{transform-origin:50% 100%;animation-fill-mode:both}
.liquid-nav a[data-liquid-fx="pop"] svg{animation:lqPop .5s cubic-bezier(.3,1.6,.5,1)}
.liquid-nav a[data-liquid-fx="hop"] svg{animation:lqHop .8s cubic-bezier(.3,1.4,.5,1)}
.liquid-nav a[data-liquid-fx="spin"] svg{animation:lqSpin 1s cubic-bezier(.2,.75,.25,1);transform-origin:50% 50%}
.liquid-nav a[data-liquid-fx="wave"] svg{animation:lqWave .9s ease-in-out;transform-origin:50% 92%}
.liquid-nav a[data-liquid-fx="drop"] svg{animation:lqDrop .95s cubic-bezier(.4,0,.3,1)}
.liquid-nav a[data-liquid-fx="plane"] svg{animation:lqPlane 1.15s cubic-bezier(.55,0,.3,1);transform-origin:50% 50%}
@keyframes lqPop{0%{transform:scale(.72)}60%{transform:scale(1.2)}100%{transform:none}}
@keyframes lqHop{0%{transform:none}30%{transform:translateY(-5px) scale(1.04,.96)}55%{transform:translateY(0) scale(1.12,.88)}75%{transform:translateY(-2px) scale(.98,1.04)}100%{transform:none}}
@keyframes lqSpin{0%{transform:perspective(80px) rotateY(0)}100%{transform:perspective(80px) rotateY(360deg)}}
@keyframes lqWave{0%{transform:none}20%{transform:rotate(-15deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(4deg)}100%{transform:none}}
@keyframes lqDrop{0%{transform:none}26%{transform:translateY(-8px) scale(.88,1.12)}46%{transform:translateY(2px) scale(1.3,.68)}62%{transform:translateY(-2px) scale(.92,1.08)}80%{transform:scale(1.04,.97)}100%{transform:none}}
@keyframes lqPlane{0%{transform:none}12%{transform:translate(-3px,2px) rotate(7deg)}42%{transform:translate(40px,-18px) rotate(-24deg) scale(.9);opacity:0}43%{transform:translate(-40px,12px) rotate(-12deg) scale(.9);opacity:0}58%{opacity:1}80%{transform:translate(3px,-1px) rotate(2deg)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.liquid-nav a[data-liquid-fx] svg{animation:none!important}.liquid-drop-fallback{transition:none}}
`

/* ---------- the water shader (blobs are horizontal capsules that travel along Y) ---------- */
const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uPill;uniform float uPillR;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform vec3 uMouse;
uniform float uInk;uniform float uAmb;uniform float uAlpha;uniform float uPillAmt;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.y/=sy;p.x=max(abs(p.x)-B.z,0.);return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),13.);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,min(uPillR,min(h.x,h.y)));}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1000.);
 w+=uAmb*(sin(p.y*.05+uTime*1.2)*.45+sin(p.y*.13-uTime*.85+p.x*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=pillD(p);float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.y*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.05*uInk);
 vec3 c=vec3(0.,.1,.25)*sh;float a=sh;
 float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.)*uPillAmt;
 c=mix(vec3(1.),irid,.5*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 vec3 dc;float da;float la;
 if(uInk>.5){
  vec3 base=mix(vec3(.055,.062,.078),vec3(.21,.23,.28),clamp(body*.7+(1.-th)*.4,0.,1.));
  da=dm*.97;dc=base*da;
  la=rim*.32;dc=vec3(.60,.66,.76)*la+dc*(1.-la);da=la+da*(1.-la);
  la=clamp(cres*.5,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
  la=smoothstep(.6,1.,cs)*.10*th*dm;dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
  la=clamp(dm*(spec*1.1+spec2*.6),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
  la=dm*smoothstep(-2.,0.,dd)*.28;dc=mix(vec3(1.),irid,.5)*la+dc*(1.-la);da=la+da*(1.-la);
 }else{
  vec3 tint=vec3(.80,.95,1.);
  da=dm*(.26+.14*body);dc=mix(tint,vec3(1.),body*.6);
  la=rim*.22;dc=vec3(0.,.42,.78)*la+dc*da*(1.-la);da=la+da*(1.-la);
  la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
  la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
  la=dm*smoothstep(-2.,0.,dd)*.4;dc=mix(vec3(1.),irid,.35)*la+dc*(1.-la);da=la+da*(1.-la);
 }
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a)*uAlpha;
}`

type Body = { y: number; v: number }
type Sat = { x: number; y: number; vx: number; vy: number; r: number; k: number }
type Rip = { x: number; y: number; age: number; amp: number }
type GLCtx = { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> }

function makeState() {
  return {
    a: { y: 0, v: 0 } as Body,
    b: { y: 0, v: 0 } as Body,
    sy: { s: 1, v: 0 },
    lead: 0 as 0 | 1,
    lagFrom: 0,
    sats: [] as Sat[],
    rips: [] as Rip[],
    t: { y: 0, cx: 0, q: 0, r: 18 },
    q: 0,
    alpha: 0,
    active: false,
    mouse: { x: 0, y: 0, s: 0, on: false },
    moving: false,
    split: false,
    ready: false,
    w: 0,
    h: 0,
    visible: true,
    reduce: false,
    raf: 0,
    last: 0,
    time: 0,
    glc: null as GLCtx | null,
  }
}

function initGL(canvas: HTMLCanvasElement): GLCtx | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false }) as WebGLRenderingContext | null
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const p = gl.createProgram()!
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(p, "a")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const u: Record<string, WebGLUniformLocation | null> = {}
  for (const n of ["uRes", "uDpr", "uTime", "uPill", "uPillR", "uBlob", "uSy", "uRip", "uMouse", "uInk", "uAmb", "uAlpha", "uPillAmt"]) {
    u[n] = gl.getUniformLocation(p, n)
  }
  return { gl, u }
}

export function LiquidNavWater({ activeSelector = 'a[aria-current="page"]', variant = "water", scenes, ambient = false }: LiquidNavWaterProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const dropRef = React.useRef<HTMLSpanElement>(null)
  const st = React.useRef(makeState())
  const [gl, setGl] = React.useState<"on" | "off">("on")
  const cfg = React.useRef({ variant, ambient, activeSelector, scenes: { ...DEFAULT_SCENES, ...scenes } })
  cfg.current = { variant, ambient, activeSelector, scenes: { ...DEFAULT_SCENES, ...scenes } }

  React.useEffect(() => {
    const cv = canvasRef.current
    const fallback = dropRef.current
    const nav = cv?.parentElement as HTMLElement | null
    if (!cv || !nav) return
    const s = st.current
    s.reduce = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    s.glc = initGL(cv)
    if (!s.glc) setGl("off")
    const lost = (e: Event) => { e.preventDefault(); s.glc = null; setGl("off") }
    cv.addEventListener("webglcontextlost", lost)

    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => { timers.delete(id); fn() }, ms)
      timers.add(id)
    }

    /* ---- drawing ---- */
    const draw = () => {
      const T = s.t
      const sep = Math.abs(s.a.y - s.b.y)
      const thin = Math.min(sep / (3 * T.r || 1), 1)
      if (s.glc) {
        const { gl: g, u } = s.glc
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight)
        g.uniform2f(u.uRes, s.w, s.h)
        g.uniform1f(u.uDpr, dpr)
        g.uniform1f(u.uTime, s.time)
        g.uniform4f(u.uPill, 0, 0, s.w, s.h)
        g.uniform1f(u.uPillR, 22)
        const blobs = new Float32Array(24)
        const sy = new Float32Array(6).fill(1)
        const head = s.lead === 0 ? s.a : s.b
        const tail = s.lead === 0 ? s.b : s.a
        blobs.set([T.cx, head.y, s.q * (1 - 0.25 * thin), T.r * (1 - 0.12 * thin), T.cx, tail.y, s.q * (1 - 0.8 * thin), T.r * (1 - 0.5 * thin)], 0)
        sy[0] = sy[1] = s.sy.s
        s.sats.slice(0, 4).forEach((d, i) => blobs.set([d.x, d.y, 0, d.r], 8 + i * 4))
        g.uniform4fv(u.uBlob, blobs)
        g.uniform1fv(u.uSy, sy)
        const rips = new Float32Array(24)
        s.rips.slice(-6).forEach((p, i) => rips.set([p.x, p.y, p.age, p.amp], i * 4))
        g.uniform4fv(u.uRip, rips)
        g.uniform3f(u.uMouse, s.mouse.x, s.mouse.y, s.mouse.s)
        g.uniform1f(u.uInk, cfg.current.variant === "ink" ? 1 : 0)
        g.uniform1f(u.uAmb, cfg.current.ambient && !s.reduce ? 1 : 0)
        g.uniform1f(u.uAlpha, s.alpha)
        g.uniform1f(u.uPillAmt, 0.45)
        g.clearColor(0, 0, 0, 0)
        g.clear(g.COLOR_BUFFER_BIT)
        g.drawArrays(g.TRIANGLES, 0, 3)
      } else if (fallback) {
        fallback.style.width = `${2 * (T.q + T.r)}px`
        fallback.style.height = `${2 * T.r}px`
        fallback.style.left = `${T.cx - (T.q + T.r)}px`
        fallback.style.transform = `translateY(${T.y - T.r}px)`
        fallback.style.opacity = s.active ? "1" : "0"
      }
    }

    /* ---- physics ---- */
    const step = (dt: number, now: number) => {
      const T = s.t
      s.time += dt
      s.q += (T.q - s.q) * Math.min(1, dt * 12)
      s.alpha += ((s.active ? 1 : 0) - s.alpha) * Math.min(1, dt * 10)
      const bodies = [s.a, s.b]
      let still = true
      if (s.reduce) {
        s.a.y = s.b.y = T.y; s.a.v = s.b.v = 0; s.sy.s = 1; s.sats = []
      } else {
        bodies.forEach((B, i) => {
          const lead = i === s.lead
          const k = lead ? 210 : 72
          const c = lead ? 25 : 13
          const f = !lead && now < s.lagFrom ? 0.08 : 1
          B.v += (k * (T.y - B.y) - c * B.v) * dt * f
          B.y += B.v * dt
          const lo = T.r + 2
          const hi = s.h - T.r - 2
          if (B.y < lo || B.y > hi) {
            s.sy.v -= Math.min(Math.abs(B.v), 900) * 0.0016
            B.y = Math.max(lo, Math.min(hi, B.y))
            B.v *= -0.25
          }
          if (Math.abs(T.y - B.y) > 0.3 || Math.abs(B.v) > 3) still = false
        })
        const L = bodies[s.lead]
        const syT = 1 + 0.12 * Math.min(Math.abs(L.v) / 1500, 1)
        s.sy.v += (280 * (syT - s.sy.s) - 9 * s.sy.v) * dt
        s.sy.s += s.sy.v * dt
        if (Math.abs(s.sy.s - 1) > 0.002 || Math.abs(s.sy.v) > 0.02) still = false
        // break the neck on long jumps: spawn droplets between head and tail
        const sep = Math.abs(s.a.y - s.b.y)
        if (!s.split && s.moving && sep > 2 * T.r + 46) {
          s.split = true
          const lo = bodies[1 - s.lead]
          const hi = bodies[s.lead]
          ;[0.3, 0.5, 0.72].forEach((t, j) => {
            s.sats.push({
              x: T.cx + (Math.random() - 0.5) * Math.max(T.q, 10) * 1.2,
              y: lo.y + (hi.y - lo.y) * t + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 60,
              vy: (lo.v + hi.v) * 0.45,
              r: 5 + Math.random() * 3 - j * 0.5,
              k: 70 + Math.random() * 90,
            })
          })
        }
        s.sats = s.sats.filter((d) => {
          d.vy += (d.k * (T.y - d.y) - 9 * d.vy) * dt
          d.vx += (90 * (T.cx - d.x) - 7 * d.vx) * dt
          d.x += d.vx * dt
          d.y += d.vy * dt
          d.x = Math.max(8 + d.r, Math.min(s.w - 8 - d.r, d.x))
          d.y = Math.max(d.r, Math.min(s.h - d.r, d.y))
          if (Math.abs(T.y - d.y) < T.r * 0.6 && Math.abs(T.cx - d.x) < T.q + T.r * 0.5) d.r -= dt * 26
          return d.r > 0.6
        })
        if (s.sats.length) still = false
      }
      if (s.moving && still) {
        s.moving = false
        if (s.split || !s.reduce) s.rips.push({ x: T.cx, y: T.y, age: 0, amp: s.split ? 1.2 : 0.7 })
      }
      s.rips.forEach((p) => (p.age += dt))
      s.rips = s.rips.filter((p) => p.age < 2.4)
      s.mouse.s += ((s.mouse.on ? 1 : 0) - s.mouse.s) * Math.min(1, dt * 7)
    }

    const loop = () => {
      if (s.raf) return
      s.last = performance.now()
      const tick = (now: number) => {
        const dt = Math.min((now - s.last) / 1000, 1 / 30)
        s.last = now
        step(dt, now)
        draw()
        const busy = s.moving || s.rips.length > 0 || s.sats.length > 0 || s.mouse.s > 0.01 || Math.abs(s.alpha - (s.active ? 1 : 0)) > 0.01
        const amb = cfg.current.ambient && !s.reduce
        s.raf = s.visible && (busy || amb) ? requestAnimationFrame(tick) : 0
      }
      s.raf = requestAnimationFrame(tick)
    }

    /* ---- layout ---- */
    const contentHeight = () => {
      let bottom = 0
      for (const el of Array.from(nav.children) as HTMLElement[]) {
        if (el === cv || el === fallback || el.tagName === "STYLE") continue
        bottom = Math.max(bottom, el.offsetTop + el.offsetHeight)
      }
      const pb = parseFloat(getComputedStyle(nav).paddingBottom) || 0
      return Math.max(nav.clientHeight, bottom + pb)
    }

    const measure = () => {
      const el = nav.querySelector(cfg.current.activeSelector) as HTMLElement | null
      const W = nav.clientWidth
      const Hh = contentHeight()
      if (Math.abs(W - s.w) > 0.5) s.ready = false
      s.w = W
      s.h = Hh
      const T = s.t
      s.active = !!el
      if (el) {
        T.r = el.offsetHeight / 2
        T.q = Math.max(0, el.offsetWidth / 2 - T.r)
        T.cx = el.offsetLeft + el.offsetWidth / 2
        const ny = el.offsetTop + el.offsetHeight / 2
        if (!s.ready || s.alpha < 0.02) {
          s.a.y = s.b.y = ny
          s.a.v = s.b.v = 0
          s.q = T.q
          s.alpha = 1
          s.ready = true
          T.y = ny
        } else if (Math.abs(ny - T.y) > 0.5) {
          s.lead = Math.abs(ny - s.a.y) <= Math.abs(ny - s.b.y) ? 0 : 1
          s.lagFrom = performance.now() + 70
          s.moving = true
          s.split = false
          T.y = ny
        }
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr)
        cv.height = Math.round(Hh * dpr)
        cv.style.width = `${W}px`
        cv.style.height = `${Hh}px`
      }
      nav.setAttribute("data-liquid-ready", "1")
      loop()
    }

    let pending = 0
    const schedule = () => {
      if (pending) return
      pending = requestAnimationFrame(() => { pending = 0; measure() })
    }

    measure()
    const ro = new ResizeObserver(schedule)
    ro.observe(nav)
    const mo = new MutationObserver(schedule)
    mo.observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current"] })
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) loop() })
    io.observe(nav)
    const vis = () => { s.visible = document.visibilityState === "visible"; if (s.visible) loop() }
    document.addEventListener("visibilitychange", vis)
    ;(document as any).fonts?.ready?.then(schedule)

    /* ---- interaction (pointer + click only; never touches the app) ---- */
    const local = (clientX: number, clientY: number) => {
      const r = nav.getBoundingClientRect()
      return { x: clientX - r.left - nav.clientLeft + nav.scrollLeft, y: clientY - r.top - nav.clientTop + nav.scrollTop }
    }
    const ripple = (x: number, y: number, amp: number) => {
      if (s.reduce) return
      s.rips.push({ x, y, age: 0, amp })
      loop()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const p = local(e.clientX, e.clientY)
      s.mouse.x = p.x; s.mouse.y = p.y; s.mouse.on = true
      loop()
    }
    const onLeave = () => { s.mouse.on = false; loop() }
    const onDown = (e: PointerEvent) => { const p = local(e.clientX, e.clientY); ripple(p.x, p.y, 0.8) }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null
      if (!a || !nav.contains(a) || s.reduce) return
      const name = cfg.current.scenes[a.getAttribute("href") || ""] ?? "pop"
      if (name === "none") return
      a.removeAttribute("data-liquid-fx")
      void a.getBoundingClientRect() // restart the animation if it was already playing
      a.setAttribute("data-liquid-fx", name)
      later(() => a.removeAttribute("data-liquid-fx"), 1300)
      const svg = a.querySelector("svg")
      if (svg) {
        const b = svg.getBoundingClientRect()
        const c = local(b.left + b.width / 2, b.top + b.height / 2)
        if (name === "drop") later(() => ripple(c.x, s.t.y, 1.4), 430)
        else if (name === "plane") ripple(c.x, c.y, 0.6)
      }
    }
    nav.addEventListener("pointermove", onMove)
    nav.addEventListener("pointerleave", onLeave)
    nav.addEventListener("pointerdown", onDown)
    nav.addEventListener("click", onClick)

    return () => {
      cv.removeEventListener("webglcontextlost", lost)
      nav.removeEventListener("pointermove", onMove)
      nav.removeEventListener("pointerleave", onLeave)
      nav.removeEventListener("pointerdown", onDown)
      nav.removeEventListener("click", onClick)
      document.removeEventListener("visibilitychange", vis)
      ro.disconnect(); mo.disconnect(); io.disconnect()
      cancelAnimationFrame(s.raf); cancelAnimationFrame(pending)
      s.raf = 0
      timers.forEach((id) => window.clearTimeout(id))
      nav.removeAttribute("data-liquid-ready")
    }
  }, [])

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <canvas ref={canvasRef} className="liquid-water" aria-hidden="true" style={{ display: gl === "on" ? "block" : "none" }} />
      <span ref={dropRef} className="liquid-drop-fallback" aria-hidden="true" style={{ display: gl === "off" ? "block" : "none" }} />
    </>
  )
}

export default LiquidNavWater
