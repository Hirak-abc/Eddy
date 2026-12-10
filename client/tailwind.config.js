/** @type {import('tailwindcss').Config} */
// Light-first design system; dark mode is applied by src/styles/dark.css. See docs/design.md.
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      colors: {
        background: 'var(--background, #F5F7FB)',
        foreground: 'var(--foreground, #0F172A)',
        ink: 'var(--foreground, #0F172A)',
        card: {
          DEFAULT: 'var(--card, #FFFFFF)',
          foreground: 'var(--card-foreground, #0F172A)',
        },
        muted: {
          DEFAULT: 'var(--muted, #F1F5F9)',
          foreground: 'var(--muted-foreground, #64748B)',
        },
        border: 'var(--border, #E2E8F0)',
        // Accent scale driven by CSS variables: blue by default (customer, landing),
        // indigo inside `.theme-owner` (Business Owner workspace). See docs/design.md.
        brand: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => [
            shade,
            `rgb(var(--brand-${shade}) / <alpha-value>)`,
          ])
        ),
        primary: {
          DEFAULT: 'rgb(var(--brand-600) / <alpha-value>)',
          hover: 'rgb(var(--brand-700) / <alpha-value>)',
          soft: 'rgb(var(--brand-50) / <alpha-value>)',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#0F172A', // Navy ink
          foreground: '#FFFFFF',
        },
        accent: {
          blue: '#2563EB',
          emerald: '#10B981',
          amber: '#F59E0B',
          sky: '#0EA5E9',
          rose: '#F43F5E',
        },
      },
      borderRadius: {
        lg: 'var(--radius, 0.75rem)',
        md: 'calc(var(--radius, 0.75rem) - 2px)',
        sm: 'calc(var(--radius, 0.75rem) - 4px)',
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 1px 3px rgb(15 23 42 / 0.06)',
        'card-hover': '0 4px 12px rgb(15 23 42 / 0.08), 0 2px 4px rgb(15 23 42 / 0.04)',
        nav: '0 -4px 20px rgb(15 23 42 / 0.06)',
      },
    },
  },
  plugins: [],
};
