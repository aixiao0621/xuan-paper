import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        paper: {
          light: "#F8F8F6",
          dark: "#EBE4E1",
        },
        ink: {
          DEFAULT: "#231E1E",
          light: "#3D3535",
          dark: "#1A1515",
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      fontFamily: {
        chinese: ["'Noto Serif SC'", "'Songti SC'", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
