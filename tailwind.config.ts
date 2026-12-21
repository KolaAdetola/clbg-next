import type { Config } from 'tailwindcss'
export default {
  content: ['./src/**/*.{ts,tsx}'],
  safelist: ['pill-ok', 'pill-soon', 'pill-urgent', 'pill-closed'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B132B', 2: '#111C3D', deep: '#060B18' },
        crimson: { DEFAULT: '#8B1E3F', dark: '#681B2D' },
        gold: '#C6A15B',
        off: '#F6F7FA',
        line: '#E4E7EE',
        muted: '#667085',
      },
      // 'mouse:' = md and up with a precise pointer; compact sizes go here so touch tablets keep 44px targets
      screens: { mouse: { raw: '(min-width: 768px) and (pointer: fine)' } },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], head: ['Manrope', 'Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 1px 2px rgba(11,19,43,.05)', lift: '0 10px 30px -12px rgba(11,19,43,.22)' },
      keyframes: { rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } } },
      animation: { rise: 'rise .55s cubic-bezier(.2,.7,.2,1) both' },
    },
  },
  plugins: [],
} satisfies Config
