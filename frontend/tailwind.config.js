/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        telecom: {
          blue: '#0066CC',
          darkBlue: '#004C99',
          lightBlue: '#E6F0FA',
          accent: '#FF6600',
        }
      }
    },
  },
  plugins: [],
}
