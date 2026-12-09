/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // A blue-slate paper, not a neutral black. Every step keeps a little chroma.
        paper: "hsl(var(--paper) / <alpha-value>)",
        "paper-2": "hsl(var(--paper-2) / <alpha-value>)",
        "paper-3": "hsl(var(--paper-3) / <alpha-value>)",
        ink: "hsl(var(--ink) / <alpha-value>)",
        "ink-2": "hsl(var(--ink-2) / <alpha-value>)",
        muted: "hsl(var(--muted) / <alpha-value>)",
        rule: "hsl(var(--rule) / <alpha-value>)",
        "rule-soft": "hsl(var(--rule-soft) / <alpha-value>)",
        "field-edge": "hsl(var(--field-edge) / <alpha-value>)",
        "focus": "hsl(var(--focus) / <alpha-value>)",
        accent: "hsl(var(--accent) / <alpha-value>)",
        "accent-deep": "hsl(var(--accent-deep) / <alpha-value>)",
        loss: "hsl(var(--loss) / <alpha-value>)",
        highlight: "hsl(var(--highlight) / <alpha-value>)",
      },
      fontFamily: {
        // All three stacks are declared as tokens in index.css; these read them,
        // so the family names exist in exactly one place.
        sans: ["var(--font-body)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-figures)"],
      },
      fontSize: {
        label: "12px",
        meta: "13px",
        body: "15px",
        title: "17px",
        section: "20px",
        page: "28px",
        readout: "44px",
      },
      letterSpacing: {
        display: "-0.03em",
      },
      boxShadow: {
        lift: "0 24px 48px -24px rgba(0, 0, 0, 0.65)",
      },
    },
  },
  plugins: [],
};