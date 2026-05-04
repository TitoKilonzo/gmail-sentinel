export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        google: {
          blue: "#1a73e8",
          red: "#d93025",
          yellow: "#fbbc05",
          green: "#188038",
          grey: {
            50: "#fafafa",
            100: "#f1f3f4",
            200: "#e8eaed",
            300: "#d2d4d9",
            400: "#9aa0a6",
            500: "#5f6368",
            600: "#3c4043",
            700: "#202124",
            800: "#171717",
            900: "#0f1113"
          }
        }
      },
      boxShadow: {
        card: "0 20px 50px rgba(15, 23, 42, 0.08)",
      }
    }
  },
  plugins: [],
};
