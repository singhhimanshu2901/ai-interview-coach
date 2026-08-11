import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1B1830",      // deep plum-navy — primary background
        parchment: "#F6F1E7", // warm off-white — content surfaces
        ember: "#FFB454",     // warm amber-gold — primary accent / CTAs
        signal: "#4ADE80",    // confidence green — score/positive indicators
        rust: "#E4572E",      // alert/weakness indicator
        mist: "#8B87A6"       // muted secondary text on ink
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
