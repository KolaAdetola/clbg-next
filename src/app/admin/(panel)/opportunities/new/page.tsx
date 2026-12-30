import { adminPage } from '@/lib/auth'
import OppForm from '@/components/OppForm'
export default async function New() { await adminPage(); return <OppForm /> }
