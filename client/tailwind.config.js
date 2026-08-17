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
        brand: {
          navy: '#0B2545',
          darkBlue: '#13315C',
          blue: '#134074',
          cyan: '#00A8E8',
          deepBlue: '#003459',
          leafGreen: '#2D6A4F',
          leafLight: '#52B788',
        },
        risk: {
          low: '#10B981',      // Emerald Green
          medium: '#F59E0B',   // Amber
          high: '#F97316',     // Orange
          critical: '#EF4444', // Red
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
