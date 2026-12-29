/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,jsx,mdx}",
    "./src/components/**/*.{js,jsx,mdx}",
    "./src/app/**/*.{js,jsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // SkillBarter Palette via RGB CSS variables (supports Tailwind /opacity modifiers)
        forest: {
          50: "rgb(var(--forest-50) / <alpha-value>)",
          100: "rgb(var(--forest-100) / <alpha-value>)",
          200: "rgb(var(--forest-200) / <alpha-value>)",
          300: "rgb(var(--forest-300) / <alpha-value>)",
          400: "rgb(var(--forest-400) / <alpha-value>)",
          500: "rgb(var(--forest-500) / <alpha-value>)", // Secondary Green #39745A
          600: "rgb(var(--forest-600) / <alpha-value>)", // Primary Forest Green #174D3A
          700: "rgb(var(--forest-700) / <alpha-value>)", // Deep Green #103B2D
          800: "rgb(var(--forest-800) / <alpha-value>)",
          900: "rgb(var(--forest-900) / <alpha-value>)",
        },
        // Muted Orange Accent (#D98B45)
        terra: {
          50: "rgb(var(--accent-50) / <alpha-value>)",
          100: "rgb(var(--accent-100) / <alpha-value>)",
          200: "rgb(var(--accent-200) / <alpha-value>)",
          300: "rgb(var(--accent-300) / <alpha-value>)",
          400: "rgb(var(--accent-400) / <alpha-value>)",
          500: "rgb(var(--accent-500) / <alpha-value>)", // Muted Orange #D98B45
          600: "rgb(var(--accent-600) / <alpha-value>)",
          700: "rgb(var(--accent-700) / <alpha-value>)",
        },
        paper: {
          DEFAULT: "rgb(var(--bg) / <alpha-value>)",             // Warm Ivory #F8F6EF
          card: "rgb(var(--surface) / <alpha-value>)",           // White #FFFFFF
          subtle: "rgb(var(--surface-subtle) / <alpha-value>)",
          muted: "rgb(var(--surface-muted) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--text) / <alpha-value>)",               // Charcoal #242B27
          secondary: "rgb(var(--text-secondary) / <alpha-value>)",   // #68736C
          muted: "rgb(var(--text-muted) / <alpha-value>)",
          faint: "rgb(var(--text-faint) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--border) / <alpha-value>)",             // #E3E8E2
          strong: "rgb(var(--border-strong) / <alpha-value>)",
        },
        slateTeal: {
          50: "#EEF4F3",
          100: "#D5E4E1",
          200: "#B2CCC7",
          600: "#2E5E58",
          700: "#224743",
        },
        ochre: {
          50: "#FCF5EC",
          100: "#F7E6CF",
          200: "#EED0A6",
          600: "#B46F2B",
          700: "#8F561E",
        },
        brick: {
          50: "#FBEFEF",
          100: "#F3D6D6",
          600: "#9E2A2B",
          700: "#7D2021",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(36, 43, 39, 0.04), 0 4px 12px rgba(36, 43, 39, 0.03)",
        card: "0 1px 2px rgba(36, 43, 39, 0.04)",
        lifted: "0 10px 30px rgba(36, 43, 39, 0.07), 0 2px 6px rgba(36, 43, 39, 0.03)",
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
      },
    },
  },
  plugins: [],
};
