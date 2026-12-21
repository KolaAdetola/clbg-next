import { timeLeft } from '@/lib/util'

export default function DeadlinePill({ o }: { o: any }) {
  const t = timeLeft(o.deadline)
  if (o.status === 'closed' && !t.closed) return <span className="pill pill-closed">Closed</span>
  return <span suppressHydrationWarning className={`pill pill-dot pill-${t.level}`}>{t.label}</span>
}
