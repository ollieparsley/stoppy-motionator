import type { Config } from 'tailwindcss';

/**
 * Design tokens are sourced from the Stitch design system referenced in
 * docs/design/screens.md:
 *   Primary: #FF6B47 (coral) · Secondary: #FFAA2B (amber)
 *   Headline font: Rubik · Body font: Nunito Sans · Roundness: 12px
 * Light and dark themes are driven by the `class` strategy.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF6B47',
          50: '#fff4f3',
          100: '#ffe4df',
          200: '#ffc3c2',
          300: '#ff9d8c',
          400: '#ff7857',
          500: '#FF6B47',
          600: '#ed4d27',
          700: '#c73a1a',
          800: '#a4321a',
          900: '#882e1b',
        },
        amber: {
          DEFAULT: '#FFAA2B',
          400: '#ffbb5c',
          500: '#FFAA2B',
          600: '#e6900f',
        },
        // Semantic surface tokens — remapped per theme via CSS variables.
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-container': 'rgb(var(--surface-container) / <alpha-value>)',
        'surface-variant': 'rgb(var(--surface-variant) / <alpha-value>)',
        'on-surface': 'rgb(var(--on-surface) / <alpha-value>)',
        'on-surface-muted': 'rgb(var(--on-surface-muted) / <alpha-value>)',
        outline: 'rgb(var(--outline) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"Nunito Sans"', 'system-ui', 'sans-serif'],
        display: ['Rubik', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '12px',
        xl: '12px',
        '2xl': '20px',
        '3xl': '28px',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
} satisfies Config;
