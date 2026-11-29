/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        overlay: '0 10px 30px -6px rgba(28, 25, 23, 0.16), 0 4px 12px -4px rgba(28, 25, 23, 0.08)',
      },
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        'surface-muted': 'var(--color-surface-muted)',
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        line: 'var(--color-line)',
        'line-strong': 'var(--color-line-strong)',
        brand: 'var(--color-brand)',
        'brand-hover': 'var(--color-brand-hover)',
        'brand-soft': 'var(--color-brand-soft)',
        'brand-ink': 'var(--color-brand-ink)',
        success: 'var(--color-success)',
        'success-soft': 'var(--color-success-soft)',
        warning: 'var(--color-warning)',
        'warning-soft': 'var(--color-warning-soft)',
        danger: 'var(--color-danger)',
        'danger-soft': 'var(--color-danger-soft)',
        info: 'var(--color-info)',
        'info-soft': 'var(--color-info-soft)',
        primary: {
          50: '#fcf8f2',
          100: '#f8eedf',
          200: '#f0d9bd',
          300: '#e5be91',
          400: '#d79c62',
          500: '#ce803d',
          600: '#c06b33',
          700: '#9f512c',
          800: '#80422a',
          900: '#683725',
          950: '#381a12',
        },
      },
    },
  },
  plugins: [],
}
