import LoginForm from './LoginForm'
import { hasDb } from '@/lib/db'

export default function LoginPage() {
  return (
    <main className="wrap">
      <div className="panel mx-auto my-8 max-w-[420px] sm:my-20">
        <h2 className="mb-1.5 text-2xl font-extrabold">Collective Labs admin</h2>
        <p className="mb-5 mt-0 text-muted">For Collective Labs executives only.</p>
        <LoginForm demo={!hasDb} />
      </div>
    </main>
  )
}
