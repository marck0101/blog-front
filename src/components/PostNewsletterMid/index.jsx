import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import SubscribeForm from "../SubscribeForm";
import { pickMiddleIndex } from "./pickMiddleIndex";
import { jaAssina } from "../../utils/newsletterAssinante";

/**
 * Caixa de inscrição no meio do texto do post. Só no navegador (o HTML do prerender
 * não leva a caixa): marca um ponto entre os blocos do texto e monta o SubscribeForm
 * por portal, sem alterar o conteúdo do post. A inserção é antes da pintura
 * (useLayoutEffect), então não há pulo de layout. `html` muda → escolhe de novo.
 */
export default function PostNewsletterMid({ contentRef, html, enabled = true, postSlug, postCategory, box = {} }) {
  const [host, setHost] = useState(null);
  // Quem já assina não ganha a caixa no meio do texto (nem o espaço dela)
  const [assinante] = useState(jaAssina);

  useLayoutEffect(() => {
    const root = contentRef.current;
    if (!root || !enabled || assinante) return undefined;
    const index = pickMiddleIndex([...root.children]);
    if (index === -1) return undefined;
    const slot = document.createElement("div");
    slot.className = "not-prose my-10";
    slot.setAttribute("data-newsletter-slot", "meio");
    slot.setAttribute("data-nosnippet", "");
    root.insertBefore(slot, root.children[index]);
    setHost(slot);
    return () => {
      slot.remove();
      setHost(null);
    };
  }, [contentRef, html, enabled, assinante]);

  if (!host) return null;
  return createPortal(
    <SubscribeForm
      location="post_meio"
      postCategory={postCategory}
      postSlug={postSlug}
      compact
      posicao="meio"
      anchorId="assinar-meio"
      title="Receba o próximo por e-mail"
      promessa={box.promessa}
      isca={box.isca}
      iscaUrl={box.iscaUrl}
    />,
    host
  );
}
