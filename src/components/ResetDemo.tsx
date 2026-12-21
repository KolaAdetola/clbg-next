'use client'
import { useRouter } from 'next/navigation'
import { resetDemoAction } from '@/app/actions'
export default function ResetDemo() {
  const r = useRouter()
  return <button className="btn btn-sm !border-white/20 !bg-transparent !text-[#c3cadb] !shadow-none" onClick={async () => { await resetDemoAction(); r.refresh() }}>Reset demo data</button>
}
