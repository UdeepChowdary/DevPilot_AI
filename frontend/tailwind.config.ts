import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Official Obsidian Engineering Console Tokens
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
        emerald: {
          brand: "var(--accent-emerald)",
          hover: "var(--accent-emerald-hover)",
          muted: "var(--accent-emerald-muted)",
        },
        blue: {
          brand: "var(--accent-blue)",
          muted: "var(--accent-blue-muted)",
        },
        // Semantic aliases used consistently across UI primitives & modules
        accent: {
          DEFAULT: "var(--accent-emerald)",
          hover: "var(--accent-emerald-hover)",
          muted: "var(--accent-emerald-muted)",
        },
        cobalt: {
          DEFAULT: "var(--accent-blue)",
          muted: "var(--accent-blue-muted)",
        },
        teal: {
          DEFAULT: "var(--accent-emerald)",
          muted: "var(--accent-emerald-muted)",
        },
        status: {
          strong: "var(--color-success)",
          "strong-bg": "var(--color-success-bg)",
          warn: "var(--color-warning)",
          "warn-bg": "var(--color-warning-bg)",
          critical: "var(--color-danger)",
          "critical-bg": "var(--color-danger-bg)",
        },
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-secondary)",
          subtle: "var(--text-muted)",
          inverse: "#090D12",
        },
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        wordmark: ["var(--font-michroma)", "var(--font-space-grotesk)", "sans-serif"],
        serif: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        panel: "10px",
        control: "6px",
        badge: "4px",
      },
      boxShadow: {
        console: "0 12px 32px -12px rgba(0, 0, 0, 0.55)",
        card: "0 1px 2px rgba(0, 0, 0, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
