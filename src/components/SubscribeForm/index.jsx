import { useEffect, useRef, useState } from "react";
import SubscriberService from "../../services/subscriber.service";
import { trackEvent } from "../../utils/analytics";
import { getAttribution } from "../../utils/attribution";
import { jaAssina, marcarAssinante } from "../../utils/newsletterAssinante";
import { Loading, Skeleton } from "../Skeleton";

// Só o formato básico (algo@algo.algo); a regra completa é a do backend (isEmail)
const EMAIL_FORMATO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// location: onde o formulário está ("home" | "home_topo" | "post" | "post_topo" | "post_meio" | "tema" | "season" | "seasons"),
// para comparar conversão por página. Toda página nova passa o seu: o padrão "home" mistura as origens
// postSlug: post em que a pessoa assinou (métrica "posts que mais geram assinantes")
// compact: uma linha (email + botão, todos os temas); "Escolher temas" abre o completo
// posicao: onde no post ("topo" | "meio" | "fim"); vai no evento newsletter_subscribe
// title/promessa/isca/iscaUrl: texto da caixa do meio do post (Recursos, no painel)
// anchorId: id da seção (a do fim é "assinar", o link do topo leva até ela)
export default function SubscribeForm({
  location = "home",
  postCategory,
  postSlug,
  compact = false,
  posicao,
  title,
  promessa,
  isca,
  iscaUrl,
  anchorId = "assinar",
}) {
  const [expanded, setExpanded] = useState(!compact);
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [catLoading, setCatLoading] = useState(true);
  const [status, setStatus] = useState(null); // null | "success" | "duplicate" | "error"
  const [catError, setCatError] = useState(false);
  const started = useRef(false);
  // Já assinou neste navegador (inscrição feita ou e-mail já cadastrado): vale o estado de
  // quando a caixa montou, para a mensagem de sucesso não sumir logo depois de assinar
  const [assinante] = useState(jaAssina);

  // Primeira interação com o formulário: base do funil começou → assinou
  const handleFormStart = () => {
    if (started.current) return;
    started.current = true;
    trackEvent("newsletter_form_start", {
      form_location: location,
      post_category: postCategory,
      ...(postSlug && posicao ? { post_slug: postSlug, posicao } : {}),
    });
  };

  useEffect(() => {
    if (assinante) return;
    SubscriberService.getCategories()
      .then((cats) => {
        setCategories(cats);
        setSelected(cats.map((c) => c.slug));
      })
      .catch(() => setCatError(true))
      .finally(() => setCatLoading(false));
  }, [assinante]);

  const toggleCategory = (slug) => {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selected.length === 0) return;
    // Formato conferido aqui também: e-mail com erro de digitação ganha o aviso certo na hora,
    // sem gastar uma das 5 tentativas por IP do backend
    if (!EMAIL_FORMATO.test(email.trim())) {
      setStatus("invalid");
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      const { status: httpStatus } = await SubscriberService.subscribeWithStatus({
        email,
        name: name.trim() || undefined,
        categories: selected,
        source: {
          ...getAttribution(),
          location,
          path: window.location.pathname,
          post: postSlug || "",
        },
      });

      // generate_lead = evento recomendado do GA4 para lead (marcar como evento-chave)
      trackEvent(
        "generate_lead",
        {
          lead_source: "newsletter",
          form_location: location,
          post_category: postCategory,
          categories_count: selected.length,
        },
        { pixel: "Lead", pixelParams: { content_name: "newsletter", content_category: postCategory } }
      );

      // Inscrição confirmada pelo backend (200/201): só aqui, nunca no clique
      if (postSlug && posicao && httpStatus >= 200 && httpStatus < 300) {
        trackEvent("newsletter_subscribe", { post_slug: postSlug, posicao });
      }

      marcarAssinante();
      setStatus("success");
      setName("");
      setEmail("");
      setSelected([]);
    } catch (err) {
      if (err?.response?.status === 409) {
        marcarAssinante();
        setStatus("duplicate");
      } else if (err?.response?.status === 400 || err?.response?.status === 422) {
        setStatus("invalid");
      } else if (err?.response?.status === 429) {
        setStatus("rate");
      } else {
        setStatus("error");
      }
    } finally {
      setLoading(false);
    }
  };

  // Quem já assina não vê a caixa de novo. Fica só uma linha com a âncora, para o link
  // "#assinar" do cabeçalho continuar levando a algum lugar (a caixa do meio nem monta)
  if (assinante && status === null) {
    return (
      <section id={anchorId} className="scroll-mt-20 text-sm text-gray-500 dark:text-gray-300" data-testid="newsletter-ja-assina">
        <p>Você já recebe os próximos artigos por e-mail. Obrigado por assinar.</p>
      </section>
    );
  }

  if (status === "success") {
    return (
      <section id={anchorId} className="scroll-mt-20 border rounded-xl p-8 bg-white dark:bg-gray-900 text-center">
        <p className="text-2xl mb-2" aria-hidden="true">✅</p>
        <p className="font-semibold text-gray-900 dark:text-gray-100" role="status">
          Inscrição realizada! Obrigado por assinar.
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
          Você receberá os próximos artigos no seu email.
        </p>
        {isca && iscaUrl && (
          <p className="text-sm mt-3">
            <a href={iscaUrl} target="_blank" rel="noopener" className="font-semibold text-blue-700 dark:text-blue-300 underline">
              Baixar: {isca}
            </a>
          </p>
        )}
      </section>
    );
  }

  const feedback = (
    <>
      {status === "duplicate" && (
        <p className="text-sm text-amber-600 dark:text-amber-400">
          Você já está inscrito com este email.
        </p>
      )}
      {status === "invalid" && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          Confira o e-mail: parece que falta algo (exemplo: nome@gmail.com).
        </p>
      )}
      {status === "rate" && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          Muitas tentativas seguidas desta conexão. Tente de novo em alguns minutos.
        </p>
      )}
      {status === "error" && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          Não deu para concluir a inscrição agora. Tente de novo em instantes.
        </p>
      )}
    </>
  );

  if (!expanded) {
    return (
      <section id={anchorId} className="scroll-mt-20 border rounded-xl p-5 bg-white dark:bg-gray-900">
        <h2 className="font-bold text-gray-900 dark:text-gray-100">{title || "Gostou? Receba os próximos artigos por email"}</h2>
        {promessa && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{promessa}</p>}
        {isca && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">De presente na inscrição: <strong>{isca}</strong>.</p>}
        <form onSubmit={handleSubmit} onFocus={handleFormStart} className="mt-3 flex flex-col sm:flex-row gap-2" noValidate>
          <input name="email" autoComplete="email"
            type="email"
            placeholder="seu@email.com"
            required
            aria-label="Seu email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input flex-1 min-w-0"
          />
          <button
            type="submit"
            disabled={loading || catLoading || selected.length === 0}
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium text-sm
              hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap"
          >
            {loading ? "Inscrevendo..." : "Assinar"}
          </button>
        </form>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-300">
          <span>Todos os temas. Cancele quando quiser.</span>
          <button type="button" onClick={() => setExpanded(true)} className="underline hover:text-gray-800 dark:hover:text-gray-100">
            Escolher temas
          </button>
        </div>
        {status && <div className="mt-2">{feedback}</div>}
      </section>
    );
  }

  return (
    <section id={anchorId} className="scroll-mt-20 border rounded-xl p-8 bg-white dark:bg-gray-900">
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
        Receba novidades no seu email
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-300 mb-6">
        Todos os temas estão selecionados. Desmarque os que não quer receber.
      </p>

      <form onSubmit={handleSubmit} onFocus={handleFormStart} className="space-y-4" noValidate>
        <input name="name" autoComplete="name"
          type="text"
          placeholder="Seu nome (opcional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="input w-full"
        />

        <input name="email" autoComplete="email"
          type="email"
          placeholder="seu@email.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input w-full"
        />

        {/* Categorias */}
        <div>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Temas de interesse{" "}
            <span className="text-red-500" aria-hidden>*</span>
          </p>

          {catLoading && (
            <Loading label="Carregando categorias" className="flex gap-2 flex-wrap">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-24" rounded="rounded-lg" />
              ))}
            </Loading>
          )}

          {!catLoading && !catError && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const checked = selected.includes(cat.slug);
                return (
                  <label
                    key={cat.slug}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-sm font-medium transition select-none
                      ${
                        checked
                          ? "bg-blue-600 text-white border-blue-600"
                          : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-blue-400 dark:hover:border-blue-500"
                      }`}
                  >
                    <input name="categories"
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleCategory(cat.slug)}
                    />
                    {cat.label}
                  </label>
                );
              })}
            </div>
          )}

          {!catLoading && selected.length === 0 && (
            <p className="text-xs text-red-500 mt-1.5">
              Selecione pelo menos 1 tema.
            </p>
          )}
        </div>

        {feedback}

        <button
          type="submit"
          disabled={loading || selected.length === 0}
          className="w-full px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium text-sm
            hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {loading ? "Inscrevendo..." : "Assinar"}
        </button>
      </form>
    </section>
  );
}
