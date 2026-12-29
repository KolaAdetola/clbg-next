import crypto from 'node:crypto'
import { sendDue } from '@/lib/push'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const same = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => crypto.createHash('sha256').update(v).digest())
  return crypto.timingSafeEqual(x, y)
}

/** The daily job (vercel.json): Vercel calls it with CRON_SECRET. Safe to run again, because nothing is ever sent twice. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || !same(req.headers.get('authorization') || '', `Bearer ${secret}`)) return Response.json({ error: 'Not allowed' }, { status: 401 })
  try {
    return Response.json(await sendDue())
  } catch (e: any) {
    console.error('Daily job:', e?.message)
    return Response.json({ error: 'The daily job did not finish.' }, { status: 500 })
  }
}
