import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Graphite Neutral × Signal Coral Design System (RGB alpha-value enabled!)
        canvas: "var(--bg-background)",
        sidebar: "var(--bg-sidebar)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        inset: "var(--bg-inset)",
        codebg: "var(--bg-code)",
        line: {
          subtle: "var(--border-subtle)",
          DEFAULT: "var(--border-default)",
          strong: "var(--border-strong)",
        },
        coral: {
          DEFAULT: "rgb(var(--accent-coral-rgb) / <alpha-value>)",
          hover: "var(--accent-coral-hover)",
          muted: "var(--accent-coral-muted)",
        },
        // Semantic aliases mapped cleanly so every primitive & module supports /opacity modifiers
        sage: {
          DEFAULT: "rgb(var(--accent-coral-rgb) / <alpha-value>)",
          hover: "var(--accent-coral-hover)",
          muted: "var(--accent-coral-muted)",
        },
        ice: {
          DEFAULT: "rgb(var(--accent-ice-rgb) / <alpha-value>)",
          muted: "var(--accent-ice-muted)",
          soft: "rgb(var(--accent-sky-rgb) / <alpha-value>)",
        },
        emerald: {
          brand: "rgb(var(--accent-coral-rgb) / <alpha-value>)",
          hover: "var(--accent-coral-hover)",
          muted: "var(--accent-coral-muted)",
        },
        blue: {
          brand: "rgb(var(--accent-ice-rgb) / <alpha-value>)",
          muted: "var(--accent-ice-muted)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent-coral-rgb) / <alpha-value>)",
          hover: "var(--accent-coral-hover)",
          muted: "var(--accent-coral-muted)",
        },
        cobalt: {
          DEFAULT: "rgb(var(--accent-ice-rgb) / <alpha-value>)",
          muted: "var(--accent-ice-muted)",
        },
        teal: {
          DEFAULT: "rgb(var(--accent-coral-rgb) / <alpha-value>)",
          muted: "var(--accent-coral-muted)",
        },
        status: {
          strong: "rgb(var(--color-success-rgb) / <alpha-value>)",
          "strong-bg": "var(--color-success-bg)",
          warn: "rgb(var(--color-warning-rgb) / <alpha-value>)",
          "warn-bg": "var(--color-warning-bg)",
          critical: "rgb(var(--color-danger-rgb) / <alpha-value>)",
          "critical-bg": "var(--color-danger-bg)",
          info: "rgb(var(--accent-sky-rgb) / <alpha-value>)",
          "info-bg": "var(--color-info-bg)",
        },
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-secondary)",
          subtle: "var(--text-muted)",
          inverse: "#09090B",
        },
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "var(--font-dm-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        wordmark: ["var(--font-michroma)", "var(--font-space-grotesk)", "sans-serif"],
        serif: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        panel: "12px",
        control: "8px",
        badge: "5px",
      },
      boxShadow: {
        console: "0 24px 64px -20px rgba(0, 0, 0, 0.85)",
        card: "0 1px 2px rgba(0, 0, 0, 0.4)",
      },
    },
  },
  plugins: [],
};

export default config;
