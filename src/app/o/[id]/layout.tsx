import StudentShell from '@/components/StudentShell'

// A listing keeps one address for everyone: WhatsApp messages, fliers and QR codes open it. Signed-in students see it inside
// their dashboard, visitors on the public site.
export default function ListingLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>
}
