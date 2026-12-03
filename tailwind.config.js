import typography from "@tailwindcss/typography";

/** @type {import('tailwindcss').Config} */
// Escalas gray, blue, amber e orange lidas de variáveis (src/styles/relatorio.css). Sem a classe
// "relatorio" no <html> (painel /admin, Jornal, Terminal) valem os valores
// originais do Tailwind, depois da vírgula.
const escala = (nome, valores) =>
  Object.fromEntries(
    Object.entries(valores).map(([passo, rgb]) => [passo, `rgb(var(--${nome}-${passo}, ${rgb}) / <alpha-value>)`]),
  );
const GRAY = { 50: "249 250 251", 100: "243 244 246", 200: "229 231 235", 300: "209 213 219", 400: "156 163 175", 500: "107 114 128", 600: "75 85 99", 700: "55 65 81", 800: "31 41 55", 900: "17 24 39", 950: "3 7 18" };
const BLUE = { 50: "239 246 255", 100: "219 234 254", 200: "191 219 254", 300: "147 197 253", 400: "96 165 250", 500: "59 130 246", 600: "37 99 235", 700: "29 78 216", 800: "30 64 175", 900: "30 58 138", 950: "23 37 84" };

const AMBER = { 50: "255 251 235", 100: "254 243 199", 200: "253 230 138", 300: "252 211 77", 400: "251 191 36", 500: "245 158 11", 600: "217 119 6", 700: "180 83 9", 800: "146 64 14", 900: "120 53 15", 950: "69 26 3" };
const ORANGE = { 50: "255 247 237", 100: "255 237 213", 200: "254 215 170", 300: "253 186 116", 400: "251 146 60", 500: "249 115 22", 600: "234 88 12", 700: "194 65 12", 800: "154 52 18", 900: "124 45 18", 950: "67 20 7" };

export default {
  darkMode: "class", // ✅ A ÚNICA COISA OBRIGATÓRIA

  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],

  theme: {
    extend: {
      colors: { gray: escala("g", GRAY), blue: escala("b", BLUE), amber: escala("a", AMBER), orange: escala("o", ORANGE) },
      typography: {
        dark: {
          css: {
            color: "#e5e7eb", // gray-200
            h1: { color: "#f9fafb" },
            h2: { color: "#f9fafb" },
            h3: { color: "#f9fafb" },
            strong: { color: "#f9fafb" },
            a: { color: "#93c5fd" },
            blockquote: {
              borderLeftColor: "#374151",
              color: "#d1d5db",
            },
          },
        },
      },
    },
  },

  plugins: [typography],
};


// module.exports = {
//   content: ["./index.html", "./src/**/*.{js,jsx}"],
//   theme: {
//     extend: {},
//   },
//   plugins: [
//     require("@tailwindcss/typography"),
//   ],
// };
