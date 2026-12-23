/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Kodomamo-inspired joyful, warm-cream high-clarity palette (Light-Only)
        'k-ink': '#1D1D1F',
        'k-slate': '#4B5563',
        'k-muted': '#6B7280',
        'k-cream': '#FAF3E3',
        'k-surface': '#F2E9D5',
        'k-border': '#E6DBC4',

        // Vibrant Feature Section Colors
        'k-mint': '#1EC98F',
        'k-mint-deep': '#0FA974',
        'k-mint-soft': '#E6FAF3',

        'k-coral': '#FF5E78',
        'k-coral-deep': '#E63E5B',
        'k-coral-soft': '#FFF0F3',

        'k-blue': '#5272FF',
        'k-blue-deep': '#3856E0',
        'k-blue-soft': '#EEF2FF',

        'k-yellow': '#FFBC2C',
        'k-yellow-deep': '#D98E04',
        'k-yellow-soft': '#FFF8E6',
      },
      fontFamily: {
        sans: ['Prompt', 'Noto Sans Thai', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        'squircle': '22px',
        'squircle-lg': '28px',
        'squircle-xl': '36px',
      },
      boxShadow: {
        'pill-nav': '0 10px 30px -6px rgba(29, 29, 31, 0.10), 0 2px 8px -2px rgba(29, 29, 31, 0.05)',
        'cta-mint': '0 12px 28px -6px rgba(30, 201, 143, 0.42), 0 4px 10px -2px rgba(30, 201, 143, 0.22)',
        'cta-dark': '0 10px 24px -6px rgba(29, 29, 31, 0.28)',
        'card-clean': '0 8px 26px -6px rgba(29, 29, 31, 0.06), 0 2px 6px -1px rgba(29, 29, 31, 0.03)',
        'card-lift': '0 16px 36px -8px rgba(29, 29, 31, 0.11), 0 4px 12px -2px rgba(29, 29, 31, 0.04)',
        'phone-frame': '0 28px 60px -14px rgba(29, 29, 31, 0.28), 0 8px 20px -6px rgba(29, 29, 31, 0.14)',
        'nav-mobile': '0 12px 32px -4px rgba(29, 29, 31, 0.14), 0 2px 8px -2px rgba(29, 29, 31, 0.06)',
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
        floatGentle: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-10px) rotate(2deg)' },
        },
        stepProgress: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        pageEnter: 'pageEnter 0.28s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        scaleIn: 'scaleIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        'float-gentle': 'floatGentle 3.6s ease-in-out infinite',
        'float-slow': 'floatSlow 5s ease-in-out infinite',
        'step-progress': 'stepProgress 5s linear forwards',
      },
    },
  },
  plugins: [],
}
