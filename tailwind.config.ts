import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#E8F4EC",
          500: "#2E8B57",
          600: "#27774b",
          900: "#174D35",
        },
        canvas: "#F8FAF8",
        ink: "#202923",
        muted: "#69756D",
        line: "#DCE6DF",
      },
      borderRadius: { xl: "0.9rem", "2xl": "1.25rem" },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(23,77,53,.06), 0 4px 16px rgba(23,77,53,.05)" },
    },
  },
  plugins: [],
};

export default config;
