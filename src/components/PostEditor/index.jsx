import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, History } from "lucide-react";
import Header from "../Header";
import { SkeletonForm } from "../Skeleton";
import SEO from "../SEO";
import PostEmailSection from "../PostEmailSection";
import PostLinkedInSection from "../PostLinkedInSection";
import PostStatusField from "../PostStatusField";
import RichTextEditor from "../RichTextEditor";
import ImageManager from "../ImageManager";
import CoverImageUpload from "../CoverImageUpload";
import FilterChips from "../FilterChips";
import SeasonFields from "../SeasonFields";
import ClusterFields from "../ClusterFields";
import FaqFields from "../FaqFields";
import PostLinksSection from "../PostLinksSection";
import PostPreview from "../PostPreview";
import PostHistory from "../PostHistory";
import ConfirmDialog from "../ConfirmDialog";
import PostsService from "../../services/posts.service";
import UploadService from "../../services/upload.service";
import SubscriberService from "../../services/subscriber.service";
import { emptyLinkedIn } from "../../utils/linkedin";
import { slugFromTitle } from "../../utils/slug";
import { audienceToApi, emptyAudience } from "../../utils/campaignAudience";
import { SITE_URL, TITLE_MAX, DESCRIPTION_MAX, postTitle, postDescription, postFaq } from "../../seo/site";
import { errorText } from "../../utils/apiError";
import { useToast } from "../../hooks/useToast";

function CharCount({ value, max }) {
  const over = value.length > max;
  return (
    <span className={`text-xs ${over ? "text-red-600" : "text-gray-500"}`}>
      {value.length}/{max}{over ? " — o Google vai cortar" : ""}
    </span>
  );
}

const AUTOSAVE_MS = 30_000;
// Mesmo limite do backend (blogpost.model)
const DIRECT_ANSWER_MAX = 400;
const draftKey = (postId) => `post-draft:${postId || "new"}`;

const emptyForm = (plannedAt = "") => ({
  title: "",
  slug: "",
  excerpt: "",
  directAnswer: "",
  content: "",
  // Sem categoria pré-escolhida: obrigatória, para o post não sair na errada
  category: "",
  season: "",
  seasonOrder: "",
  cluster: "",
  isPillar: false,
  status: "draft",
  plannedAt,
  emailNotify: true,
  emailTeaser: "",
  emailSubject: "",
  emailPreheader: "",
  emailAudience: emptyAudience("post-category"),
  linkedin: emptyLinkedIn(),
  seo: { title: "", description: "" },
  coverImageAlt: "",
  faq: [],
  tags: [],
  relatedPosts: [],
});

function formFromPost(post) {
  return {
    title: post.title || "",
    slug: post.slug || "",
    excerpt: post.excerpt || "",
    directAnswer: post.directAnswer || "",
    content: post.content || "",
    category: post.category || "",
    season: post.season || "",
    seasonOrder: post.seasonOrder ?? "",
    cluster: post.cluster || "",
    isPillar: post.isPillar === true,
    status: post.status || (post.published ? "published" : "draft"),
    plannedAt: post.plannedAt ? new Date(post.plannedAt).toISOString().split("T")[0] : "",
    emailNotify: post.emailNotify !== false,
    emailTeaser: post.emailTeaser || "",
    emailSubject: post.emailSubject || "",
    emailPreheader: post.emailPreheader || "",
    emailAudience: {
      ...emptyAudience("post-category"),
      ...post.emailAudience,
      subscribers: post.emailAudience?.subscribers || [],
      lists: post.emailAudience?.lists || [],
    },
    linkedin: {
      enabled: post.linkedin?.enabled === true,
      text: post.linkedin?.text || "",
      imageUrl: post.linkedin?.imageUrl || "",
      comment: post.linkedin?.comment || "",
    },
    seo: { title: post.seo?.title || "", description: post.seo?.description || "" },
    coverImageAlt: post.coverImageAlt || "",
    faq: (post.faq || []).map(({ question, answer }) => ({ question: question || "", answer: answer || "" })),
    tags: post.tags || [],
    // A API manda { _id, title, slug, status } (populate); id solto = post que saiu
    relatedPosts: (post.relatedPosts || []).filter((p) => p && typeof p === "object"),
  };
}


function readDraft(postId) {
  try {
    const raw = localStorage.getItem(draftKey(postId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeDraft(postId, data) {
  try {
    localStorage.setItem(draftKey(postId), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
function clearDraft(postId) {
  try {
    localStorage.removeItem(draftKey(postId));
  } catch {
    /* sem localStorage */
  }
}

const timeLabel = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/**
 * Editor de post (criar e editar). postId vazio = post novo.
 * - aviso ao sair com alterações não salvas (navegação interna e fechar aba)
 * - rascunho local a cada 30 s (neste navegador), oferecido para restaurar
 * - barra fixa com Salvar / Pré-visualizar e atalho Ctrl+S
 * - confirmação antes de publicar com email ("enviar para N pessoas?")
 * - histórico de versões (v1, v2…) com prévia e restauração
 */
export default function PostEditor({ postId, initialPlannedAt = "" }) {
  const navigate = useNavigate();
  const isNew = !postId;

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const showToast = useToast();
  const [form, setForm] = useState(() => emptyForm(initialPlannedAt));
  const [gallery, setGallery] = useState([]);
  const [coverImage, setCoverImage] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [categories, setCategories] = useState([]);
  // Já estava publicado ao abrir: o aviso automático não sai de novo
  const [wasPublished, setWasPublished] = useState(false);
  // Resultado no LinkedIn (status, postUrn, erro), gravado pelo servidor
  const [linkedinResult, setLinkedinResult] = useState(null);
  // Link do LinkedIn que a API calculou para o slug salvo ({ slug, url })
  const [savedArticleUrl, setSavedArticleUrl] = useState(null);
  const [recipients, setRecipients] = useState(null);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const closePreview = useCallback(() => setShowPreview(false), []);
  const [showHistory, setShowHistory] = useState(false);
  const closeHistory = useCallback(() => setShowHistory(false), []);
  // Rascunho local mais novo que o salvo, oferecido ao abrir
  const [pendingDraft, setPendingDraft] = useState(null);
  const [localSavedAt, setLocalSavedAt] = useState(null);

  // Estado salvo (no servidor) para comparar e saber se há alterações
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({ form: emptyForm(initialPlannedAt), coverImage: "", gallery: [] })
  );
  const snapshot = useMemo(() => JSON.stringify({ form, coverImage, gallery }), [form, coverImage, gallery]);
  const dirty = !loading && (snapshot !== savedSnapshot || Boolean(coverFile));

  // Capa para a prévia do email (arquivo ainda não enviado vira URL local)
  const coverPreview = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : coverImage),
    [coverFile, coverImage]
  );

  useEffect(() => {
    SubscriberService.getCategories().then(setCategories).catch(() => {});
  }, []);

  // Formulário passa a refletir o post salvo no servidor; devolve o snapshot salvo
  const applySaved = useCallback((post) => {
    const loaded = formFromPost(post);
    setForm(loaded);
    setWasPublished(loaded.status === "published");
    setLinkedinResult(post.linkedin || null);
    setSavedArticleUrl(post.linkedinArticleUrl ? { slug: post.slug, url: post.linkedinArticleUrl } : null);
    setGallery(post.gallery || []);
    setCoverImage(post.coverImage || "");
    setCoverFile(null);
    const snap = JSON.stringify({ form: loaded, coverImage: post.coverImage || "", gallery: post.gallery || [] });
    setSavedSnapshot(snap);
    return snap;
  }, []);

  /* LOAD */
  useEffect(() => {
    if (isNew) {
      const draft = readDraft(null);
      if (draft) setPendingDraft(draft); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    PostsService.getById(postId)
      .then((post) => {
        if (!post) throw new Error("Post não encontrado");
        const snap = applySaved(post);

        // Rascunho local só interessa se for mais novo que a última gravação e diferente
        const draft = readDraft(postId);
        const savedAt = new Date(post.updatedAt || 0).getTime();
        if (draft && new Date(draft.savedAt).getTime() > savedAt &&
            JSON.stringify({ form: draft.form, coverImage: draft.coverImage, gallery: draft.gallery }) !== snap) {
          setPendingDraft(draft);
        } else if (draft) {
          clearDraft(postId);
        }
      })
      .catch(() => {
        showToast("Erro ao carregar post", "error");
        navigate("/admin/posts");
      })
      .finally(() => setLoading(false));
  }, [postId, isNew, navigate, showToast, applySaved]);

  /* HISTÓRICO: depois de restaurar, o editor recarrega o post do servidor */
  const handleRestored = async (version) => {
    const post = await PostsService.getById(postId);
    applySaved(post);
    clearDraft(postId);
    setPendingDraft(null);
    setLocalSavedAt(null);
    setShowHistory(false);
    showToast(`Versão v${version} restaurada`);
  };

  /* RASCUNHO LOCAL: a cada 30 s, se houver alteração */
  const latest = useRef({ form, coverImage, gallery, dirty });
  useEffect(() => {
    latest.current = { form, coverImage, gallery, dirty };
  });
  useEffect(() => {
    if (loading || pendingDraft) return;
    const timer = setInterval(() => {
      const { form: f, coverImage: c, gallery: g, dirty: d } = latest.current;
      if (!d) return;
      const savedAt = new Date().toISOString();
      if (writeDraft(postId, { savedAt, form: f, coverImage: c, gallery: g })) setLocalSavedAt(savedAt);
    }, AUTOSAVE_MS);
    return () => clearInterval(timer);
  }, [loading, pendingDraft, postId]);

  const restoreDraft = () => {
    setForm({ ...emptyForm(), ...pendingDraft.form });
    setCoverImage(pendingDraft.coverImage || "");
    setGallery(pendingDraft.gallery || []);
    setPendingDraft(null);
  };
  const discardDraft = () => {
    clearDraft(postId);
    setPendingDraft(null);
  };

  /* AVISO AO SAIR */
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname
  );
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  /* SALVAR */
  const willSendEmail = form.status === "published" && !wasPublished && form.emailNotify;

  const save = async () => {
    if (!form.title.trim()) return showToast("Escreva o título do post", "error");
    if (!form.category) return showToast("Escolha a categoria do post", "error");
    if (form.status === "planned" && !form.plannedAt) {
      return showToast("Escolha a data de publicação do post agendado", "error");
    }

    try {
      setSaving(true);
      const finalCoverUrl = coverFile ? await UploadService.uploadCover(coverFile) : coverImage;
      const payload = {
        ...form,
        emailAudience: audienceToApi(form.emailAudience),
        published: form.status === "published",
        // Rascunho guarda a data do calendário; agendado, a data de publicação
        plannedAt: form.status === "published" ? null : form.plannedAt || null,
        gallery: gallery.filter(Boolean),
        coverImage: finalCoverUrl || "",
        coverImageAlt: finalCoverUrl ? form.coverImageAlt.trim() : "",
        // Pergunta sem resposta (ou o contrário) fica só no formulário
        faq: postFaq(form).map(({ question, answer }) => ({ question: question.trim(), answer: answer.trim() })),
        relatedPosts: form.relatedPosts.map((p) => p._id),
      };
      const saved = isNew ? await PostsService.create(payload) : await PostsService.update(postId, payload);

      // O servidor pode ter gerado o slug: o formulário passa a refletir o salvo
      const nextForm = { ...form, slug: saved?.slug || form.slug };
      setForm(nextForm);
      setCoverImage(finalCoverUrl || "");
      setCoverFile(null);
      setSavedSnapshot(JSON.stringify({ form: nextForm, coverImage: finalCoverUrl || "", gallery }));
      if (form.status === "published") setWasPublished(true);
      if (saved?.linkedin) setLinkedinResult(saved.linkedin);
      setSavedArticleUrl(saved?.linkedinArticleUrl ? { slug: saved.slug, url: saved.linkedinArticleUrl } : null);
      clearDraft(postId);
      setLocalSavedAt(null);

      showToast(
        form.status === "published" ? (wasPublished ? "Post atualizado" : "Post publicado") :
        form.status === "planned" ? "Post agendado" : "Rascunho salvo"
      );

      // Post novo: segue editando no endereço dele
      if (isNew && saved?._id) {
        clearDraft(null);
        navigate(`/admin/posts/${saved._id}`, { replace: true });
      }
    } catch (err) {
      showToast(errorText(err) || "Erro ao salvar", "error");
    } finally {
      setSaving(false);
    }
  };

  const requestSave = () => {
    if (saving) return;
    if (willSendEmail) setConfirmPublish(true);
    else save();
  };

  // Ctrl+S / Cmd+S
  const requestSaveRef = useRef(requestSave);
  useEffect(() => {
    requestSaveRef.current = requestSave;
  });
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        requestSaveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const categoryLabel = categories.find((c) => c.slug === form.category)?.label;
  const urlSlug = form.slug || slugFromTitle(form.title);

  const saveLabel = saving ? "Salvando..." :
    form.status === "published" ? (wasPublished ? "Salvar alterações" : "Publicar") :
    form.status === "planned" ? "Agendar publicação" : "Salvar rascunho";

  if (loading) {
    return (
      <>
        <Header />
        <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-28">
          <SkeletonForm sidebar label="Carregando post" />
        </main>
      </>
    );
  }

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />

      <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-28">
        <Link to="/admin/posts" className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-300 hover:underline">
          <ArrowLeft size={14} /> Posts
        </Link>
        <h1 className="text-2xl font-bold mt-2 mb-6">{isNew ? "Novo post" : "Editar post"}</h1>

        {pendingDraft && (
          <div className="mb-6 flex flex-wrap items-center gap-3 p-4 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700 text-sm text-amber-900 dark:text-amber-200">
            <span className="flex-1 min-w-0">
              Há alterações não salvas de {new Date(pendingDraft.savedAt).toLocaleString("pt-BR")} neste navegador.
              {" "}A imagem de capa nova, se havia, precisa ser escolhida de novo.
            </span>
            <button type="button" onClick={restoreDraft} className="px-3 py-1.5 rounded-md bg-amber-600 text-white font-medium hover:bg-amber-700">
              Restaurar
            </button>
            <button type="button" onClick={discardDraft} className="px-3 py-1.5 rounded-md border border-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40">
              Descartar
            </button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
          {/* PRINCIPAL: título, endereço, resumo, conteúdo */}
          <div className="space-y-6 min-w-0">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Título <span className="text-red-500">*</span>
              </label>
              <input id="title" name="title"
                className="input text-lg"
                value={form.title}
                onChange={(e) => set({ title: e.target.value })}
              />
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-300 break-all">
                {SITE_URL.replace(/^https?:\/\//, "")}/blog/<span className="font-mono text-gray-800 dark:text-gray-100">{urlSlug || "…"}</span>
                {!form.slug && urlSlug && <span className="text-gray-400"> (gerado ao salvar)</span>}
              </p>
            </div>

            <details className="group">
              <summary className="cursor-pointer text-sm text-gray-600 dark:text-gray-300 select-none">
                Editar endereço (slug)
              </summary>
              <input id="slug" name="slug"
                aria-label="Slug"
                className="input mt-2 font-mono text-sm"
                placeholder={slugFromTitle(form.title) || "gerado a partir do título"}
                value={form.slug}
                onChange={(e) => set({ slug: e.target.value })}
              />
              {wasPublished && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  Post publicado: mudar o endereço quebra links já compartilhados.
                </p>
              )}
            </details>

            <div>
              <label htmlFor="excerpt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Resumo
              </label>
              <div className="relative">
                <textarea id="excerpt" name="excerpt"
                  className="input"
                  placeholder="Aparece nos cards e no Google (máx. 160 caracteres)"
                  value={form.excerpt}
                  maxLength={160}
                  rows={3}
                  onChange={(e) => set({ excerpt: e.target.value.slice(0, 160) })}
                />
                <span className={`absolute bottom-2 right-3 text-xs ${
                  form.excerpt.length === 160 ? "text-red-500" : form.excerpt.length > 140 ? "text-orange-500" : "text-gray-400"
                }`}>
                  {form.excerpt.length}/160
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="directAnswer" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Resposta direta <span className="font-normal text-gray-500">(opcional)</span>
              </label>
              <div className="relative">
                <textarea id="directAnswer" name="directAnswer"
                  className="input"
                  placeholder="A conclusão do artigo em 1–3 frases. Aparece em destaque abaixo do título e é o trecho que Google e IAs citam."
                  value={form.directAnswer}
                  maxLength={DIRECT_ANSWER_MAX}
                  rows={3}
                  onChange={(e) => set({ directAnswer: e.target.value.slice(0, DIRECT_ANSWER_MAX) })}
                />
                <span className={`absolute bottom-2 right-3 text-xs ${
                  form.directAnswer.length === DIRECT_ANSWER_MAX ? "text-red-500" : form.directAnswer.length > 320 ? "text-orange-500" : "text-gray-400"
                }`}>
                  {form.directAnswer.length}/{DIRECT_ANSWER_MAX}
                </span>
              </div>
            </div>

            <div>
              <p className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Conteúdo</p>
              <RichTextEditor value={form.content} onChange={(content) => set({ content })} postId={postId} tags={form.tags} />
            </div>

            <FaqFields value={form.faq} onChange={(faq) => set({ faq })} />

            <PostLinksSection tags={form.tags} relatedPosts={form.relatedPosts} onChange={set} postId={postId} />

            <CoverImageUpload
              existingUrl={coverImage}
              alt={form.coverImageAlt}
              onAltChange={(coverImageAlt) => set({ coverImageAlt })}
              onFileSelect={(file) => {
                setCoverFile(file);
                if (!file) setCoverImage("");
              }}
            />

            <ImageManager images={gallery} setImages={setGallery} coverImage={coverImage} setCoverImage={setCoverImage} />

            <section className="rounded-lg border p-4 space-y-2 bg-gray-50 dark:bg-gray-900">
              <h2 className="font-semibold text-sm uppercase text-gray-600 dark:text-gray-300">SEO</h2>
              <label htmlFor="seoTitle" className="block text-xs text-gray-600 dark:text-gray-300">Título SEO (meta title)</label>
              <input id="seoTitle" name="seoTitle"
                className="input"
                placeholder={form.title}
                value={form.seo.title}
                onChange={(e) => set({ seo: { ...form.seo, title: e.target.value } })}
              />
              <CharCount value={postTitle({ title: form.title || "", seo: form.seo })} max={TITLE_MAX} />
              <label htmlFor="seoDescription" className="block text-xs text-gray-600 dark:text-gray-300">Descrição SEO (meta description)</label>
              <textarea id="seoDescription" name="seoDescription"
                className="input"
                placeholder={form.excerpt}
                value={form.seo.description}
                onChange={(e) => set({ seo: { ...form.seo, description: e.target.value } })}
              />
              <CharCount value={postDescription({ excerpt: form.excerpt || "", content: form.content || "", seo: form.seo })} max={DESCRIPTION_MAX} />
              <p className="text-xs text-gray-500">Caso vazio, o título e o resumo do post são usados automaticamente.</p>
            </section>

            <PostEmailSection
              value={form}
              onChange={set}
              post={{
                _id: postId,
                title: form.title,
                slug: form.slug,
                excerpt: form.excerpt,
                category: form.category,
                coverUrl: coverImage,
                coverPreview,
              }}
              categories={categories}
              alreadyPublished={wasPublished}
              onRecipientsChange={setRecipients}
            />

            <PostLinkedInSection
              value={form.linkedin}
              onChange={(linkedin) => set({ linkedin })}
              result={linkedinResult}
              onResult={setLinkedinResult}
              post={{ _id: postId, title: form.title, slug: form.slug, coverPreview, savedArticleUrl }}
              alreadyPublished={wasPublished}
            />
          </div>

          {/* LATERAL: publicação e organização */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <div className="rounded-xl border bg-white dark:bg-gray-900 p-4">
              <PostStatusField
                status={form.status}
                plannedAt={form.plannedAt}
                onChange={set}
                publishLabel={wasPublished ? "Publicado" : "Publicar agora"}
                postId={postId}
                alreadyPublished={wasPublished}
                stacked
              />
            </div>

            <div className="rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-5">
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Categoria <span className="text-red-500">*</span>
                </p>
                <FilterChips
                  options={categories}
                  selected={form.category}
                  onChange={(val) => set({ category: val })}
                  multiSelect={false}
                  showAll={false}
                />
              </div>
              <ClusterFields
                cluster={form.cluster}
                isPillar={form.isPillar}
                onChange={set}
              />
              <SeasonFields
                season={form.season}
                seasonOrder={form.seasonOrder}
                onChange={set}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* BARRA FIXA */}
      <div className="admin-fixed-bar fixed bottom-0 inset-x-0 z-40 border-t bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <p className="flex-1 min-w-0 truncate text-xs text-gray-500 dark:text-gray-300" aria-live="polite">
            {dirty
              ? localSavedAt
                ? `Alterações não salvas · cópia local às ${timeLabel(localSavedAt)}`
                : "Alterações não salvas"
              : "Tudo salvo"}
            <span className="hidden sm:inline text-gray-400"> · Ctrl+S salva</span>
          </p>
          {!isNew && (
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <History size={16} /> <span className="hidden sm:inline">Histórico</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            <Eye size={16} /> <span className="hidden sm:inline">Pré-visualizar</span>
          </button>
          <button
            type="button"
            onClick={requestSave}
            disabled={saving}
            className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition disabled:opacity-60 ${
              form.status === "published" ? "bg-green-600 hover:bg-green-700" :
              form.status === "planned" ? "bg-blue-600 hover:bg-blue-700" :
              "bg-gray-700 hover:bg-gray-800"
            }`}
          >
            {saveLabel}
          </button>
        </div>
      </div>

      {showPreview && (
        <PostPreview post={form} categoryLabel={categoryLabel} onClose={closePreview} />
      )}

      {showHistory && (
        <PostHistory postId={postId} dirty={dirty} onClose={closeHistory} onRestored={handleRestored} />
      )}

      <ConfirmDialog
        open={confirmPublish}
        title={recipients ? `Publicar e enviar para ${recipients} pessoa${recipients !== 1 ? "s" : ""}?` : "Publicar e enviar o email?"}
        description="O post vai ao ar agora e o aviso por email sai em seguida. Isso não dá para desfazer."
        type="warning"
        confirmText="Publicar e enviar"
        onCancel={() => setConfirmPublish(false)}
        onConfirm={() => {
          setConfirmPublish(false);
          save();
        }}
      />

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title="Sair sem salvar?"
        description="As alterações deste post ainda não foram salvas."
        type="danger"
        confirmText="Sair sem salvar"
        cancelText="Continuar editando"
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  );
}
