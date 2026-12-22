/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          900: '#0f172a',
          950: '#080e1f',
        },
        brand: {
          blue: '#3b82f6',
          indigo: '#6366f1',
          purple: '#7c3aed',
        },
      },
      boxShadow: {
        soft: '0 4px 24px -6px rgba(15, 23, 42, 0.08)',
        glow: '0 10px 30px -10px rgba(99, 102, 241, 0.45)',
      },
    },
  },
  plugins: [],
}
