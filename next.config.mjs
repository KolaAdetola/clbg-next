import { existsSync } from 'node:fs'

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // Checked when the dev server starts or the site builds: restart `npm run dev` after adding public/logo.png
  env: { NEXT_PUBLIC_HAS_LOGO: existsSync(new URL('./public/logo.png', import.meta.url)) ? '1' : '' },
}
