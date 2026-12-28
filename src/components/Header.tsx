import NavBar from './NavBar'
import PublicOnly from './PublicOnly'
import DemoBanner from './DemoBanner'
import WelcomeStrip from './WelcomeStrip'
import { WHATSAPP_URL } from '@/lib/community'

// `student` is null for signed-out visitors and admins. `ready` is false until they answer "startup or developer?".
export type HeaderStudent = { ready: boolean; unread: number } // unread: items in the bell
export default function Header({ email, demo, deadlines, student }: { email: string | null; demo: boolean; deadlines: boolean; student: HeaderStudent | null }) {
  return (
    <>
      {demo && <DemoBanner email={email} />}
      {student && !student.ready && <PublicOnly><WelcomeStrip /></PublicOnly>}
      {WHATSAPP_URL && (student?.ready ?? true) && (
        <PublicOnly><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
          className="block min-h-[44px] border-b border-crimson/15 bg-tint px-3 py-3 text-center text-[12.5px] font-semibold text-crimson transition-colors hover:bg-[#F3E2E8]">
          New fliers and deadline reminders are shared in the Collective Labs WhatsApp group. <span className="whitespace-nowrap underline-offset-2 hover:underline">Join here &rarr;</span>
        </a></PublicOnly>
      )}
      <NavBar email={email} demo={demo} deadlines={deadlines} student={student} />
    </>
  )
}
