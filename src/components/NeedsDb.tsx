// Shown where accounts or applicant tracking would be, when the app runs in demo mode (no DATABASE_URL).
export default function NeedsDb({ what }: { what: string }) {
  return <div className="notice notice-info !my-0">{what} needs the database, so it is switched off in demo mode. Add a Neon DATABASE_URL to use it.</div>
}
