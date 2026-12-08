/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ninja: {
          dark: '#0d0b14',
          card: '#161324',
          border: 'rgba(255, 255, 255, 0.08)',
          accent: '#8b5cf6',
          fruit: '#22c55e',
          bomb: '#ef4444',
          warn: '#f59e0b',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
}
