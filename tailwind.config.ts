import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        museum: {
          50: '#F7F6F1',
          100: '#EDF2EE',
          200: '#D8E3DB',
          300: '#B5C8BA',
          500: '#3E5E4A',
          600: '#2F4838',
          700: '#23372A',
          800: '#1C2B21',
          900: '#142018',
        },
        cream: {
          DEFAULT: '#F7F6F1',
          100: '#F7F6F1',
          200: '#EAE7DF',
        },
        gold: {
          50: '#F7F1E3',
          100: '#EFE3C6',
          400: '#C9A96E',
          500: '#B59150',
          600: '#9A783C',
        },
        ink: {
          900: '#1F2421',
          700: '#3D4540',
          500: '#5C645E',
          400: '#848D87',
        },
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'var(--font-noto-armenian)',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
