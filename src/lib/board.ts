import 'server-only'
import { cache } from 'react'
import { listOpportunities } from './db'
import type { PublicOpportunity } from './types'

// The public list, read once per request and shared by the root layout (navbar) and the home page.
// Visitors never receive the outside link, so it is taken out here and not on each page.
export const publicList = cache(async (): Promise<PublicOpportunity[]> => (await listOpportunities(false)).map(({ external_url, ...o }) => o))
