export type Audience = 'startup' | 'developer' | 'both'
export type Opportunity = {
  id: string
  title: string
  type: string
  organiser: string | null
  description: string | null
  offer: string | null
  eligibility: string | null
  deadline: string
  external_url: string | null
  sectors: string[]
  stages: string[]
  status: 'draft' | 'published' | 'closed'
  audience: Audience
  created_at: string
  published_at: string | null // first time it was published; edits never change it
}
/** What visitors are sent. The outside link stays on the server; Apply opens it through /o/[id]/apply. */
export type PublicOpportunity = Omit<Opportunity, 'external_url'>
export type OppInput = Partial<Omit<Opportunity, 'created_at' | 'published_at'>> & { title: string; deadline: string }
