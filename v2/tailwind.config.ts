import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        srizoni: {
          navy: "#1B3A7D",
          "navy-dark": "#0f2563",
          // Text-safe orange (white on it 5.2:1, on the grey page 4.8:1). The original brand orange failed contrast at 2.8:1; keep it for decoration only.
          orange: "#C2410C",
          "orange-bright": "#F97316",
          "orange-dark": "#9A3412",
          green: "#14733A", // was #22A851 (3.1:1 with white text)
          gold: "#E5A100", // backgrounds with dark text only
          "gold-aa": "#8A5C00", // gold-coloured text
          pink: "#D0125F", // was #E5156B (4.1:1 on the page grey)
          mint: "#4ADE80",
          blue: "#1D4ED8",
          bg: "#F5F5F5",
          ink: "#1A1A1A",
          muted: "#666666",
          faint: "#6B6B6B",
        },
        // Dashboard tokens (admin, seller, account). Values live in globals.css as RGB channels on .dash, so each role
        // can set its own accent and a dark theme can swap them all; opacity modifiers (bg-dash-accent/10) still work.
        dash: Object.fromEntries(["canvas", "surface", "subtle", "line", "ink", "muted", "accent", "accent-soft", "cta", "cta-dark", "success", "success-soft", "warning", "warning-soft", "danger", "danger-soft", "info", "info-soft", "on-fill"].map((k) => [k, `rgb(var(--dash-${k}) / <alpha-value>)`])),
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      maxWidth: { page: "1360px" },
      boxShadow: {
        "dash-xs": "0 1px 2px rgb(16 24 40 / 0.05)",
        "dash-sm": "0 2px 8px -2px rgb(16 24 40 / 0.10), 0 1px 2px rgb(16 24 40 / 0.06)",
        "dash-lg": "0 16px 32px -12px rgb(16 24 40 / 0.18), 0 4px 8px -4px rgb(16 24 40 / 0.08)",
        "dash-xl": "0 28px 56px -16px rgb(16 24 40 / 0.28)",
      },
    },
  },
  plugins: [],
};
export default config;
