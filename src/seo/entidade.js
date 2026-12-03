// Entidade única de marck0101 (P-20261201-09, item 2). Mesmo negócio, mesma pessoa e mesmo
// telefone nos 4 sites (blog, portfólio, catálogo e LP). Mexeu aqui? Replique nos outros 3 repos
// (cada um tem o seu entidade.*) e rode o teste de entidade de cada um.
// Decisão do Marcos (01/12/2026): Perfil da Empresa só com área de atendimento, SEM endereço
// público. Por isso o negócio não tem address; a localização vai em areaServed.

import { WHATSAPP_NUMBER } from "../config/contato.js";

export const PORTFOLIO_URL = "https://marck0101.com.br/";
export const SERVICES_SITE_URL = "https://servicos.marck0101.com.br/";
export const BLOG_URL = "https://blog.marck0101.com.br/";
// Blog satélite no Blogger (02/12/2026): mesmo autor, usa o @id #person no JSON-LD dele
export const BLOG_SATELITE_URL = "https://marck0101.blogspot.com/";

export const PERSON_ID = `${PORTFOLIO_URL}#person`;
export const NEGOCIO_ID = `${PORTFOLIO_URL}#negocio`;

export const NEGOCIO_NOME = "marck0101";
// Mesmo número do botão de WhatsApp (src/config/contato.js), em formato E.164
export const NEGOCIO_TELEFONE = `+${WHATSAPP_NUMBER}`;
// Texto exato do Perfil da Empresa para a área de atuação (rodapé/contato, quando existir)
export const AREA_ATUACAO_TEXTO = "Santa Rosa/RS e região noroeste, atendimento em todo o Brasil";

export const AREA_SERVIDA = [
  { "@type": "City", name: "Santa Rosa", containedInPlace: { "@type": "State", name: "Rio Grande do Sul" } },
  { "@type": "AdministrativeArea", name: "Região noroeste do Rio Grande do Sul" },
  { "@type": "Country", name: "Brasil" },
];

// Link público do Perfil da Empresa (Google). AINDA NÃO CHEGOU: vazio, não entra no sameAs.
// Quando o Marcos mandar, é só preencher esta linha (ex.: "https://g.page/...") nos 4 repos.
export const PERFIL_EMPRESA_URL = "";
const perfil = PERFIL_EMPRESA_URL ? [PERFIL_EMPRESA_URL] : [];

// Mesma lista nos 4 sites, na mesma ordem
export const PESSOA_SAME_AS = [
  "https://www.linkedin.com/in/marcos-henrique-corr%C3%AAa-618392209/",
  "https://github.com/marck0101",
  PORTFOLIO_URL,
  BLOG_URL,
  SERVICES_SITE_URL,
  BLOG_SATELITE_URL,
  ...perfil,
];

export const NEGOCIO = {
  "@type": "ProfessionalService",
  "@id": NEGOCIO_ID,
  name: NEGOCIO_NOME,
  url: SERVICES_SITE_URL,
  telephone: NEGOCIO_TELEFONE,
  areaServed: AREA_SERVIDA,
  founder: { "@id": PERSON_ID },
  ...(perfil.length ? { sameAs: perfil } : {}),
};
