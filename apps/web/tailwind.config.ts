import type { Config } from 'tailwindcss';

// Koviloka design tokens – "Temple white & kumkum", with a dark mode.
// Every colour reads a CSS variable (see app/globals.css), so the .dark class on <html>
// switches the whole site. Old names (ivory/gold/maroon/charcoal) are kept so every page
// follows the theme without rewriting: ivory = page, maroon & gold = kumkum, charcoal = ink.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: v('bg'), deep: v('band') },
        surface: v('card'),
        slot: v('slot'),
        gold: { DEFAULT: v('accent'), light: v('hover'), soft: v('soft') },
        maroon: { DEFAULT: v('accent'), light: v('hover'), soft: v('soft') },
        turmeric: v('turmeric'),
        onaccent: v('onaccent'),
        band2: { DEFAULT: v('band2'), ink: v('onband2') },
        charcoal: { DEFAULT: v('ink'), muted: v('muted') },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        tamil: ['var(--font-tamil)', 'serif'],
      },
      borderRadius: { xl2: '1.25rem' },
      boxShadow: { card: '0 1px 2px rgb(0 0 0 / .04), 0 8px 24px rgb(var(--accent) / .06)' },
    },
  },
  plugins: [],
};
export default config;
