// Decorative hero background: glows, a dot grid that fades in towards the right, concentric rings,
// two soft light beams and a small network of gold nodes. Pure SVG, no images, no JS.
const NODES: [number, number][] = [[1182, 214], [1296, 300], [1392, 196], [1352, 496], [1258, 590], [1404, 668]]
const LINKS: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [4, 5]]
const RINGS = [130, 210, 290, 375, 465, 560, 660]

export default function HeroArt() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
      viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMid slice">
      <defs>
        <radialGradient id="ha-crimson" cx="1240" cy="90" r="760" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8B1E3F" stopOpacity=".62" />
          <stop offset=".45" stopColor="#681B2D" stopOpacity=".26" />
          <stop offset="1" stopColor="#681B2D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ha-gold" cx="1320" cy="900" r="460" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#C6A15B" stopOpacity=".16" />
          <stop offset="1" stopColor="#C6A15B" stopOpacity="0" />
        </radialGradient>
        <pattern id="ha-dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.15" fill="#fff" fillOpacity=".2" />
        </pattern>
        <linearGradient id="ha-fade" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".85" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="ha-dots-mask"><rect width="1440" height="900" fill="url(#ha-fade)" /></mask>
        <linearGradient id="ha-beam" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".055" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="ha-node">
          <stop offset="0" stopColor="#E6C98C" stopOpacity=".45" />
          <stop offset="1" stopColor="#E6C98C" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#ha-crimson)" />
      <rect width="1440" height="900" fill="url(#ha-gold)" />
      <rect width="1440" height="900" fill="url(#ha-dots)" mask="url(#ha-dots-mask)" />

      <g fill="none" stroke="#fff" strokeOpacity=".055">
        {RINGS.map((r) => <circle key={r} cx="1090" cy="470" r={r} />)}
      </g>

      <polygon points="330,900 560,900 1240,0 1010,0" fill="url(#ha-beam)" />
      <polygon points="700,900 770,900 1450,0 1380,0" fill="url(#ha-beam)" />

      {/* gold node network: hidden on phones, where it would run behind the intro text */}
      <g className="max-sm:hidden">
        <g stroke="#C6A15B" strokeOpacity=".45" strokeWidth="1">
          {LINKS.map(([a, b]) => <line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />)}
        </g>
        {NODES.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="16" fill="url(#ha-node)" />
            <circle cx={x} cy={y} r={i % 2 ? 3.2 : 4.2} fill="#D9B56E" />
          </g>
        ))}
      </g>
    </svg>
  )
}
