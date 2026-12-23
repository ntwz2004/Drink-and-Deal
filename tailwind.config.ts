import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', "system-ui", "sans-serif"],
        display: ['"Anuphan"', '"Fraunces"', '"IBM Plex Sans Thai"', "system-ui", "sans-serif"],
        serif: ['"Fraunces"', '"Anuphan"', "Georgia", "serif"],
      },
      colors: {
        "card-red": "hsl(var(--card-red))",
        "card-black": "hsl(var(--card-black))",
        "card-face": "hsl(var(--card-face))",
        felt: {
          deep: "hsl(var(--felt-deep))",
          header: "hsl(var(--felt-header))",
          sheet: "hsl(var(--felt-sheet))",
          surface: "hsl(var(--felt-surface))",
          DEFAULT: "hsl(var(--background))",
          elevated: "hsl(var(--felt-elevated))",
          raised: "hsl(var(--card))",
          banner: "hsl(var(--felt-banner))",
          hover: "hsl(var(--felt-hover))",
          rail: "hsl(var(--felt-rail))",
        },
        overlay: "hsl(var(--overlay))",
        safe: {
          DEFAULT: "hsl(var(--safe))",
          foreground: "hsl(var(--safe-foreground))",
        },
        "danger-soft": "hsl(var(--danger-soft))",
        ivory: {
          DEFAULT: "hsl(var(--ivory))",
          muted: "hsl(var(--ivory-muted))",
          edge: "hsl(var(--ivory-edge))",
        },
        brass: {
          DEFAULT: "hsl(var(--primary))",
          light: "hsl(var(--brass-light))",
          dark: "hsl(var(--brass-dark))",
        },
        lacquer: {
          DEFAULT: "hsl(var(--accent))",
          deep: "hsl(var(--lacquer-deep))",
          edge: "hsl(var(--lacquer-edge))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        tabletop: "0 18px 42px -18px rgba(3, 10, 7, 0.85), inset 0 1px 0 rgba(246, 241, 227, 0.08)",
        "tabletop-well": "inset 0 2px 10px rgba(2, 9, 6, 0.72), 0 1px 0 rgba(246, 241, 227, 0.05)",
        "card-physical": "0 2px 3px rgba(6, 16, 11, 0.35), 0 20px 38px -12px rgba(2, 8, 5, 0.78)",
        "brass-press": "0 3px 0 0 hsl(39 66% 32%), 0 10px 22px -10px rgba(2, 8, 5, 0.8)",
        "brass-pressed": "0 1px 0 0 hsl(39 66% 32%), 0 4px 10px -6px rgba(2, 8, 5, 0.8)",
        "lacquer-press": "0 3px 0 0 hsl(0 64% 26%), 0 10px 22px -10px rgba(2, 8, 5, 0.8)",
        "lacquer-pressed": "0 1px 0 0 hsl(0 64% 26%), 0 4px 10px -6px rgba(2, 8, 5, 0.8)",
        "felt-press": "0 2px 0 0 hsl(154 52% 5%), 0 6px 14px -8px rgba(2, 8, 5, 0.75)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
