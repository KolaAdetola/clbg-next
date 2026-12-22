import QRCode from 'qrcode'
import { fmtDate, applyLink, daysLeft } from './util'

const C = { navy: '#0B132B', deep: '#060B18', crimson: '#8B1E3F', dark: '#681B2D', off: '#F6F7FA', gold: '#C6A15B', muted: '#9AA3B5' }
export const FLIER_SIZES: Record<string, number[]> = { portrait: [1080, 1350], square: [1080, 1080], status: [1080, 1920] }
export const FLIER_THEMES: { key: ThemeKey; label: string }[] = [
  { key: 'navy', label: 'Navy' }, { key: 'crimson', label: 'Crimson' }, { key: 'light', label: 'Light' }, { key: 'gold', label: 'Gold frame' },
]
type ThemeKey = 'navy' | 'crimson' | 'light' | 'gold'

type Pill = { fill?: string; stroke?: string; text: string }
type Theme = {
  align: 'left' | 'center'
  pad: number
  header: 'mark' | 'band' | 'wordmark'
  markOnCrimson?: boolean
  bg: (ctx: any, W: number, H: number) => void
  tag: Pill; reminderTag: Pill
  title: string; muted: string; label: string; value: string
  offer: { style: 'box' | 'lines'; fill?: string; stroke?: string; label: string; value: string }
  cta: { fill: string; head: string; link: string; note: string }
  qrStroke?: string
  footer: string
}

/* ---------- small canvas helpers ---------- */
const font = (w: number, s: number) => `${w} ${Math.round(s)}px Inter, Arial, sans-serif`
function wrap(ctx: any, text: any, maxW: any) {
  const words = String(text).split(/\s+/), lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w } else line = t
  }
  if (line) lines.push(line)
  return lines
}
// wrap into at most maxLines, ending the last line with "..." if it had to be cut
function clamp(ctx: any, text: string, maxW: number, maxLines: number) {
  const l = wrap(ctx, text, maxW)
  if (l.length <= maxLines) return l
  const out = l.slice(0, maxLines)
  let last = out[maxLines - 1] + '...'
  while (ctx.measureText(last).width > maxW && last.includes(' ')) last = last.replace(/\s*\S+\.\.\.$/, '...')
  out[maxLines - 1] = last
  return out
}
// shorten a single line (such as a URL, which has no spaces to wrap at) to maxW with an ellipsis
function ellipsize(ctx: any, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '\u2026').width > maxW) t = t.slice(0, -1)
  return t + '\u2026'
}
function fit(ctx: any, text: any, maxW: any, maxLines: any, start: any, min: any, weight: any = 800) {
  for (let s = start; s >= min; s -= 2) {
    ctx.font = font(weight, s)
    const l = wrap(ctx, text, maxW)
    if (l.length <= maxLines) return { size: s, lines: l }
  }
  ctx.font = font(weight, min)
  return { size: min, lines: clamp(ctx, text, maxW, maxLines) }
}
function rr(ctx: any, x: any, y: any, w: any, h: any, r: any) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }
function rings(ctx: any, cx: number, cy: number, r0: number, step: number, n: number, color: string, alpha: number) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 2
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(cx, cy, r0 + i * step, 0, Math.PI * 2); ctx.stroke() }
  ctx.restore()
}
// text with manual letter spacing (canvas letterSpacing is not supported everywhere)
function spaced(ctx: any, text: string, x: number, y: number, gap: number, align: 'left' | 'center' = 'left') {
  const w = [...text].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + gap * (text.length - 1)
  let cx = align === 'center' ? x - w / 2 : x
  const prev = ctx.textAlign; ctx.textAlign = 'left'
  for (const ch of text) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + gap }
  ctx.textAlign = prev
}

/* ---------- themes (matching the four approved designs) ---------- */
const THEMES: Record<ThemeKey, Theme> = {
  navy: {
    align: 'left', pad: 80, header: 'mark',
    bg: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.navy); g.addColorStop(1, C.deep)
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = C.crimson; ctx.fillRect(0, 0, 18, H)
      rings(ctx, W - 120, 140, 120, 70, 6, '#fff', 0.07)
    },
    tag: { fill: C.crimson, text: '#fff' }, reminderTag: { fill: C.gold, text: C.deep },
    title: '#fff', muted: C.muted, label: C.muted, value: '#fff',
    offer: { style: 'box', fill: 'rgba(198,161,91,0.10)', stroke: C.gold, label: C.gold, value: '#fff' },
    cta: { fill: C.crimson, head: '#fff', link: '#F3D9E0', note: 'rgba(255,255,255,.85)' },
    footer: C.muted,
  },
  crimson: {
    align: 'left', pad: 80, header: 'mark', markOnCrimson: true,
    bg: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#A2244C'); g.addColorStop(1, '#6A1A2F')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      const r = ctx.createRadialGradient(W, 0, 0, W, 0, W); r.addColorStop(0, 'rgba(255,255,255,.08)'); r.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = r; ctx.fillRect(0, 0, W, H)
      rings(ctx, W * 0.3, H * 0.9, 160, 90, 7, '#fff', 0.06)
    },
    tag: { fill: '#fff', text: C.crimson }, reminderTag: { fill: C.gold, text: C.deep },
    title: '#fff', muted: 'rgba(255,255,255,.74)', label: 'rgba(255,255,255,.72)', value: '#fff',
    offer: { style: 'box', fill: C.navy, label: C.gold, value: '#fff' },
    cta: { fill: C.navy, head: '#fff', link: C.gold, note: 'rgba(255,255,255,.8)' },
    footer: 'rgba(255,255,255,.74)',
  },
  light: {
    align: 'left', pad: 80, header: 'band',
    bg: (ctx, W, H) => {
      ctx.fillStyle = C.off; ctx.fillRect(0, 0, W, H)
      rings(ctx, W - 40, H * 0.78, 120, 80, 7, C.navy, 0.045)
      ctx.fillStyle = C.navy; ctx.fillRect(0, 0, W, 150)
      ctx.fillStyle = C.crimson; ctx.fillRect(0, 150, W, 6)
      ctx.fillStyle = C.gold; ctx.fillRect(0, 150, 150, 6)
    },
    tag: { fill: C.crimson, text: '#fff' }, reminderTag: { fill: C.gold, text: C.deep },
    title: C.navy, muted: '#667085', label: C.crimson, value: C.navy,
    offer: { style: 'box', fill: '#FCF8EE', stroke: '#E9D9AE', label: '#8A6A24', value: '#2B2210' },
    cta: { fill: C.navy, head: '#fff', link: C.gold, note: 'rgba(255,255,255,.8)' },
    qrStroke: '#E4E7EE',
    footer: '#667085',
  },
  gold: {
    align: 'center', pad: 110, header: 'wordmark',
    bg: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2A1024'); g.addColorStop(0.55, C.navy); g.addColorStop(1, C.deep)
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.strokeRect(24, 24, W - 48, H - 48)
      ctx.save(); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5; ctx.strokeRect(40, 40, W - 80, H - 80); ctx.restore()
    },
    tag: { stroke: C.gold, text: C.gold }, reminderTag: { fill: C.gold, text: C.deep },
    title: '#fff', muted: C.muted, label: C.gold, value: '#fff',
    offer: { style: 'lines', stroke: 'rgba(198,161,91,.75)', label: C.gold, value: '#fff' },
    cta: { fill: C.gold, head: C.navy, link: '#2B2210', note: 'rgba(11,19,43,.72)' },
    footer: C.muted,
  },
}

/* ---------- brand mark and QR ---------- */
// public/logo.png, loaded once; null when the file is absent or fails to load
let logoP: Promise<HTMLImageElement | null> | null = null
const loadLogo = () => logoP ??= !process.env.NEXT_PUBLIC_HAS_LOGO ? Promise.resolve(null) : new Promise((res) => {
  const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = '/logo.png'
})

// Small brand mark in an s x s box: the logo if there is one, else the "CL" square
function drawMark(ctx: any, logo: HTMLImageElement | null, x: number, y: number, s: number, onCrimson = false) {
  if (logo) {
    const k = Math.min(s / logo.naturalWidth, s / logo.naturalHeight), w = logo.naturalWidth * k, h = logo.naturalHeight * k
    ctx.drawImage(logo, x + (s - w) / 2, y + (s - h) / 2, w, h)
    return
  }
  if (onCrimson) ctx.fillStyle = '#fff'
  else { const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#A12448'); g.addColorStop(1, C.dark); ctx.fillStyle = g }
  rr(ctx, x, y, s, s, s * 0.26); ctx.fill()
  ctx.fillStyle = onCrimson ? C.crimson : '#fff'; ctx.font = font(800, s * 0.37)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CL', x + s / 2, y + s / 2 + 1)
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
}

// QR code for `text` inside a white rounded square of side `size`, with a quiet zone of ~4 modules
function drawQR(ctx: any, text: string, x: number, y: number, size: number, stroke?: string) {
  ctx.fillStyle = '#fff'; rr(ctx, x, y, size, size, Math.round(size * 0.1)); ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; rr(ctx, x, y, size, size, Math.round(size * 0.1)); ctx.stroke() }
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size
  const cell = size / (n + 8), ox = x + cell * 4, oy = y + cell * 4
  ctx.fillStyle = C.navy
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.modules.get(r, c)) continue
    const x0 = Math.round(ox + c * cell), y0 = Math.round(oy + r * cell)
    ctx.fillRect(x0, y0, Math.round(ox + (c + 1) * cell) - x0, Math.round(oy + (r + 1) * cell) - y0)
  }
}

/* ---------- layout ---------- */
type Block = { h: number; draw: (y: number) => void }

export async function drawFlier(canvas: any, o: any, sizeKey: any = 'portrait', mode: any = 'new', themeKey: ThemeKey = 'navy') {
  try { await document.fonts.load('800 40px Inter'); await document.fonts.load('500 24px Inter') } catch {}
  const logo = await loadLogo()
  const T = THEMES[themeKey] || THEMES.navy
  const [W, H] = FLIER_SIZES[sizeKey] || FLIER_SIZES.portrait
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const tall = H > 1500, square = H <= W
  const P = T.pad, CW = W - P * 2, center = T.align === 'center'
  const X = center ? W / 2 : P
  ctx.textBaseline = 'alphabetic'

  T.bg(ctx, W, H)

  // header
  if (T.header === 'wordmark') {
    const hy = tall ? 130 : 112
    ctx.fillStyle = '#fff'; ctx.font = font(800, 40); spaced(ctx, 'CLBG', W / 2, hy, 14, 'center')
    ctx.fillStyle = C.gold; ctx.font = font(700, 19); spaced(ctx, 'COLLECTIVE LABS BUILDERS GROUP', W / 2, hy + 38, 4.5, 'center')
  } else {
    const top = T.header === 'band' ? 43 : 70
    drawMark(ctx, logo, P, top, 64, T.markOnCrimson)
    ctx.fillStyle = '#fff'; ctx.font = font(800, 36); ctx.fillText('CLBG', P + 84, top + 32)
    ctx.fillStyle = T.header === 'band' ? '#AEB7CD' : T.muted; ctx.font = font(500, 21); ctx.fillText('Collective Labs Builders Group', P + 84, top + 60)
  }

  // footer and call to action, anchored to the bottom
  const footY = T.header === 'wordmark' ? H - 66 : H - 48
  ctx.fillStyle = T.footer; ctx.font = font(500, 21); ctx.textAlign = center ? 'center' : 'left'
  ctx.fillText('Nile University of Nigeria  |  Share with a friend who is building', X, footY)
  ctx.textAlign = 'left'
  const q = square ? 176 : 210
  const ctaTop = footY - 50 - q
  const ctaW = CW - q - 22
  ctx.fillStyle = T.cta.fill; rr(ctx, P, ctaTop, ctaW, q, 22); ctx.fill()
  const link = applyLink(o)
  ctx.fillStyle = T.cta.head; ctx.font = font(800, square ? 40 : 46); ctx.fillText('APPLY NOW', P + 36, ctaTop + (square ? 62 : 72))
  // printed link: shrink to fit, then shorten with an ellipsis; the QR code always carries the full link
  const shown = link.replace(/^https?:\/\//, ''), linkW = ctaW - 72
  let ls = 30
  for (; ls > 22; ls -= 2) { ctx.font = font(600, ls); if (ctx.measureText(shown).width <= linkW) break }
  ctx.font = font(600, ls); ctx.fillStyle = T.cta.link; ctx.fillText(ellipsize(ctx, shown, linkW), P + 36, ctaTop + (square ? 104 : 118))
  ctx.font = font(500, 20); ctx.fillStyle = T.cta.note; ctx.fillText('Scan the code or open the link', P + 36, ctaTop + q - 30)
  drawQR(ctx, link, P + ctaW + 22, ctaTop, q, T.qrStroke)

  // content, top-down; shrinks until it fits above the call to action
  const contentTop = T.header === 'band' ? (tall ? 270 : 225) : T.header === 'wordmark' ? (tall ? 330 : 255) : (tall ? 320 : 250)
  const room = ctaTop - 56 - contentTop
  const left = daysLeft(o.deadline)
  const tagText = mode === 'reminder' ? (left <= 0 ? 'CLOSES TODAY' : left === 1 ? 'CLOSES TOMORROW' : `${left} DAYS LEFT`) : (o.type || 'Opportunity').toUpperCase()
  const pill = mode === 'reminder' ? T.reminderTag : T.tag
  const rows: [string, string][] = [['DEADLINE', fmtDate(o.deadline, { weekday: 'long' })]]
  if (o.eligibility) rows.push(['WHO CAN APPLY', o.eligibility])

  const build = (s: number, keepOrg: boolean, keepRows: number) => {
    const blocks: Block[] = []
    const align = (yy: number, text: string) => { ctx.textAlign = center ? 'center' : 'left'; ctx.fillText(text, X, yy); ctx.textAlign = 'left' }
    // tag pill
    ctx.font = font(700, 25 * s)
    const tw = ctx.measureText(tagText).width + 48 * s, th = 52 * s
    blocks.push({ h: th, draw: (y) => {
      const px = center ? W / 2 - tw / 2 : P
      rr(ctx, px, y, tw, th, th / 2)
      if (pill.fill) { ctx.fillStyle = pill.fill; ctx.fill() }
      if (pill.stroke) { ctx.strokeStyle = pill.stroke; ctx.lineWidth = 2.5; ctx.stroke() }
      ctx.fillStyle = pill.text; ctx.font = font(700, 25 * s); ctx.textAlign = 'center'; ctx.fillText(tagText, px + tw / 2, y + th / 2 + 9 * s); ctx.textAlign = 'left'
    } })
    // title
    const t = fit(ctx, o.title || 'Untitled', CW, tall ? 4 : 3, Math.round((tall ? 96 : 88) * s), Math.round(46 * s))
    const lh = t.size * 1.1
    blocks.push({ h: 30 * s + t.lines.length * lh, draw: (y) => {
      ctx.fillStyle = T.title; ctx.font = font(800, t.size)
      t.lines.forEach((l, i) => align(y + 30 * s + t.size * 0.9 + i * lh, l))
    } })
    if (o.organiser && keepOrg) {
      ctx.font = font(500, 30 * s)
      const org = clamp(ctx, 'by ' + o.organiser, CW, 1)[0]
      blocks.push({ h: 66 * s, draw: (y) => { ctx.fillStyle = T.muted; ctx.font = font(500, 30 * s); align(y + 54 * s, org) } })
    }
    // offer
    if (o.offer) {
      ctx.font = font(700, 40 * s)
      const ol = clamp(ctx, o.offer, CW - 72 * s, 2)
      const inner = 22 * s + 14 * s + ol.length * 50 * s
      if (T.offer.style === 'box') {
        const bh = inner + 62 * s
        blocks.push({ h: 44 * s + bh, draw: (y) => {
          const by = y + 44 * s
          rr(ctx, P, by, CW, bh, 20)
          if (T.offer.fill) { ctx.fillStyle = T.offer.fill; ctx.fill() }
          if (T.offer.stroke) { ctx.strokeStyle = T.offer.stroke; ctx.lineWidth = 2; ctx.stroke() }
          ctx.fillStyle = T.offer.label; ctx.font = font(700, 21 * s); ctx.fillText('WHAT WINNING IS WORTH', P + 36 * s, by + 50 * s)
          ctx.fillStyle = T.offer.value; ctx.font = font(700, 40 * s)
          ol.forEach((l, i) => ctx.fillText(l, P + 36 * s, by + 102 * s + i * 50 * s))
        } })
      } else {
        const bh = inner + 70 * s
        blocks.push({ h: 44 * s + bh, draw: (y) => {
          const by = y + 44 * s
          ctx.fillStyle = T.offer.stroke!; ctx.fillRect(P, by, CW, 2); ctx.fillRect(P, by + bh, CW, 2)
          ctx.fillStyle = T.offer.label; ctx.font = font(700, 21 * s); spaced(ctx, 'WHAT WINNING IS WORTH', W / 2, by + 52 * s, 2, 'center')
          ctx.fillStyle = T.offer.value; ctx.font = font(700, 40 * s)
          ol.forEach((l, i) => align(by + 104 * s + i * 50 * s, l))
        } })
      }
    }
    // detail rows
    rows.slice(0, keepRows).forEach(([k, v], idx) => {
      ctx.font = font(500, 34 * s)
      const vl = clamp(ctx, v, CW, 2)
      blocks.push({ h: (idx ? 50 : 48) * s + 30 * s + vl.length * 44 * s, draw: (y) => {
        const ly = y + (idx ? 50 : 48) * s + 22 * s
        ctx.fillStyle = T.label; ctx.font = font(700, 21 * s)
        if (center) spaced(ctx, k, W / 2, ly, 2, 'center'); else spaced(ctx, k, P, ly, 1.5)
        ctx.fillStyle = T.value; ctx.font = font(500, 34 * s)
        vl.forEach((l, i) => align(ly + 46 * s + i * 44 * s, l))
      } })
    })
    return blocks
  }

  // try full content at shrinking scales; then drop the organiser, then the eligibility row
  let blocks: Block[] = []
  outer: for (const [keepOrg, keepRows] of [[true, rows.length], [false, rows.length], [false, 1]] as [boolean, number][]) {
    for (let s = 1; s >= 0.66; s -= 0.04) {
      blocks = build(s, keepOrg, keepRows)
      if (blocks.reduce((a, b) => a + b.h, 0) <= room) break outer
    }
  }
  let y = contentTop
  for (const b of blocks) { b.draw(y); y += b.h }
}
