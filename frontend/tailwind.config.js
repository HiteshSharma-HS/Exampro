/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#050816', 900: '#0a1128', 800: '#101a3a', 700: '#17244d' },
        brand: { 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb' },
      },
      fontFamily: { sans: ['"DM Sans"', 'system-ui', 'sans-serif'], display: ['Sora', '"DM Sans"', 'sans-serif'] },
      boxShadow: {
        glow: '0 8px 30px -8px rgba(99,102,241,.55)',
        card: '0 10px 40px -12px rgba(0,0,0,.6)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        rise: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: { float: 'float 6s ease-in-out infinite', rise: 'rise .7s ease-out both' },
    },
  },
  plugins: [],
};
