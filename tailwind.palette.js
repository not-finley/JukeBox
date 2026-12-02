// One source of truth for the app's colours in dark and light themes.
// Dark values for gray/zinc are Tailwind's own, so dark mode looks exactly as it did before themes existed.
import colors from 'tailwindcss/colors';

export const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

const fromTailwind = (name) => Object.fromEntries(SHADES.map((shade) => [shade, colors[name][shade]]));

// Neutral scales are mirrored in light mode, so existing classes keep their meaning
// (text-gray-400 is still "muted text", bg-gray-900/40 is still "card surface", border-gray-800 is still "hairline").
export const SCALES = {
  gray: {
    dark: fromTailwind('gray'),
    light: { 50: '#111827', 100: '#1a2231', 200: '#273142', 300: '#374151', 400: '#4b5563', 500: '#5b6472', 600: '#9ca3af', 700: '#b8bec9', 800: '#d1d5db', 900: '#ffffff', 950: '#f9fafb' },
  },
  zinc: {
    dark: fromTailwind('zinc'),
    light: { 50: '#18181b', 100: '#202024', 200: '#2e2e33', 300: '#3f3f46', 400: '#52525b', 500: '#5f5f68', 600: '#a1a1aa', 700: '#b9b9c0', 800: '#d4d4d8', 900: '#fafafa', 950: '#f4f4f5' },
  },
};

// Single colours: [dark, light]
export const TOKENS = {
  white: ['#ffffff', '#18181b'], // "foreground": white text on dark, near-black on light
  black: ['#000000', '#ffffff'], // "deepest surface": black panels on dark, white on light
  page: ['#050505', '#f4f4f5'],
  'dark-1': ['#000000', '#f4f4f5'],
  'dark-2': ['#09090a', '#ffffff'],
  'dark-3': ['#101012', '#f4f4f5'],
  'dark-4': ['#1f1f22', '#e4e4e7'],
  'light-1': ['#ffffff', '#18181b'],
  'light-2': ['#efefef', '#27272a'],
  'light-3': ['#7878a3', '#52525b'],
  'light-4': ['#5c5c7b', '#63636b'],
  // Coloured text. Backgrounds and borders keep using emerald/red/etc. directly (they stay bright in both themes);
  // these are for text and icons, which must get darker on a light page to stay readable.
  'accent-300': ['#6ee7b7', '#047857'],
  'accent-400': ['#34d399', '#047857'],
  'accent-500': ['#10b981', '#047857'],
  'danger-300': ['#fca5a5', '#b91c1c'],
  'danger-400': ['#f87171', '#b91c1c'],
  'danger-500': ['#ef4444', '#b91c1c'],
  'success-400': ['#4ade80', '#15803d'],
  'warn-100': ['#fef3c7', '#78350f'],
  'warn-950': ['#451a03', '#fef3c7'],
};

// Same in both themes: text that sits on a coloured button, whatever the page looks like.
export const FIXED = {
  'on-accent': '#09090b', // dark text on emerald/green
  'on-dark': '#fafafa', // light text on red and other dark fills
};

const toTriplet = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

export const variablesFor = (theme) => {
  const vars = {};
  for (const [name, scale] of Object.entries(SCALES)) {
    for (const shade of SHADES) vars[`--${name}-${shade}`] = toTriplet(scale[theme][shade]);
  }
  for (const [name, [dark, light]] of Object.entries(TOKENS)) {
    vars[`--${name}`] = toTriplet(theme === 'dark' ? dark : light);
  }
  return vars;
};

const ref = (variable) => `rgb(var(${variable}) / <alpha-value>)`;

// Tailwind `colors` entries that read the variables above.
export const tailwindColors = () => {
  const out = {};
  for (const name of Object.keys(SCALES)) out[name] = Object.fromEntries(SHADES.map((shade) => [shade, ref(`--${name}-${shade}`)]));
  for (const name of Object.keys(TOKENS)) {
    if (/^(accent|danger|success|warn)-/.test(name)) {
      const [group, shade] = name.split('-');
      out[group] = { ...(out[group] ?? {}), [shade]: ref(`--${name}`) };
    } else if (!name.startsWith('scroll-')) {
      out[name] = ref(`--${name}`);
    }
  }
  Object.assign(out, FIXED);
  return out;
};
