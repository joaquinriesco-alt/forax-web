import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tinta: '#101418',
        gris: '#4A5462',
        linea: '#D9DEE6',
        niebla: '#F2F4F7',
        azul: '#2563EB',
        marino: '#1E3A8A',
      },
      fontFamily: {
        sans: ['"Outfit Variable"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      maxWidth: { pagina: '1200px' },
    },
  },
  plugins: [],
};
export default config;
