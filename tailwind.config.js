/** @type {import('tailwindcss').Config} */
import defaultTheme from 'tailwindcss/defaultTheme.js';
import tailwindAnimate from 'tailwindcss-animate';
import { tailwindColors, variablesFor } from './tailwind.palette.js';



export default {
  // The app uses data-theme="light" on <html>; `dark:` applies whenever it is not light.
  darkMode: ['variant', 'html:not([data-theme="light"]) &'],
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx,html}',
    './components/**/*.{ts,tsx,js,jsx}',
    './pages/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        'primary-500': '#877EFF',
        'primary-600': '#5D5FEF',
        'secondary-500': '#FFB620',
        'off-white': '#D0DFFF',
        'red': '#FF5A5A',
        // gray, zinc, white, black, page, dark-*, light-*, accent-*, danger-*, success-*, warn-*, on-accent, on-dark:
        // all read CSS variables, so a theme is just a different set of variables (see tailwind.palette.js).
        ...tailwindColors(),
      },
      screens: {
        xs: '480px',
      },
      width: {
        '420': '420px',
        '465': '465px',
      },
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: 0 },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: 0 },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.5)' },
          '50%': { transform: 'scaleY(1.5)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'wave': 'wave 1.2s linear infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
    },
  },
  plugins: [
    tailwindAnimate,
    {
      // A plain plugin object (what the plugin() helper returns) so no extra import is needed.
      handler: ({ addBase }) => {
        addBase({
          ':root': variablesFor('dark'),
          'html[data-theme="light"]': variablesFor('light'),
          // Regions that sit on photos (album banners) stay dark in either theme.
          '.theme-dark': variablesFor('dark'),
        });
      },
    },
  ],
};