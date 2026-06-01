import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0A0A0A",
        paper: "#F0EDE6",
        amber: "#F5A623"
      },
      fontFamily: {
        display: ["var(--font-bebas)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"]
      },
      keyframes: {
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%, 60%": { transform: "translateX(-6px)" },
          "40%, 80%": { transform: "translateX(6px)" }
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" }
        },
        pulseAmber: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.35)" }
        },
        loadingBar: {
          "0%": { width: "5%" },
          "100%": { width: "100%" }
        }
      },
      animation: {
        shake: "shake 360ms ease-in-out",
        marquee: "marquee 18s linear infinite",
        pulseAmber: "pulseAmber 1s ease-in-out infinite",
        loadingBar: "loadingBar 2s ease-in-out infinite alternate"
      }
    }
  },
  plugins: []
};

export default config;
