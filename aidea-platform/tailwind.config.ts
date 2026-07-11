import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './modules/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // shadcn/ui CSS-variable-based colors (required by all shadcn components)
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        // AIDEA brand palette — Happiest Minds corporate colours
        brand: {
          DEFAULT: '#E31E24',
          dark: '#B31A1F',
          light: '#F9E5E5',
        },
        surface: {
          DEFAULT: '#FAFAFA',
          elevated: '#FFFFFF',
          sunken: '#F4F4F5',
        },
        maturity: {
          p10: '#EF4444',
          p20: '#F97316',
          p30: '#EAB308',
          p40: '#22C55E',
        },
        priority: {
          quickWin: '#22C55E',
          strategicBet: '#3B82F6',
          foundation: '#F59E0B',
          defer: '#9CA3AF',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'loading-bar': {
          '0%': { transform: 'scaleX(0)' },
          '60%': { transform: 'scaleX(0.8)' },
          '100%': { transform: 'scaleX(0.95)' },
        },
      },
      animation: {
        'loading-bar': 'loading-bar 8s cubic-bezier(0.15, 0.5, 0.5, 0.85) forwards',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
