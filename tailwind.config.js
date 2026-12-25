/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF7F2',
        surface: '#FFFFFF',
        ink: '#1C1917',
        muted: '#6B6258',
        line: '#EAE2D7',
        vermilion: '#C84B31',
        'vermilion-dark': '#A83B24',
        matcha: '#2F6F4E',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(28, 25, 23, 0.08)',
        card: '0 4px 18px -6px rgba(28, 25, 23, 0.07)',
      },
    },
  },
  plugins: [],
};
