// Usage: npm run admin:create -- you@example.com 'a-strong-password'
import { neon } from '@neondatabase/serverless'
import bcrypt from 'bcryptjs'
const [email, password] = process.argv.slice(2)
if (!process.env.DATABASE_URL) { console.error('Set DATABASE_URL in .env.local first.'); process.exit(1) }
if (!email || !password || password.length < 10) { console.error('Usage: npm run admin:create -- email password(min 10 chars)'); process.exit(1) }
const sql = neon(process.env.DATABASE_URL)
const hash = await bcrypt.hash(password, 12)
await sql`insert into admins (email, password_hash) values (${email.toLowerCase()}, ${hash})
          on conflict (email) do update set password_hash = excluded.password_hash`
console.log('Admin saved:', email.toLowerCase())
