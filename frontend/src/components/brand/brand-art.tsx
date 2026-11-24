// Decorative product-preview illustration for the login brand card. Static, no data, no logic.
export function BrandArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg" fill="none" style={{ overflow: "visible" }} aria-hidden="true" className={className}>
    <defs>
    <filter id="brandArtShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#141820" floodOpacity=".16"/></filter>
    <linearGradient id="brandArtDark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a3e46"/><stop offset="1" stopColor="#13151a"/></linearGradient>
    </defs>
    <circle cx="400" cy="190" r="190" stroke="#16181c" strokeOpacity=".10" strokeWidth="1.2"/>
    <circle cx="400" cy="190" r="260" stroke="#16181c" strokeOpacity=".07" strokeWidth="1.2" strokeDasharray="3 8"/>
    <g className="brand-art-cards" style={{ filter: "blur(6px)", opacity: 0.55, pointerEvents: "none" }}>
    <g filter="url(#brandArtShadow)">
    <rect x="170" y="8" width="420" height="172" rx="26" fill="#fff" fillOpacity=".86" stroke="#fff"/>
    </g>
    <circle cx="208" cy="46" r="19" fill="url(#brandArtDark)"/>
    <path d="M208 36l9 3.4v6.2c0 5.4-3.8 8.6-9 9.8-5.2-1.2-9-4.4-9-9.8v-6.2z M204 46l3 3 5.5-5.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <text x="238" y="43" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="15" fontWeight="700" fill="#16181c">Approval gate</text>
    <text x="238" y="61" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="12" fill="#6a707a">Awaiting human review</text>
    <rect x="190" y="80" width="380" height="1" fill="#16181c" fillOpacity=".08"/>
    <circle cx="208" cy="110" r="14" fill="#d9dde3"/>
    <rect x="232" y="102" width="170" height="8" rx="4" fill="#e1e4e9"/>
    <rect x="232" y="118" width="110" height="8" rx="4" fill="#eceef1"/>
    <rect x="408" y="136" width="86" height="30" rx="15" fill="#1c1f24"/>
    <text x="451" y="155.5" textAnchor="middle" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="12.5" fontWeight="600" fill="#fff">Approve</text>
    <rect x="502" y="136" width="68" height="30" rx="15" fill="#fff" stroke="#16181c" strokeOpacity=".2"/>
    <text x="536" y="155.5" textAnchor="middle" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="12.5" fontWeight="600" fill="#16181c">Reject</text>
    <g filter="url(#brandArtShadow)">
    <rect x="262" y="206" width="328" height="186" rx="26" fill="#fff" fillOpacity=".86" stroke="#fff"/>
    </g>
    <text x="290" y="238" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="15" fontWeight="700" fill="#16181c">Agent activity</text>
    <rect x="296" y="262" width="1.5" height="92" fill="#16181c" fillOpacity=".12"/>
    <circle cx="296.75" cy="262" r="6" fill="#16a37f"/><circle cx="296.75" cy="262" r="11" fill="#16a37f" fillOpacity=".16"/>
    <circle cx="296.75" cy="306" r="6" fill="#fff" stroke="#16181c" strokeOpacity=".5" strokeWidth="2"/>
    <circle cx="296.75" cy="350" r="6" fill="#fff" stroke="#16181c" strokeOpacity=".5" strokeWidth="2"/>
    <text x="318" y="266" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="13" fontWeight="500" fill="#2a2e35">Lead scored</text>
    <text x="318" y="310" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="13" fontWeight="500" fill="#2a2e35">Follow-up drafted</text>
    <text x="318" y="354" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="13" fontWeight="500" fill="#2a2e35">Sent for approval</text>
    <rect x="470" y="256" width="96" height="8" rx="4" fill="#e6e9ed"/>
    <rect x="470" y="300" width="70" height="8" rx="4" fill="#e6e9ed"/>
    <rect x="470" y="344" width="84" height="8" rx="4" fill="#e6e9ed"/>
    <g filter="url(#brandArtShadow)">
    <rect x="8" y="132" width="250" height="152" rx="26" fill="#fff" fillOpacity=".92" stroke="#fff"/>
    </g>
    <circle cx="66" cy="208" r="30" stroke="#e3e6ea" strokeWidth="9"/>
    <circle cx="66" cy="208" r="30" stroke="#1c1f24" strokeWidth="9" strokeLinecap="round" strokeDasharray="132 189" transform="rotate(-90 66 208)"/>
    <text x="66" y="212.5" textAnchor="middle" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="12" fontWeight="700" fill="#16181c">ML</text>
    <text x="118" y="190" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="15" fontWeight="700" fill="#16181c">Churn radar</text>
    <rect x="118" y="202" width="112" height="8" rx="4" fill="#e1e4e9"/>
    <rect x="118" y="218" width="80" height="8" rx="4" fill="#eceef1"/>
    <rect x="118" y="238" width="92" height="26" rx="13" fill="#16181c" fillOpacity=".06"/>
    <text x="164" y="255.5" textAnchor="middle" fontFamily="var(--font-ui), Inter, sans-serif" fontSize="11.5" fontWeight="500" fill="#2a2e35">Explainable</text>
    </g>
    </svg>
  )
}

export default BrandArt
