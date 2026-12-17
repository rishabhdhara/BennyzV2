/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: "#07180F",
          "bg-2": "#102319",
          card: "#14271D",
          ivory: "#E9DCC0",
          gold: "#B69A68",
          burgundy: "#77352F",
          muted: "#B7AE9B",
          border: "#263E30",
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        script: ['"Great Vibes"', 'cursive'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.03em',
        editorial: '0.18em',
        luxury: '0.12em',
        ultra: '0.28em',
      },
      screens: {
        xs: '480px',
      },
    },
  },
  plugins: [],
};
