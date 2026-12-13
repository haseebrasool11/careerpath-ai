/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff', 100: '#dbe7fe', 200: '#bfd3fe', 300: '#93b4fd',
          400: '#608dfa', 500: '#3b66f6', 600: '#2547eb', 700: '#1d36d8',
          800: '#1e2eb0', 900: '#1e2c8c',
        },
        accent: {
          50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd',
          400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Manrope', 'DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px rgba(30, 41, 82, 0.08)',
        card: '0 2px 12px rgba(30, 41, 82, 0.06)',
      },
    },
  },
  plugins: [],
};
