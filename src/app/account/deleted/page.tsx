import Link from 'next/link'
import AuthCard from '@/components/AuthCard'

export default function Deleted() {
  return (
    <AuthCard title="Your account is deleted" intro="Your details and requests have been removed from Collective Labs Opportunities.">
      <Link href="/opportunities" className="btn">Browse opportunities</Link>
    </AuthCard>
  )
}
