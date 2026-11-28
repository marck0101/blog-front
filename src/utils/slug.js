import slugify from "slugify";

// Prévia do slug no editor, antes de salvar. A API gera o slug de verdade; aqui só
// a mesma conta (slugify, minúsculas, strict). src/utils/contracts/slug-cases.json é
// igual ao do blog-backend e um teste confere as duas implementações (DUP-05).
export const slugFromTitle = (title) => slugify(title || "", { lower: true, strict: true });
