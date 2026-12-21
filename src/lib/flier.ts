import { fmtDate, applyLink, daysLeft } from './util'

const C = { navy: '#0B132B', deep: '#060B18', crimson: '#8B1E3F', dark: '#681B2D', off: '#F7F8FA', gold: '#C6A15B', muted: '#9AA3B5' }
export const FLIER_SIZES: Record<string, number[]> = { portrait: [1080, 1350], square: [1080, 1080], status: [1080, 1920] }

function wrap(ctx: any, text: any, maxW: any) {
  const words = String(text).split(/\s+/), lines = []
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w } else line = t
  }
  if (line) lines.push(line)
  return lines
}
function fit(ctx: any, text: any, maxW: any, maxLines: any, start: any, min: any, weight: any = 800) {
  for (let s = start; s >= min; s -= 4) {
    ctx.font = `${weight} ${s}px Inter, Arial, sans-serif`
    const l = wrap(ctx, text, maxW)
    if (l.length <= maxLines) return { size: s, lines: l }
  }
  ctx.font = `${weight} ${min}px Inter, Arial, sans-serif`
  const l = wrap(ctx, text, maxW)
  if (l.length > maxLines) { l.length = maxLines; l[maxLines - 1] = l[maxLines - 1].replace(/\s*\S*$/, '') + '...' }
  return { size: min, lines: l }
}
function rr(ctx: any, x: any, y: any, w: any, h: any, r: any) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }

// public/logo.png, loaded once; null when the file is absent or fails to load
let logoP: Promise<HTMLImageElement | null> | null = null
const loadLogo = () => logoP ??= !process.env.NEXT_PUBLIC_HAS_LOGO ? Promise.resolve(null) : new Promise((res) => {
  const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = '/logo.png'
})

// Small brand mark in an s x s box: the logo if there is one, else the crimson "CL" square
function drawMark(ctx: any, logo: HTMLImageElement | null, x: number, y: number, s: number) {
  if (logo) {
    const k = Math.min(s / logo.naturalWidth, s / logo.naturalHeight), w = logo.naturalWidth * k, h = logo.naturalHeight * k
    ctx.drawImage(logo, x + (s - w) / 2, y + (s - h) / 2, w, h)
    return
  }
  const g = ctx.createLinearGradient(x, y, x + s, y + s)
  g.addColorStop(0, '#A12448'); g.addColorStop(1, C.dark)
  ctx.fillStyle = g; rr(ctx, x, y, s, s, s * 0.26); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(s * 0.37)}px Inter, Arial, sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CL', x + s / 2, y + s / 2 + 1)
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
}

export async function drawFlier(canvas: any, o: any, sizeKey: any = 'portrait', mode: any = 'new') {
  try { await document.fonts.load('800 40px Inter'); await document.fonts.load('500 24px Inter') } catch {}
  const logo = await loadLogo()
  const [W, H] = FLIER_SIZES[sizeKey]
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const P = 80, tall = H > 1500
  // background
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, C.navy); g.addColorStop(1, C.deep)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = C.crimson; ctx.fillRect(0, 0, 18, H)
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(W - 120, 140, 120 + i * 70, 0, Math.PI * 2); ctx.stroke() }
  ctx.globalAlpha = 1

  // header
  drawMark(ctx, logo, P, 74, 64)
  const hx = P + 84
  ctx.fillStyle = '#fff'; ctx.font = '800 38px Inter, Arial, sans-serif'; ctx.textBaseline = 'alphabetic'
  ctx.fillText('CLBG', hx, 120)
  ctx.fillStyle = C.muted; ctx.font = '500 22px Inter, Arial, sans-serif'
  ctx.fillText('Collective Labs Builders Group', hx + 118, 119)

  // type tag
  let y = tall ? 330 : 250
  ctx.font = '700 26px Inter, Arial, sans-serif'
  const left = daysLeft(o.deadline)
  const tag = mode === 'reminder' ? (left <= 0 ? 'CLOSES TODAY' : left === 1 ? 'CLOSES TOMORROW' : `${left} DAYS LEFT`) : (o.type || 'Opportunity').toUpperCase()
  const tw = ctx.measureText(tag).width + 48
  ctx.fillStyle = mode === 'reminder' ? C.gold : C.crimson; rr(ctx, P, y - 38, tw, 56, 28); ctx.fill()
  ctx.fillStyle = mode === 'reminder' ? C.deep : '#fff'; ctx.fillText(tag, P + 24, y)
  y += 40

  // title
  const t = fit(ctx, o.title || 'Untitled', W - P * 2, 4, tall ? 92 : 84, 48)
  ctx.fillStyle = '#fff'; ctx.font = `800 ${t.size}px Inter, Arial, sans-serif`
  y += t.size
  for (const l of t.lines) { ctx.fillText(l, P, y); y += t.size * 1.12 }
  if (o.organiser) { ctx.fillStyle = C.muted; ctx.font = '500 30px Inter, Arial, sans-serif'; ctx.fillText('by ' + o.organiser, P, y + 8); y += 50 }
  y += 24

  // offer box
  if (o.offer) {
    ctx.font = '700 40px Inter, Arial, sans-serif'
    const ol = wrap(ctx, o.offer, W - P * 2 - 80).slice(0, 3)
    const bh = 90 + ol.length * 52
    ctx.fillStyle = 'rgba(198,161,91,0.12)'; rr(ctx, P, y, W - P * 2, bh, 20); ctx.fill()
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, P, y, W - P * 2, bh, 20); ctx.stroke()
    ctx.fillStyle = C.gold; ctx.font = '700 22px Inter, Arial, sans-serif'; ctx.fillText('WHAT WINNING IS WORTH', P + 40, y + 46)
    ctx.fillStyle = '#fff'; ctx.font = '700 40px Inter, Arial, sans-serif'
    ol.forEach((l, i) => ctx.fillText(l, P + 40, y + 98 + i * 52))
    y += bh + 40
  }

  // details
  const rows = []
  if (o.eligibility) rows.push(['WHO CAN APPLY', o.eligibility])
  rows.push(['DEADLINE', fmtDate(o.deadline, { weekday: 'long' })])
  for (const [k, v] of rows) {
    ctx.fillStyle = C.muted; ctx.font = '700 22px Inter, Arial, sans-serif'; ctx.fillText(k, P, y)
    ctx.fillStyle = '#fff'; ctx.font = '500 34px Inter, Arial, sans-serif'
    const ls = wrap(ctx, v, W - P * 2).slice(0, 2)
    ls.forEach((l, i) => ctx.fillText(l, P, y + 44 + i * 44))
    y += 44 + ls.length * 44 + 28
  }

  // CTA
  const link = applyLink(o).replace(/^https?:\/\//, '')
  const by = H - 250
  ctx.fillStyle = C.crimson; rr(ctx, P, by, W - P * 2, 130, 24); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = '800 38px Inter, Arial, sans-serif'; ctx.fillText('APPLY NOW', P + 44, by + 56)
  const lf = fit(ctx, link, W - P * 2 - 88, 1, 32, 20, 600)
  ctx.font = `600 ${lf.size}px Inter, Arial, sans-serif`; ctx.fillStyle = '#F3D9E0'; ctx.fillText(lf.lines[0], P + 44, by + 104)

  ctx.fillStyle = C.muted; ctx.font = '500 22px Inter, Arial, sans-serif'
  ctx.fillText('Nile University of Nigeria  |  Share with a friend who is building', P, H - 60)
}
