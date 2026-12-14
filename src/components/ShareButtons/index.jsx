import { useEffect, useState } from "react";

// Menu nativo só em telas de toque (no desktop o do navegador é ruim)
const hasNativeShare = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.share === "function" &&
  window.matchMedia("(pointer: coarse)").matches;
import { Check, Link2, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { Facebook, Linkedin } from "../BrandIcons";
import { networkUrl, recordShare, shareUrl } from "../../utils/share";

// "X" sem ícone de marca no lucide: a letra resolve
const XIcon = ({ size = 16 }) => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const NETWORKS = [
  { channel: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { channel: "linkedin", label: "LinkedIn", Icon: Linkedin },
  { channel: "x", label: "X", Icon: XIcon },
  { channel: "facebook", label: "Facebook", Icon: Facebook },
  { channel: "telegram", label: "Telegram", Icon: Send },
  { channel: "email", label: "Email", Icon: Mail },
];

const buttonClass =
  "inline-flex items-center justify-center w-9 h-9 rounded-full border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:text-blue-600 hover:border-blue-300 dark:hover:text-blue-400 transition";

/**
 * Compartilhar o post. Cada canal leva um link com UTM próprio
 * (Padrão de UTM 1.2: utm_source=<rede>&utm_medium=social&utm_content=topo|fim), então dá para ver no painel quantos
 * compartilharam e quantas visitas cada canal trouxe.
 * location: onde estão os botões ("post_top" | "post_bottom"), vai para o GA4.
 */
export default function ShareButtons({ post, location = "post", title = "Compartilhar" }) {
  const [copied, setCopied] = useState(false);
  const position = location === "post_bottom" ? "fim" : "topo";
  const [canNativeShare] = useState(hasNativeShare);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copyLink = async () => {
    const url = shareUrl(post.slug, "copy", position);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copie o link:", url);
    }
    setCopied(true);
    recordShare(post, "copy", location);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: post.title, url: shareUrl(post.slug, "native", position) });
      recordShare(post, "native", location);
    } catch {
      /* cancelado pela pessoa */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-600 dark:text-gray-300 mr-1">{title}</span>

      {canNativeShare && (
        <button type="button" onClick={nativeShare} className={buttonClass} aria-label="Compartilhar" title="Compartilhar">
          <Share2 size={16} />
        </button>
      )}

      {NETWORKS.map((network) => (
        <a
          key={network.channel}
          href={networkUrl(network.channel, { url: shareUrl(post.slug, network.channel, position), title: post.title })}
          target={network.channel === "email" ? undefined : "_blank"}
          rel="noopener noreferrer"
          onClick={() => recordShare(post, network.channel, location)}
          className={buttonClass}
          aria-label={`Compartilhar no ${network.label}`}
          title={network.label}
        >
          <network.Icon size={16} />
        </a>
      ))}

      <button
        type="button"
        onClick={copyLink}
        className={`${buttonClass} ${copied ? "text-green-600 border-green-300 dark:text-green-400" : ""}`}
        aria-label={copied ? "Link copiado" : "Copiar link"}
        title={copied ? "Link copiado" : "Copiar link"}
      >
        {copied ? <Check size={16} /> : <Link2 size={16} />}
      </button>
      <span role="status" className="sr-only">{copied ? "Link copiado" : ""}</span>
    </div>
  );
}
