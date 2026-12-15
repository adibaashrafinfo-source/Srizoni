import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        srizoni: {
          navy: "#1B3A7D",
          "navy-dark": "#0f2563",
          orange: "#F97316",
          "orange-dark": "#ea580c",
          green: "#22A851",
          gold: "#E5A100",
          pink: "#E5156B",
          mint: "#4ADE80",
          blue: "#2563EB",
          bg: "#F5F5F5",
          ink: "#1A1A1A",
          muted: "#666666",
          faint: "#999999",
        },
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      maxWidth: { page: "1360px" },
    },
  },
  plugins: [],
};
export default config;
