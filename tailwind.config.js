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
          canvas: "#102823",
          surface: "#173B35",
          "surface-alt": "#1D463F",
          obsidian: "#0B1E1A",
          black: "#0B1E1A",
          forest: "#173B35",
          oxblood: "#702B3A",
          copper: "#A85F3D",
          gold: "#C19A55",
          midnight: "#263B5A",
          tobacco: "#C69B78",
          ivory: "#EFE6D5",
          "off-white": "#102823",
          mocha: "#C19A55",
          sand: "#C69B78",
          "secondary-text": "#C69B78",
          border: "#2D524A",
          light: "#173B35",
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.04em',
        editorial: '0.16em',
        luxury: '0.11em',
        ultra: '0.26em',
      },
      screens: {
        'xs': '480px',
      }
    },
  },
  plugins: [],
};
