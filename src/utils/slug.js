import slugify from "slugify";

// Símbolos em português antes do slugify, que por padrão usa inglês ("and", "dollar",
// "percent"). Igual ao app/utils/slug.js do blog-backend (decisão do Marcos, 28/11/2026).
const SIMBOLOS_PT = [
  [/R\$/g, " reais "],
  [/&/g, " e "],
  [/%/g, " por cento "],
];

// Prévia do slug no editor, antes de salvar. A API gera o slug de verdade; aqui só
// a mesma conta (slugify, minúsculas, strict). src/utils/contracts/slug-cases.json é
// igual ao do blog-backend e um teste confere as duas implementações (DUP-05).
export const slugFromTitle = (title) =>
  slugify(
    SIMBOLOS_PT.reduce((t, [re, troca]) => t.replace(re, troca), String(title || "")),
    { lower: true, strict: true }
  );
