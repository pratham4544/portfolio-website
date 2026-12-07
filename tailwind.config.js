// Design tokens follow an "engineer's notebook" direction: warm paper and ink
// neutrals, a mono partner for meta, and green reserved for the live-site dot.
// Built with guidance from unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Inter'", 'system-ui', 'sans-serif'],
        mono: ["'JetBrains Mono'", 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        black: '#1a1815',
        white: '#fdfcfa',
        paper: { DEFAULT: '#f7f5f0', card: '#fdfcfa', raised: '#efece5' },
        ink: { DEFAULT: '#1a1815', 2: '#5e5850', 3: '#756e63' },
        night: { DEFAULT: '#151412', card: '#1c1a18', raised: '#262421' },
        chalk: { DEFAULT: '#efe9de', 2: '#aaa398', 3: '#8a847a' },
        live: { DEFAULT: '#15803d', dark: '#4cc38a' },
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
