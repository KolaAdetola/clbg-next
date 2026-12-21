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
  created_at: string
}
export type OppInput = Partial<Omit<Opportunity, 'created_at'>> & { title: string; deadline: string }
