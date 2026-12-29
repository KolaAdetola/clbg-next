// Makes the home screen and notification icons from public/logo.png. Run it again after changing the logo:
//   node scripts/make-icons.mjs
// Use a square logo of 512 pixels or more: a small one is enlarged here and looks soft on big screens.
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp' // comes with Next.js

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url))
const logo = at('public/logo.png')
const { width, height } = await sharp(logo).metadata()
await mkdir(at('public/icons'), { recursive: true })

/** The logo in the middle of a white square. `part` is how much of the square it fills. */
async function icon(file, size, part) {
  const inner = Math.round(size * part)
  const art = await sharp(logo).flatten({ background: '#fff' }).resize(inner, inner, { fit: 'contain', background: '#fff', kernel: 'lanczos3' }).toBuffer()
  await sharp({ create: { width: size, height: size, channels: 3, background: '#fff' } }).composite([{ input: art }]).png({ compressionLevel: 9 }).toFile(at(file))
}
await icon('public/icons/icon-192.png', 192, 0.84)
await icon('public/icons/icon-512.png', 512, 0.84)
await icon('public/icons/icon-maskable-512.png', 512, 0.72) // phones crop this one to a circle, so it stays well inside
await icon('src/app/apple-icon.png', 180, 0.84)

// The small mark in the status bar. Phones use only its shape, so it is white on clear, taken from how dark the logo is.
const size = 96, inner = 92, edge = (size - inner) / 2
const grey = await sharp(logo).flatten({ background: '#fff' }).resize(inner, inner, { fit: 'contain', background: '#fff' }).greyscale().raw().toBuffer({ resolveWithObject: true })
const shade = (i) => grey.data[i * grey.info.channels]
let darkest = 255
for (let i = 0; i < inner * inner; i++) darkest = Math.min(darkest, shade(i))
const mark = Buffer.alloc(size * size * 4, 255)
for (let i = 3; i < mark.length; i += 4) mark[i] = 0
for (let i = 0; i < inner * inner; i++) mark[((Math.floor(i / inner) + edge) * size + (i % inner) + edge) * 4 + 3] = Math.round(((255 - shade(i)) / (255 - darkest)) * 255)
await sharp(mark, { raw: { width: size, height: size, channels: 4 } }).png().toFile(at('public/icons/badge-96.png'))

console.log(`Icons made from public/logo.png (${width} by ${height}).${Math.min(width, height) < 512 ? ' It is small: a logo of 512 pixels or more would look sharper.' : ''}`)
