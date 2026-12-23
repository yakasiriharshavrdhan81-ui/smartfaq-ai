/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        indigoDeep: '#4338CA',
        purpleElectric: '#8B5CF6',
        cyanAccent: '#06B6D4',
        lavenderBg: '#F8F7FF',
        navyText: '#172554',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(67, 56, 202, 0.35)',
        'glow-cyan': '0 0 32px -8px rgba(6, 182, 212, 0.35)',
        soft: '0 10px 40px -12px rgba(23, 37, 84, 0.12)',
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.65 },
          '50%': { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
}
