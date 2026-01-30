/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      fontFamily: { sans: ['Sora', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
};
