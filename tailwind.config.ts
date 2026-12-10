import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      colors: {
        parchment: '#F5F4ED',
        ivory: '#FAF9F5',
        sand: '#E8E6DC',
        ink: '#141413',
        olive: '#5E5D59',
        stone: '#87867F',
        forest: '#1B4D3E',
        'forest-soft': '#E7F1EC',
        terracotta: '#C96442',
        'terracotta-soft': '#FAEDE8',
        amberline: '#B45309',
        'amberline-soft': '#FEF3C7',
        borderwarm: '#E6E4DA',
      },
    },
  },
  plugins: [],
};

export default config;
