// npm run push:keys: makes the three secrets that phone notifications need, and prints them. Nothing is saved.
import { randomBytes } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'

const { publicKey, privateKey } = generateVAPIDKeys()
console.log(`Add these on Vercel (Settings, Environment Variables), for Production only, then deploy again.
Do this once. New VAPID keys later would disconnect every phone. Keep the last two private.

VAPID_PUBLIC_KEY=${publicKey}
VAPID_PRIVATE_KEY=${privateKey}
CRON_SECRET=${randomBytes(32).toString('base64url')}`)
