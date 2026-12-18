/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        maxx: {
          orange: '#F37021',
          orangeHover: '#D95E14',
          black: '#111111',
          graphite: '#333333',
          grayMid: '#808080',
          grayLight: '#F3F3F3',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
