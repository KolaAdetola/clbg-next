import type { Kind } from './people'
import type { PublicOpportunity } from './types'
import { isClosed } from './util'

/** "Picked for you": open listings for exactly their type first, then ones for both, each soonest first. */
export function picksFor(list: PublicOpportunity[], kind: Kind | null | undefined, max = 3): PublicOpportunity[] {
  if (!kind) return []
  return list.filter((o) => (o.audience === kind || o.audience === 'both') && !isClosed(o))
    .sort((a, b) => Number(a.audience === 'both') - Number(b.audience === 'both') || +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, max)
}
