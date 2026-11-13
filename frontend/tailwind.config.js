/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        nuvora: {
          bg: '#0B1713',        // Figma Primary Dark Green Background
          card: '#172A21',      // Figma Card / Sidebar Background
          border: '#30463B',    // Figma Border Color
          accent: '#4A5C54',    // Hover / Secondary Border
          text: '#F5F0E8',      // Main Off-White Text
          muted: '#B8B6AA',     // Secondary Muted Text
          gold: '#D4AF37',      // Luxury Gold accents
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Manrope', 'sans-serif'],
      }
    },
  },
  plugins: [],
}