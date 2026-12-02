import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";

// O JS da enquete só baixa quando ela chega perto da tela
const Poll = lazy(() => import("./index"));

const POLL_KEY = /^[a-z0-9-]{3,60}$/;
const SELECTOR = "div[data-poll]";

// Um marcador <div data-poll="chave"> do texto do post: espera aparecer na tela
// antes de montar a enquete (e antes de chamar a API)
function PollSlot({ host, pollKey }) {
  // Sem IntersectionObserver (navegador antigo): mostra direto
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (visible) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [host, visible]);

  if (!visible) return null;
  return (
    <Suspense fallback={null}>
      <Poll pollKey={pollKey} onUnavailable={() => host.setAttribute("data-poll-state", "off")} />
    </Suspense>
  );
}

/**
 * Monta cada enquete do texto do post (div[data-poll]) por portal, sem mexer no HTML do
 * post. `html` muda → procura de novo. Recurso desligado: some o espaço reservado.
 */
export default function PostPolls({ contentRef, html, enabled = true }) {
  const [hosts, setHosts] = useState([]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const found = [...root.querySelectorAll(SELECTOR)].filter((el) => POLL_KEY.test(el.getAttribute("data-poll") || ""));
    found.forEach((el) => {
      if (enabled) el.removeAttribute("data-poll-state");
      else el.setAttribute("data-poll-state", "off");
    });
    setHosts(enabled ? found : []);
  }, [contentRef, html, enabled]);

  return hosts.map((host) => createPortal(<PollSlot host={host} pollKey={host.getAttribute("data-poll")} />, host, host.getAttribute("data-poll")));
}
