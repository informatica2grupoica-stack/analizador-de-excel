import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          200: "#b9d0ff",
          300: "#8eb2ff",
          400: "#5f8bff",
          500: "#3a63f5",
          600: "#2848d6",
          700: "#1f39ab",
          800: "#1d3187",
          900: "#1c2c6b",
        },
      },
    },
  },
  plugins: [],
};

export default config;
