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
export type OppInput = Partial<Omit<Opportunity, 'created_at' | 'published_at'>> & { title: string; deadline: string }
