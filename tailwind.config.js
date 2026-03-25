/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Times New Roman"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        canvas: '#0c0c0b',
        panel: '#131310',
        raised: '#1a1a16',
        border: '#252520',
        muted: '#4a4a42',
        dim: '#787870',
        text: '#e8e8e0',
        gold: '#b8965a',
        'gold-dim': '#8a6e3e',
        sage: '#5a7a5a',
        dust: '#7a6a5a',
        crimson: '#8a3a3a',
      },
    },
  },
  plugins: [],
}
