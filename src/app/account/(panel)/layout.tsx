import { currentStudent } from '@/lib/auth'
import StudentShell from '@/components/StudentShell'

// The student dashboard's pages. Signed out (or in demo mode, which has no accounts) there is no dashboard to show: each page
// then sends people to sign in and back to itself, or shows its short note.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await currentStudent())) return <>{children}</>
  return <StudentShell><main className="wrap min-h-[calc(100dvh-69px)] py-6 md:py-8">{children}</main></StudentShell>
}
