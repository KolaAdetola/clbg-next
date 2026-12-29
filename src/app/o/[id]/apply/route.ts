import { currentStudent } from '@/lib/auth'
import { applyTarget } from '@/lib/clicks'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ id: string }> }
const go = (to: string) => new Response(null, { status: 303, headers: { location: to, 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' } })

// "Apply now" is a form that posts here, so link previews and prefetching can never record a tap.
export async function POST(_req: Request, { params }: Context) {
  const { id } = await params
  try { return go(await applyTarget(id, await currentStudent())) } catch (e) {
    console.error('Apply failed', e)
    return go(`/o/${encodeURIComponent(id)}`)
  }
}

// Someone opening this address directly sees the listing. Nothing is recorded.
export async function GET(_req: Request, { params }: Context) {
  return go(`/o/${encodeURIComponent((await params).id)}`)
}
