import SubscribeForm from ".";
import { useNewsletterBox } from "../../utils/features";

// Caixa do fim das páginas de lista (home, temas e seasons): a versão compacta, só com e-mail,
// e a mesma promessa da caixa do post (decisão do Marcos de 29/12/2026, achado 5 da auditoria
// de inscrição). O formulário com nome e 7 temas misturava públicos; "Escolher temas" continua
// abrindo a escolha para quem quiser.
export default function InscricaoFimLista({ location }) {
  const { promessa } = useNewsletterBox();
  return <SubscribeForm location={location} compact title="Receba os próximos artigos por e-mail" promessa={promessa} />;
}
