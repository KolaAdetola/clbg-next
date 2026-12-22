// Optional community links from env. Unset (or invalid) means the button/banner is simply not rendered.
// NEXT_PUBLIC_* values are inlined at build time: redeploy after changing them.
const wa = (process.env.NEXT_PUBLIC_WHATSAPP_URL || '').trim()
const mail = (process.env.NEXT_PUBLIC_CONTACT_EMAIL || '').trim()

export const WHATSAPP_URL = /^https:\/\/\S+$/i.test(wa) ? wa : ''
export const CONTACT_EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail) ? mail : ''
