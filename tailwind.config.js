/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'v-cream': '#FFFDF9',
        'v-blue': '#0284C7',
        'v-sky': '#BAE6FD',
        'v-yellow': '#F59E0B',
        'v-sun': '#FEF3C7',
        'v-mint': '#10B981',
        'v-pastel-mint': '#D1FAE5',
        'v-rose': '#F43F5E',
        'v-pastel-rose': '#FFE4E6',
        'v-slate-dark': '#1E293B',
        'v-slate': '#475569',
        'v-slate-muted': '#94A3B8',
        // Warm Cozy Starry Twilight Palette (Never gloomy/harsh black)
        'v-night-bg': '#171B2E',
        'v-night-surface': '#212742',
        'v-night-elevated': '#2A3152',
        'v-night-border': '#38416A',
        'v-night-hover': '#333B63',
        'v-night-text': '#FFFBF2',
      },
      fontFamily: {
        sans: ['Prompt', 'Noto Sans Thai', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        'squircle': '20px',
        'squircle-lg': '24px',
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgba(30, 41, 59, 0.05)',
        'card': '0 4px 20px -2px rgba(30, 41, 59, 0.05), 0 1px 4px -1px rgba(30, 41, 59, 0.03)',
        'card-hover': '0 10px 28px -6px rgba(2, 132, 199, 0.12), 0 4px 12px -2px rgba(30, 41, 59, 0.04)',
        'cute': '0 10px 30px -6px rgba(245, 158, 11, 0.12), 0 4px 14px -2px rgba(2, 132, 199, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
        'cute-night': '0 12px 32px -6px rgba(8, 12, 26, 0.45), 0 0 24px -4px rgba(125, 211, 252, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        'nav-float': '0 12px 32px -6px rgba(15, 23, 42, 0.12), 0 4px 12px -2px rgba(2, 132, 199, 0.08)',
        'nav-float-night': '0 14px 36px -6px rgba(5, 8, 20, 0.6), 0 0 24px -4px rgba(56, 189, 248, 0.14)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pageEnter: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        pageEnter: 'pageEnter 0.28s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        scaleIn: 'scaleIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) backwards',
      },
    },
  },
  plugins: [],
}
