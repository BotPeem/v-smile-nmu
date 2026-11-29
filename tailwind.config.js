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
        // Warm Cozy Night Palette (Never gloomy/sad)
        'v-night-bg': '#171B2E',
        'v-night-surface': '#212742',
        'v-night-elevated': '#2A3152',
        'v-night-border': '#38416A',
      },
      fontFamily: {
        sans: ['Prompt', 'Noto Sans Thai', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        'squircle': '20px',
        'squircle-lg': '24px',
      },
      boxShadow: {
        'cute': '0 8px 24px -4px rgba(245, 158, 11, 0.08), 0 4px 12px -2px rgba(2, 132, 199, 0.06)',
        'cute-night': '0 8px 28px -4px rgba(125, 211, 252, 0.08), 0 4px 16px -2px rgba(251, 191, 36, 0.06)',
        'card': '0 4px 20px -2px rgba(30, 41, 59, 0.04)',
      }
    },
  },
  plugins: [],
}
