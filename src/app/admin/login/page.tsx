import LoginForm from './LoginForm'
import { hasDb } from '@/lib/db'

export default function LoginPage() {
  return (
    <main className="wrap">
      <div className="panel mx-auto my-8 max-w-[420px] sm:my-20">
        <h2 className="mb-1.5 text-2xl font-extrabold">Collective Lab admin</h2>
        <p className="mb-5 mt-0 text-muted">For Collective Lab executives only.</p>
        <LoginForm demo={!hasDb} />
        {hasDb && <p className="mb-0 mt-4 text-sm text-muted">Forgot your password? Ask another admin for a link to set a new one.</p>}
      </div>
    </main>
  )
}
