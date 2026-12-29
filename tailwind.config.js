/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        'paper-deep': 'rgb(var(--c-paper-deep) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        vermilion: 'rgb(var(--c-vermilion) / <alpha-value>)',
        'vermilion-dark': 'rgb(var(--c-vermilion-dark) / <alpha-value>)',
        matcha: 'rgb(var(--c-matcha) / <alpha-value>)',
        amberwarm: 'rgb(var(--c-amberwarm) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        jp: ['"Noto Serif JP"', 'serif'],
      },
      boxShadow: {
        soft: '0 14px 36px -14px rgba(10, 8, 6, 0.2)',
        card: '0 1px 2px rgba(10, 8, 6, 0.06), 0 10px 28px -16px rgba(10, 8, 6, 0.16)',
        lift: '0 20px 44px -16px rgba(10, 8, 6, 0.34)',
        sheet: '0 -14px 48px -12px rgba(10, 8, 6, 0.32)',
        pill: '0 2px 8px -2px rgba(10, 8, 6, 0.18)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
        bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
};
