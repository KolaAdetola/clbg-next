import QRCode from 'qrcode'
import { fmtDate, oppLink, wholeDaysLeft, TZ } from './util'

const C = { navy: '#0B132B', deep: '#060B18', crimson: '#8B1E3F', gold: '#C6A15B' }
export const FLIER_SIZES: Record<string, number[]> = { portrait: [1080, 1350], square: [1080, 1080], status: [1080, 1920] }
type ThemeKey = 'navy' | 'crimson' | 'light' | 'gold'
export const FLIER_THEMES: { key: ThemeKey; label: string }[] = [
  { key: 'navy', label: 'Navy' }, { key: 'crimson', label: 'Crimson' }, { key: 'light', label: 'Light' }, { key: 'gold', label: 'Gold frame' },
]
const THEMES = {
  navy: { bg: C.navy, ink: '#fff', soft: '#AEB7CD', accent: C.gold, rule: 'rgba(255,255,255,.22)', foot: '#fff', footInk: C.navy, footSoft: '#5d6472', frame: false },
  crimson: { bg: '#7C1937', ink: '#fff', soft: '#F1CDD7', accent: '#F2D59A', rule: 'rgba(255,255,255,.28)', foot: C.navy, footInk: '#fff', footSoft: '#AEB7CD', frame: false },
  light: { bg: '#FFFFFF', ink: C.navy, soft: '#5d6472', accent: C.crimson, rule: '#D9DDE6', foot: C.navy, footInk: '#fff', footSoft: '#AEB7CD', frame: false },
  gold: { bg: C.deep, ink: '#fff', soft: '#AEB7CD', accent: C.gold, rule: 'rgba(198,161,91,.55)', foot: C.gold, footInk: C.navy, footSoft: '#3b3420', frame: true },
}

/* ---------- small canvas helpers ---------- */
const head = (w: number, s: number) => `${w} ${Math.round(s)}px Manrope, Inter, Arial, sans-serif`
const body = (w: number, s: number) => `${w} ${Math.round(s)}px Inter, Arial, sans-serif`
function wrap(ctx: any, text: string, maxW: number) {
  const out: string[] = []
  let line = ''
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (ctx.measureText(next).width > maxW && line) { out.push(line); line = word } else line = next
  }
  if (line) out.push(line)
  return out
}
// largest size at which the whole text fits in maxLines, so wording is never cut off
function fit(ctx: any, text: string, maxW: number, maxLines: number, max: number, font: (s: number) => string) {
  let size = max, lines: string[] = []
  for (; size > 12; size -= 2) {
    ctx.font = font(size); lines = wrap(ctx, text, maxW)
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) break
  }
  return { size, lines }
}
// the printed link only: the QR code always carries the full address
function ellipsize(ctx: any, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '\u2026').width > maxW) t = t.slice(0, -1)
  return t + '\u2026'
}

/* ---------- brand mark and QR ---------- */
// public/logo.png, loaded once; null when the file is absent or fails to load
let logoP: Promise<HTMLImageElement | null> | null = null
const loadLogo = () => logoP ??= !process.env.NEXT_PUBLIC_HAS_LOGO ? Promise.resolve(null) : new Promise((res) => {
  const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = '/logo.png'
})

function drawMark(ctx: any, logo: HTMLImageElement | null, x: number, y: number, s: number) {
  if (logo) {
    const k = Math.min(s / logo.naturalWidth, s / logo.naturalHeight), w = logo.naturalWidth * k, h = logo.naturalHeight * k
    ctx.drawImage(logo, x + (s - w) / 2, y + (s - h) / 2, w, h)
    return
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, s, s, s * 0.26) : ctx.rect(x, y, s, s); ctx.fill()
  ctx.fillStyle = C.crimson; ctx.font = head(800, s * 0.37)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CL', x + s / 2, y + s / 2 + 1)
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
}

// white square with a quiet zone of 2 modules on a light or contrasting footer
function drawQR(ctx: any, text: string, x: number, y: number, size: number) {
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size)
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size, cell = size / (n + 4)
  ctx.fillStyle = C.navy
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.modules.get(r, c)) continue
    ctx.fillRect(Math.floor(x + (c + 2) * cell), Math.floor(y + (r + 2) * cell), Math.ceil(cell), Math.ceil(cell))
  }
}

/* ---------- layout ---------- */
type Block = { h: number; draw: (y: number) => void }

// `o.preview` is set by the post form, where the deadline and link may still be empty
export async function drawFlier(canvas: any, o: any, sizeKey: any = 'portrait', mode: any = 'new', themeKey: ThemeKey = 'navy') {
  try { await Promise.all(['800 40px Manrope', '600 24px Inter', '500 24px Inter'].map((f) => document.fonts.load(f))) } catch {}
  const logo = await loadLogo()
  const T = THEMES[themeKey] || THEMES.navy
  const [W, H] = FLIER_SIZES[sizeKey] || FLIER_SIZES.portrait
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const P = 80, CW = W - P * 2, square = H <= W, tall = H > 1500
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H)
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'

  const top = tall ? 120 : square ? 56 : 68
  drawMark(ctx, logo, P, top, 68)
  ctx.fillStyle = T.ink; ctx.font = head(800, 34); ctx.fillText('Collective Labs', P + 86, top + 31)
  ctx.fillStyle = T.soft; ctx.font = body(500, 21); ctx.fillText('Opportunities', P + 86, top + 60)
  ctx.textAlign = 'right'; ctx.fillStyle = T.accent; ctx.font = head(700, 28); ctx.fillText(o.type || 'Opportunity', W - P, top + 44); ctx.textAlign = 'left'

  const hasDate = !!o.deadline
  // the QR code and the printed address open the listing page, where students can apply or ask Collective Labs for help.
  // A post-form preview of an opportunity not yet saved has no page yet.
  const link = o.id ? oppLink(o.id) : 'Your listing link'
  const date = (opts: Intl.DateTimeFormatOptions) => new Date(o.deadline).toLocaleDateString('en-GB', { timeZone: TZ, ...opts })
  const left = hasDate ? wholeDaysLeft(o.deadline) : 0
  const reminder = mode === 'reminder' && hasDate

  const footH = tall ? 330 : square ? 232 : 268, footY = H - footH

  const build = (k: number, keepOrg: boolean, keepElig: boolean) => {
    const blocks: Block[] = []
    const title = fit(ctx, o.title || 'Untitled', CW, tall ? 4 : square ? 2 : 3, (tall ? 108 : square ? 78 : 92) * k, (s) => head(800, s))
    blocks.push({ h: title.lines.length * title.size * 1.08, draw: (y) => {
      ctx.fillStyle = T.ink; ctx.font = head(800, title.size)
      title.lines.forEach((l, i) => ctx.fillText(l, P, y + title.size * 0.88 + i * title.size * 1.08))
    } })
    if (o.organiser && keepOrg) blocks.push({ h: 58 * k, draw: (y) => {
      ctx.fillStyle = T.soft; ctx.font = body(500, 30 * k); ctx.fillText(ellipsize(ctx, 'by ' + o.organiser, CW), P, y + 44 * k)
    } })
    if (o.offer) {
      const f = fit(ctx, o.offer, CW, tall ? 6 : square ? 3 : 4, (tall ? 48 : 40) * k, (s) => body(600, s))
      blocks.push({ h: f.lines.length * f.size * 1.32 + 100 * k, draw: (y) => {
        ctx.fillStyle = T.rule; ctx.fillRect(P, y + 28 * k, CW, 2)
        ctx.fillStyle = T.accent; ctx.font = body(600, 24 * k); ctx.fillText('What you get', P, y + 72 * k)
        ctx.fillStyle = T.ink; ctx.font = body(600, f.size)
        f.lines.forEach((l, i) => ctx.fillText(l, P, y + 80 * k + f.size * 1.05 + i * f.size * 1.32))
      } })
    }
    const big = (tall ? 190 : square ? 122 : 160) * k
    blocks.push({ h: big + 112 * k, draw: (y) => {
      ctx.fillStyle = T.rule; ctx.fillRect(P, y + 22 * k, CW, 2)
      ctx.fillStyle = T.accent; ctx.font = body(600, 24 * k); ctx.fillText(reminder ? 'Reminder' : 'Apply before', P, y + 68 * k)
      const main = !hasDate ? 'Add date' : !reminder ? date({ day: 'numeric', month: 'short' }) : left < 0 ? 'Closed' : left === 0 ? 'Today' : String(left)
      const base = y + 72 * k + big * 0.88
      ctx.fillStyle = T.ink; ctx.font = head(800, big); ctx.fillText(main, P - 4, base)
      const mw = ctx.measureText(main).width
      const side = !hasDate ? [] : reminder
        ? [left > 0 ? (left === 1 ? 'day left' : 'days left') : '', date({ weekday: 'long', day: 'numeric', month: 'short' })].filter(Boolean)
        : [date({ weekday: 'long' }), date({ year: 'numeric' })]
      ctx.fillStyle = T.soft; ctx.font = body(500, 30 * k)
      side.forEach((v, i) => ctx.fillText(v, P + mw + 32, base - (side.length - 1 - i) * 42 * k))
    } })
    if (o.eligibility && keepElig) blocks.push({ h: 74 * k, draw: (y) => {
      ctx.fillStyle = T.soft; ctx.font = body(500, 27 * k); ctx.fillText(ellipsize(ctx, 'Open to ' + o.eligibility, CW), P, y + 54 * k)
    } })
    return blocks
  }

  // shrink until everything fits above the footer; only then drop the organiser, then the eligibility line
  const start = top + (tall ? 210 : square ? 112 : 150), room = footY - start - 28
  const height = (b: Block[]) => b.reduce((a, v) => a + v.h, 0)
  let blocks: Block[] = []
  outer: for (const [keepOrg, keepElig] of [[true, true], [false, true], [false, false]]) {
    for (let k = 1; k > 0.66; k -= 0.03) {
      blocks = build(k, keepOrg, keepElig)
      if (height(blocks) <= room) break outer
    }
  }
  let y = start + (tall ? Math.max(0, (room - height(blocks)) / 2) : 0)
  for (const b of blocks) { b.draw(y); y += b.h }

  // the landing page timeline as the divider: a gold line that ends on the deadline dot
  ctx.fillStyle = C.gold; ctx.fillRect(0, footY - 4, W - P, 4)
  ctx.fillStyle = T.foot; ctx.fillRect(0, footY, W, footH)
  ctx.beginPath(); ctx.arc(W - P, footY - 2, 15, 0, Math.PI * 2); ctx.fillStyle = C.crimson; ctx.fill()
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke()
  const q = footH - (tall ? 96 : 56), qx = W - P - q, mid = footY + footH / 2, textW = qx - P - 40
  drawQR(ctx, link === 'Your listing link' ? 'https://example.com' : link, qx, footY + (footH - q) / 2, q)
  ctx.fillStyle = T.footInk; ctx.font = head(800, square ? 44 : 54); ctx.fillText('Scan for details', P, mid - 26)
  const shown = link.replace(/^https?:\/\//, '').replace(/\/$/, '')
  let ls = 30
  for (; ls > 20; ls -= 2) { ctx.font = body(600, ls); if (ctx.measureText(shown).width <= textW) break }
  ctx.font = body(600, ls); ctx.fillText(ellipsize(ctx, shown, textW), P, mid + 26)
  ctx.fillStyle = T.footSoft; ctx.font = body(500, 21); ctx.fillText('Nile University of Nigeria', P, mid + 74)
  if (T.frame) { ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.strokeRect(26, 26, W - 52, footY - 52) }
}
