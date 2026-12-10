/** Colours/fonts mirror the original Infotute (LeBari-based) theme. Brand colours can be overridden from CMS settings via CSS variables. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: 'var(--brand-primary)',   // #43b97d green
        accent: 'var(--brand-accent)',   // #ffe00c yellow
        navy: '#0c0d24',
        teal: { DEFAULT: '#3ec7b0', pill: '#71d6c5' },
        gold: '#e9c325',
        coral: '#f9875a',
        mint: '#f6fbf8',
        sky: '#e4f6ff',
        cream: '#fff9ce',
      },
      fontFamily: { heading: 'var(--font-heading)', body: 'var(--font-body)' },
      borderRadius: { xl2: '1.25rem' },
    },
  },
};
