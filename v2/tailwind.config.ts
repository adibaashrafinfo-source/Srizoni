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
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      maxWidth: { page: "1360px" },
    },
  },
  plugins: [],
};
export default config;
