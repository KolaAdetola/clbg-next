import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'
export default {
  // hover styles only on devices that can hover, so taps on phones do not leave cards stuck in a hover state
  future: { hoverOnlyWhenSupported: true },
  content: ['./src/**/*.{ts,tsx}'],
  safelist: ['pill-ok', 'pill-soon', 'pill-urgent', 'pill-closed'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B132B', 2: '#111C3D', deep: '#060B18' },
        crimson: { DEFAULT: '#8B1E3F', dark: '#681B2D' },
        gold: '#C6A15B',
        off: '#F6F7FA',
        page: '#F3F4F7', // page background behind the white panels
        side: '#EEF0F4', // admin sidebar
        tint: '#FBF1F4', // pale crimson: next-deadline block, selected chips and toggles
        line: '#E4E7EE',
        muted: '#667085',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], head: ['Manrope', 'Inter', 'system-ui', 'sans-serif'] },
      boxShadow: {
        soft: '0 1px 2px rgba(11,19,43,.04), 0 1px 3px -1px rgba(11,19,43,.06)',
        lift: '0 1px 2px rgba(11,19,43,.04), 0 4px 10px -4px rgba(11,19,43,.08), 0 18px 36px -18px rgba(11,19,43,.22)',
      },
      keyframes: { rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } } },
      animation: { rise: 'rise .55s cubic-bezier(.2,.7,.2,1) both' },
    },
  },
  plugins: [
    // 'mouse:' = md and up with a precise pointer; compact sizes go here so touch tablets keep 44px targets.
    // A variant, not a screen: a raw screen makes Tailwind switch off every max-* variant (max-md:, max-xl:, ...).
    plugin(({ addVariant }) => { addVariant('mouse', '@media (min-width: 768px) and (pointer: fine)') }),
  ],
} satisfies Config
