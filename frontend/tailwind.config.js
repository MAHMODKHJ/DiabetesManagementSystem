/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fff8fa',
          100: '#fdf0f5',
          200: '#F8C8DC',
          300: '#eaaec8',
          400: '#d98daf',
          500: '#B5DDF5',
          600: '#91cbe9',
          700: '#5d9cbf',
          800: '#42758f',
          900: '#31576b',
        },
        pastel: {
          pink: '#F8C8DC',
          blue: '#B5DDF5',
          yellow: '#FFF2B2',
          white: '#FFFCFA',
        },
        glucose: {
          low: '#d99a28',
          normal: '#63b89a',
          high: '#e58b92',
          veryHigh: '#bd718d',
          veryLow: '#c96f72',
        },
        medical: {
          light: '#eef8fd',
          border: '#dceaf1',
          card: '#FFFCFA',
        },
        wellness: {
          pink: '#FFF1F6',
          blue: '#DDEDF6',
          yellow: '#FFF5D7',
          mint: '#E5F1EB',
          lavender: '#EEEAFB',
          ink: '#243C4E',
        },
      },
      fontFamily: {
        sans: ['Nunito Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -14px rgba(91, 76, 99, 0.22)',
        cardHover: '0 16px 36px -14px rgba(91, 76, 99, 0.28)',
        pastel: '0 12px 32px -18px rgba(145, 203, 233, 0.72)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.35s ease-out',
        'slide-in': 'slideIn 0.32s ease-out',
        'float-in': 'floatIn 0.45s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-12px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        floatIn: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
