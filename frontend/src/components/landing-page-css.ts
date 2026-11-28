export const CSS = `
.lp{--ink:#16181c;--muted:#5a606a;--soft:#7a808a;position:relative;isolation:isolate;min-height:100vh;overflow-x:clip;font-family:var(--font-ui),"Space Grotesk",Inter,system-ui,sans-serif;color:var(--ink);padding:0 20px 40px}
.lp *{box-sizing:border-box}
:where(.lp) a{color:inherit;text-decoration:none}
.lp-blob{position:absolute;z-index:0;border-radius:50%;filter:blur(70px);pointer-events:none;opacity:.7}
.lp-b1{width:520px;height:520px;left:-120px;top:60px;background:radial-gradient(circle,#fff,rgba(255,255,255,0) 70%);animation:lpf 14s ease-in-out infinite}
.lp-b2{width:620px;height:620px;right:-160px;top:380px;background:radial-gradient(circle,rgba(205,211,220,.9),rgba(205,211,220,0) 70%);animation:lpf 18s ease-in-out -6s infinite}
.lp-b3{width:480px;height:480px;left:30%;top:1100px;background:radial-gradient(circle,#fff,rgba(255,255,255,0) 70%);animation:lpf 16s ease-in-out -3s infinite}
@keyframes lpf{50%{transform:translate3d(40px,-30px,0) scale(1.08)}}
.lp>*:not(.lp-blob){position:relative;z-index:1}

.lp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 18px;border-radius:999px;font-size:14px;font-weight:600;position:relative;overflow:hidden;transition:transform .25s cubic-bezier(.2,.9,.3,1.3),box-shadow .25s}
.lp-btn:hover{transform:translateY(-2px)}
.lp-btn:active{transform:translateY(0) scale(.97)}
.lp-btn:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.lp-lg{height:52px;padding:0 26px;font-size:15.5px}
.lp-dark{background:linear-gradient(180deg,#3a3f48,#14161a);color:#fff;box-shadow:0 10px 24px rgba(20,24,32,.3),inset 0 1px 0 rgba(255,255,255,.25)}
.lp-dark::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.35) 50%,transparent 65%);transform:translateX(-120%);transition:transform .7s}
.lp-dark:hover::after{transform:translateX(120%)}
.lp-dark span{transition:transform .25s}.lp-dark:hover span{transform:translateX(4px)}
.lp-glass,.lp-ghost{background:rgba(255,255,255,.6);border:1px solid rgba(255,255,255,.9);box-shadow:0 8px 20px rgba(20,24,32,.08),inset 0 1px 0 #fff;color:var(--ink)}
.lp-ghost{background:transparent;border-color:transparent;box-shadow:none}
.lp-ghost:hover{background:rgba(255,255,255,.6)}

.lp-hero{min-width:0;max-width:980px;margin:0 auto;text-align:center;padding:58px 0 52px}
.lp-brand-badge{display:inline-flex;align-items:center;gap:12px;height:46px;padding:0 22px 0 12px;border-radius:999px;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.95);box-shadow:0 12px 32px rgba(20,24,32,.08),inset 0 1px 0 #fff;backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);font-size:15px;font-weight:700;letter-spacing:-.015em;color:var(--ink);animation:lpup .8s .05s both}
.lp-brand-badge img{border-radius:8px;display:block;filter:drop-shadow(0 2px 6px rgba(0,0,0,.16))}
.lp-h1{margin:24px 0 0;font-size:clamp(44px,7.4vw,96px);line-height:1.02;letter-spacing:-.045em;font-weight:600;display:flex;flex-direction:column;align-items:center}
.lp-h1-top{display:block}
.lp-metallic-wrap{display:block;width:min(100%,720px);height:clamp(56px,9.5vw,118px);position:relative;margin:2px auto 0}
.lp-word{display:inline-block;white-space:nowrap}
.lp-l{display:inline-block;will-change:transform,opacity,filter}
.lp-load .lp-l{opacity:0}
.lp-scroll .lp-l{opacity:0}
.lp-sub{max-width:620px;margin:22px auto 0;font-size:clamp(16px,1.6vw,19px);line-height:1.55;color:var(--muted);animation:lpup .9s .5s both}
.lp-cta{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:32px;animation:lpup .9s .65s both}
@keyframes lpup{from{opacity:0;transform:translateY(20px)}}

.lp-stage{--mx:0;--my:0;position:relative;max-width:1060px;margin:10px auto 0;padding:10px 0 60px;animation:lpup 1s .8s both}
.lp-panel{border-radius:30px;padding:14px;background:linear-gradient(160deg,rgba(255,255,255,.7),rgba(236,239,243,.5));border:1px solid rgba(255,255,255,.9);box-shadow:0 40px 90px rgba(20,24,32,.16),inset 0 1px 0 #fff;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);transform:perspective(1400px) rotateX(calc(var(--my)*-3deg)) rotateY(calc(var(--mx)*4deg));transition:transform .25s ease-out}
.lp-bar{display:flex;align-items:center;gap:6px;padding:6px 10px 12px}
.lp-bar i{width:10px;height:10px;border-radius:50%;background:rgba(44,48,55,.18)}
.lp-bar span{margin-left:10px;font-size:12px;color:var(--soft)}
.lp-pgrid{display:grid;grid-template-columns:64px 1fr;gap:14px}
.lp-side{display:flex;flex-direction:column;gap:12px;padding:14px 0;align-items:center;border-radius:20px;background:rgba(255,255,255,.5)}
.lp-side b{width:30px;height:30px;border-radius:10px;background:rgba(44,48,55,.1)}
.lp-side b.on{background:#1c1f24}
.lp-main{display:flex;flex-direction:column;gap:14px;min-width:0}
.lp-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.lp-kpi{padding:16px 18px;border-radius:20px;background:rgba(255,255,255,.65);border:1px solid rgba(255,255,255,.9);animation:lpup .7s both}
.lp-kpi small{display:block;font-size:12.5px;color:var(--soft)}
.lp-kpi strong{display:block;margin-top:6px;font-size:clamp(20px,2.6vw,30px);letter-spacing:-.03em}
.lp-chart{position:relative;height:clamp(150px,22vw,230px);border-radius:20px;background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9);overflow:hidden}
.lp-chart svg{position:absolute;inset:16px 16px 0;width:calc(100% - 32px);height:calc(100% - 16px)}
.lp-line{stroke-dasharray:1;stroke-dashoffset:1;animation:lpdraw 2.2s 1.2s cubic-bezier(.65,0,.35,1) forwards}
.lp-area{opacity:0;animation:lpfade 1.4s 2s forwards}
@keyframes lpdraw{to{stroke-dashoffset:0}}
@keyframes lpfade{to{opacity:1}}
.lp-pulse{position:absolute;right:15px;top:calc(16px + (100% - 16px)*.1);width:12px;height:12px;border-radius:50%;background:#14161a;border:2px solid #fff;opacity:0;animation:lpfade .4s 3.3s forwards}
.lp-pulse::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid rgba(44,48,55,.5);animation:lpring 2s 3.4s infinite}
@keyframes lpring{to{transform:scale(3.2);opacity:0}}

.lp-card{border-radius:24px;padding:20px 22px;background:linear-gradient(160deg,rgba(255,255,255,.7),rgba(236,239,243,.52));border:1px solid rgba(255,255,255,.88);box-shadow:0 18px 44px rgba(20,24,32,.12),inset 0 1px 0 #fff;backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2)}
.lp-card small{display:block;font-size:12.5px;color:var(--soft);font-weight:500}
.lp-sat{position:absolute;z-index:3;transition:transform .3s ease-out;will-change:transform}
.lp-sat .lp-card{animation:lpbob 6s ease-in-out infinite}
@keyframes lpbob{50%{transform:translateY(-10px)}}
.lp-s1{left:-64px;top:54%;transform:translate(calc(var(--mx)*-26px),calc(var(--my)*-20px));width:150px}
.lp-s2{right:-30px;bottom:38px;transform:translate(calc(var(--mx)*30px),calc(var(--my)*22px));width:250px}
.lp-s2 .lp-card{animation-delay:-3s}
.lp-ring{position:relative;width:76px;height:76px;margin:10px 0 6px}
.lp-ring svg{width:100%;height:100%}
.lp-arc{stroke-dasharray:1;stroke-dashoffset:1;animation:lpdraw 1.6s 1.6s cubic-bezier(.65,0,.35,1) forwards;stroke-dashoffset:1}
.lp-arc{--t:.08}
@keyframes lparc{to{stroke-dashoffset:.08}}
.lp-arc{animation-name:lparc}
.lp-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:22px;letter-spacing:-.03em}
.lp-s1 em{font-style:normal;font-size:12.5px;font-weight:600;color:#0b6b57}
.lp-s2 p{margin:8px 0 12px;font-size:14px;line-height:1.45;color:var(--ink)}
.lp-chip{display:inline-flex;height:30px;align-items:center;padding:0 14px;border-radius:999px;background:#1c1f24;color:#fff;font-size:12.5px;font-weight:600}

.lp-sec{max-width:1180px;margin:0 auto;padding:56px 0}
.lp-h2{margin:0 0 34px;text-align:center;font-size:clamp(30px,4.4vw,52px);line-height:1.08;letter-spacing:-.04em;font-weight:600}
.lp-feats{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.lp-feat{height:100%;transition:transform .35s cubic-bezier(.2,.9,.3,1.2),box-shadow .35s}
.lp-feat:hover{transform:translateY(-8px);box-shadow:0 30px 60px rgba(20,24,32,.16),inset 0 1px 0 #fff}
.lp-ico{display:grid;place-items:center;width:46px;height:46px;border-radius:15px;background:linear-gradient(180deg,#3a3f48,#14161a);color:#fff;margin-bottom:18px}
.lp-ico svg{width:22px;height:22px}
.lp-feat h3{margin:0 0 8px;font-size:19px;letter-spacing:-.02em}
.lp-feat p{margin:0;font-size:14.5px;line-height:1.55;color:var(--muted)}
.lp-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:24px;text-align:center;padding:36px 24px}
.lp-stats strong{display:block;font-size:clamp(34px,4.6vw,56px);letter-spacing:-.04em;font-weight:600}
.lp-stats span{font-size:14px;color:var(--muted)}
.lp-final{text-align:center;padding:56px 24px}
.lp-final .lp-h2{margin-bottom:0}
.lp-foot{max-width:1180px;margin:0 auto;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:24px 8px 0;font-size:13px;color:var(--soft)}
.lp-foot a:hover{color:var(--ink)}

.lp-rv{opacity:0;transform:translateY(28px);filter:blur(6px);transition:opacity .8s cubic-bezier(.2,.8,.2,1),transform .8s cubic-bezier(.2,.8,.2,1),filter .8s}
.lp-rv.is-in{opacity:1;transform:none;filter:none}

@media (max-width:860px){
  .lp-s1{left:-8px;top:auto;bottom:-6px;width:150px}
  .lp-s2{right:-8px;bottom:-20px;width:200px;display:none}
  .lp-hero{padding-top:40px}
  .lp-pgrid{grid-template-columns:1fr}
  .lp-side{display:none}
}
@media (max-width:520px){
  .lp-kpis{grid-template-columns:1fr}
  .lp-brand-badge{height:42px;padding:0 16px 0 10px;font-size:13.5px}
  .lp-brand-badge img{width:24px;height:24px}
}
@media (prefers-reduced-motion:reduce){
  .lp *,.lp *::before,.lp *::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
  .lp-l{opacity:1!important;transform:none!important;filter:none!important}
  .lp-line{stroke-dashoffset:0}
  .lp-area,.lp-pulse{opacity:1}
  .lp-arc{stroke-dashoffset:.08}
  .lp-rv{opacity:1;transform:none;filter:none}
}
`
