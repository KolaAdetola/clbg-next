import 'server-only'
import { cache } from 'react'
import { listOpportunities } from './db'

// The public list, read once per request and shared by the root layout (navbar) and the home page.
export const publicList = cache(() => listOpportunities(false))
