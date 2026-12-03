import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { RefreshCw, Users, AlertCircle, Crown, Send, UserPlus, Pencil, Download } from "lucide-react";
import RowMenu from "../../components/RowMenu";
import Header from "../../components/Header";
import PageHelp from "../../components/Admin/PageHelp";
import { useAdminTutorial } from "../../utils/features";
import { Skeleton, SkeletonRows } from "../../components/Skeleton";
import SEO from "../../components/SEO";
import FilterChips from "../../components/FilterChips";
import FilterBar from "../../components/FilterBar";
import useSortPreference from "../../hooks/useSortPreference";
import SortableTh from "../../components/SortableTh";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";
import usePageSize from "../../hooks/usePageSize";
import SubscriberService from "../../services/subscriber.service";
import AudiencesService from "../../services/audiences.service";
import { errorText } from "../../utils/apiError";
import { useToast } from "../../hooks/useToast";

const STATUS_OPTIONS = [
  { value: "active", label: "Ativos" },
  { value: "unsubscribed", label: "Cancelados" },
];

const TIER_OPTIONS = [
  { value: "member", label: "Membros" },
  { value: "free", label: "Não membros" },
];

function MemberBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
      <Crown size={12} /> Membro
    </span>
  );
}

// Cadastro manual (sem `subscriber`) ou edição de um assinante existente
function SubscriberForm({ subscriber, categories, onSaved, onCancel }) {
  const isEdit = Boolean(subscriber);
  const [email, setEmail] = useState(subscriber?.email ?? "");
  const [name, setName] = useState(subscriber?.name ?? "");
  const [isMember, setIsMember] = useState(isEdit ? subscriber.tier === "member" : true);
  const [notes, setNotes] = useState(subscriber?.notes ?? "");
  // Novo cadastro: todas as categorias marcadas, igual ao formulário do blog
  const [selected, setSelected] = useState(
    isEdit ? subscriber.categories ?? [] : categories.map((c) => c.slug)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const tier = isMember ? "member" : "free";
      if (isEdit) {
        await SubscriberService.update(subscriber._id, {
          name: name.trim(),
          notes,
          categories: selected,
          // Só manda o plano se mudou (mudar reinicia o "membro desde")
          ...(tier !== subscriber.tier && { tier }),
        });
      } else {
        await SubscriberService.createManual({
          email,
          name: name.trim() || undefined,
          tier,
          notes,
          categories: selected,
        });
      }
      onSaved();
    } catch (err) {
      setError(errorText(err) || "Erro ao salvar assinante.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-3">
      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {isEdit ? `Editar ${subscriber.email}` : "Adicionar assinante"}
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <input name="email" autoComplete="off"
          type="email"
          required
          placeholder="email@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isEdit}
          className="input w-full disabled:opacity-60"
        />
        <input name="name" autoComplete="off" type="text" placeholder="Nome (opcional)" value={name} onChange={(e) => setName(e.target.value)} className="input w-full" />
      </div>
      <input name="notes" type="text" placeholder="Anotação interna (ex.: pagou via Pix)" value={notes} onChange={(e) => setNotes(e.target.value)} className="input w-full" />
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <input name="isMember" type="checkbox" checked={isMember} onChange={(e) => setIsMember(e.target.checked)} />
        Membro (recebe conteúdos exclusivos)
      </label>

      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Categorias <span className="font-normal text-gray-400">(avisos de posts novos dessas categorias)</span>
        </p>
        <FilterChips
          options={categories}
          selected={selected}
          onChange={setSelected}
          multiSelect
          showAll={false}
        />
        <div className="flex gap-3 mt-1.5 text-xs">
          <button type="button" onClick={() => setSelected(categories.map((c) => c.slug))} className="text-blue-600 dark:text-blue-400 hover:underline">
            Marcar todas
          </button>
          <button type="button" onClick={() => setSelected([])} className="text-gray-500 hover:underline">
            Nenhuma
          </button>
          {selected.length === 0 && (
            <span className="text-amber-600 dark:text-amber-400">Sem categorias, não recebe avisos de posts novos.</span>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg border text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition">
          Cancelar
        </button>
        <button type="submit" disabled={saving} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition">
          {saving ? "Salvando..." : isEdit ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}

function StatusBadge({ status }) {
  return status === "active" ? (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
      Ativo
    </span>
  ) : (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
      Cancelado
    </span>
  );
}

const PAGE_SIZES = [5, 10, 20, 50];

// Ordem: escolhida clicando nos cabeçalhos da tabela (chaves da API)
const SORT_OPTIONS = [
  "recent", "oldest", "name", "name_desc", "email", "email_desc",
  "tier", "tier_free", "active", "unsubscribed",
].map((value) => ({ value }));

export default function Subscribers() {
  const tutorial = useAdminTutorial();
  const navigate = useNavigate();
  const showToast = useToast();
  // ?list=<id>: chega filtrado vindo de Públicos
  const [searchParams] = useSearchParams();
  const [listFilter, setListFilter] = useState(() => searchParams.get("list") || "all");
  const [audiences, setAudiences] = useState([]);
  const [data, setData] = useState({ subscribers: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(null); // { action: "delete" | "unmember", sub }
  const [actionLoading, setActionLoading] = useState(null);

  // filtros
  const [statusFilter, setStatusFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  // null = fechado | "new" = cadastro | objeto = editando esse assinante
  const [formTarget, setFormTarget] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useSortPreference("admin-subscribers-sort", SORT_OPTIONS, "recent", () => setPage(1));
  const [pageSize, setPageSize] = usePageSize("admin-subscribers-page-size", PAGE_SIZES, 20);
  const [categories, setCategories] = useState([]);

  /* --- categorias via API --- */
  useEffect(() => {
    SubscriberService.getCategories().then(setCategories).catch(() => {});
    AudiencesService.getAll()
      .then((list) => setAudiences(list.map((a) => ({ slug: a._id, label: a.name }))))
      .catch(() => {});
  }, []);

  // Filtros atuais (lista e exportação usam os mesmos)
  const filterParams = () => {
    const params = {};
    if (statusFilter !== "all") params.status = statusFilter;
    if (tierFilter !== "all") params.tier = tierFilter;
    if (listFilter !== "all") params.list = listFilter;
    if (selectedCategories.length) params.categories = selectedCategories.join(",");
    if (search) params.search = search;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (sort !== "recent") params.sort = sort;
    return params;
  };

  const [exporting, setExporting] = useState(false);
  const handleExport = async () => {
    setExporting(true);
    try {
      await SubscriberService.exportCsv(filterParams());
    } catch (err) {
      showToast(errorText(err) || "Erro ao exportar assinantes.", "error");
    } finally {
      setExporting(false);
    }
  };

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = { page, limit: pageSize };
    if (statusFilter !== "all") params.status = statusFilter;
    if (tierFilter !== "all") params.tier = tierFilter;
    if (listFilter !== "all") params.list = listFilter;
    if (selectedCategories.length) params.categories = selectedCategories.join(",");
    if (search) params.search = search;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (sort !== "recent") params.sort = sort;

    SubscriberService.getAll(params)
      .then(setData)
      .catch(() => setError("Não foi possível carregar os assinantes."))
      .finally(() => setLoading(false));
  }, [page, pageSize, statusFilter, tierFilter, listFilter, selectedCategories, search, dateFrom, dateTo, sort]);

  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect

  const changeFilter = (setter) => (val) => { setter(val); setPage(1); };

  const clearFilters = () => {
    setStatusFilter("all");
    setTierFilter("all");
    setListFilter("all");
    setSelectedCategories([]);
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleDelete = async (id) => {
    setActionLoading(id);
    try {
      await SubscriberService.remove(id);
      setConfirm(null);
      load();
      showToast("Assinante removido");
    } catch (err) {
      showToast(errorText(err) || "Erro ao remover assinante.", "error");
    } finally {
      setActionLoading(null);
    }
  };

  // Sai só do público filtrado; continua assinante
  const handleRemoveFromList = async (sub) => {
    setActionLoading(sub._id);
    try {
      await AudiencesService.removeMember(listFilter, sub._id);
      load();
      showToast(`${sub.email} saiu do público (continua assinante)`);
    } catch (err) {
      showToast(errorText(err) || "Erro ao tirar do público.", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleStatus = async (sub) => {
    const newStatus = sub.status === "active" ? "unsubscribed" : "active";
    setActionLoading(sub._id);
    try {
      await SubscriberService.update(sub._id, { status: newStatus });
      load();
      showToast(newStatus === "active" ? `${sub.email} reativado` : `Inscrição de ${sub.email} cancelada`);
    } catch (err) {
      showToast(errorText(err) || "Erro ao atualizar status.", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleMember = async (sub) => {
    setActionLoading(sub._id);
    try {
      await SubscriberService.update(sub._id, {
        tier: sub.tier === "member" ? "free" : "member",
      });
      load();
      showToast(sub.tier === "member" ? `${sub.email} agora é gratuito` : `${sub.email} agora é membro`);
    } catch (err) {
      showToast(errorText(err) || "Erro ao atualizar plano.", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const sendTo = (sub) =>
    navigate("/admin/campaigns/new", {
      state: { subscriber: { _id: sub._id, name: sub.name, email: sub.email, tier: sub.tier } },
    });

  const categoryLabel = (slug) =>
    categories.find((c) => c.slug === slug)?.label ?? slug;

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />

      <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {/* Heading */}
        <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Assinantes <PageHelp page="subscribers" /></h1>
            <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
              {loading ? (
                <Skeleton as="span" className="inline-block h-4 w-24 align-middle" />
              ) : (
                <>{data.total} assinante{data.total !== 1 ? "s" : ""}</>
              )}
            </p>
            {tutorial && (
              <p className="text-sm text-gray-500 dark:text-gray-300">
                Quem recebe os e-mails do blog, com a origem de cada cadastro.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFormTarget((t) => (t === "new" ? null : "new"))}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
            >
              <UserPlus size={16} /> Adicionar
            </button>
            <button
              onClick={handleExport}
              disabled={exporting || data.total === 0}
              title="Baixar CSV com os filtros atuais"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 transition"
            >
              <Download size={16} /> {exporting ? "Exportando..." : "Exportar CSV"}
            </button>
            <button
              onClick={load}
              className="p-2 rounded-lg border text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              title="Recarregar"
              aria-label="Recarregar"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {formTarget && (
          <SubscriberForm
            key={formTarget === "new" ? `new-${categories.length}` : formTarget._id}
            subscriber={formTarget === "new" ? null : formTarget}
            categories={categories}
            onSaved={() => {
              showToast(formTarget === "new" ? "Assinante cadastrado" : "Assinante atualizado");
              setFormTarget(null);
              load();
            }}
            onCancel={() => setFormTarget(null)}
          />
        )}

        {/* Status chips */}
        <div className="mb-3">
          <FilterChips
            options={STATUS_OPTIONS}
            selected={statusFilter}
            onChange={changeFilter(setStatusFilter)}
            allLabel="Todos"
            multiSelect={false}
          />
        </div>

        {/* Tier chips */}
        <div className="mb-3">
          <FilterChips
            options={TIER_OPTIONS}
            selected={tierFilter}
            onChange={changeFilter(setTierFilter)}
            allLabel="Membros e não membros"
            multiSelect={false}
          />
        </div>

        {/* Públicos (listas) */}
        {audiences.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <FilterChips
              options={audiences}
              selected={listFilter}
              onChange={changeFilter((v) => setListFilter(v || "all"))}
              allLabel="Todos os públicos"
              multiSelect={false}
            />
            <Link to="/admin/audiences" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Gerenciar públicos
            </Link>
          </div>
        )}

        {/* Category chips */}
        {categories.length > 0 && (
          <div className="mb-3">
            <FilterChips
              options={categories}
              selected={selectedCategories}
              onChange={changeFilter(setSelectedCategories)}
              allLabel="Todas as categorias"
              multiSelect
            />
          </div>
        )}

        {/* Search + date range (a ordem fica nos cabeçalhos da tabela) */}
        <div className="mb-6">
          <FilterBar
            onSearch={changeFilter(setSearch)}
            showDateRange
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={changeFilter(setDateFrom)}
            onDateToChange={changeFilter(setDateTo)}
            onClear={clearFilters}
            searchPlaceholder="Buscar por nome ou email..."
          />
        </div>

        {/* Erro */}
        {error && (
          <div className="flex items-center gap-3 p-4 mb-4 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        )}

        {/* Tabela */}
        <div className="rounded-xl border bg-white dark:bg-gray-900 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <SortableTh label="Nome" asc="name" desc="name_desc" first="asc" sort={sort} onSort={setSort} className="px-4 py-3" />
                <SortableTh label="Email" asc="email" desc="email_desc" first="asc" sort={sort} onSort={setSort} className="px-4 py-3" />
                <SortableTh label="Plano" asc="tier" desc="tier_free" first="asc" sort={sort} onSort={setSort} className="px-4 py-3" title="Membros ou gratuitos primeiro" />
                <th className="px-4 py-3 font-semibold">Categorias</th>
                <SortableTh label="Status" asc="active" desc="unsubscribed" first="asc" sort={sort} onSort={setSort} className="px-4 py-3" title="Ativos ou cancelados primeiro" />
                <SortableTh label="Cadastrado em" asc="oldest" desc="recent" sort={sort} onSort={setSort} className="px-4 py-3" />
                <th className="px-4 py-3 font-semibold">Ações</th>
              </tr>
            </thead>
            {loading ? (
              <SkeletonRows cols={7} rows={Math.min(pageSize, 8)} label="Carregando assinantes" />
            ) : (
            <tbody>
              {data.subscribers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-500 dark:text-gray-300">
                    <Users size={32} className="mx-auto mb-3 opacity-30" />
                    Nenhum assinante encontrado.
                  </td>
                </tr>
              )}

              {data.subscribers.map((sub) => (
                <tr
                  key={sub._id}
                  className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition"
                >
                  <td className="px-4 py-3 text-gray-900 dark:text-gray-100 font-medium">
                    {sub.name || <span className="text-gray-400 italic">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{sub.email}</td>
                  <td className="px-4 py-3" title={sub.notes || undefined}>
                    {sub.tier === "member" ? <MemberBadge /> : <span className="text-gray-400 text-xs">Gratuito</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {sub.categories?.length > 0 ? (
                        sub.categories.map((slug) => (
                          <span
                            key={slug}
                            className="px-1.5 py-0.5 text-xs rounded-sm bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          >
                            {categoryLabel(slug)}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-400 italic text-xs">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={sub.status} /></td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-300 whitespace-nowrap">
                    {new Date(sub.createdAt).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          sub.tier === "member"
                            ? setConfirm({ action: "unmember", sub })
                            : handleToggleMember(sub)
                        }
                        disabled={actionLoading === sub._id}
                        title={sub.tier === "member" ? "Remover de membros" : "Tornar membro"}
                        className={`p-1.5 rounded-sm hover:bg-amber-50 dark:hover:bg-amber-900/20 disabled:opacity-40 transition ${
                          sub.tier === "member" ? "text-amber-500" : "text-gray-400 hover:text-amber-500"
                        }`}
                      >
                        <Crown size={14} />
                      </button>

                      <button
                        onClick={() => {
                          setFormTarget(sub);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        title="Editar nome, categorias e anotação"
                        className="p-1.5 rounded-sm text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        onClick={() => sendTo(sub)}
                        disabled={sub.status !== "active"}
                        title="Enviar conteúdo para este assinante"
                        className="p-1.5 rounded-sm text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 disabled:opacity-40 transition"
                      >
                        <Send size={14} />
                      </button>

                      {/* Ações raras ou destrutivas ficam no "⋯" */}
                      <RowMenu
                        label={`Mais ações para ${sub.email}`}
                        items={[
                          {
                            label: sub.status === "active" ? "Cancelar inscrição" : "Reativar inscrição",
                            onClick: () => handleToggleStatus(sub),
                            disabled: actionLoading === sub._id,
                          },
                          ...(listFilter !== "all"
                            ? [
                                {
                                  label: "Tirar deste público",
                                  onClick: () => handleRemoveFromList(sub),
                                  disabled: actionLoading === sub._id,
                                },
                              ]
                            : []),
                          {
                            label: "Excluir assinante",
                            danger: true,
                            onClick: () => setConfirm({ action: "delete", sub }),
                            disabled: actionLoading === sub._id,
                          },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            )}
          </table>
        </div>

        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          onChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          pageSize={pageSize}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          total={data.total}
          className="mt-4"
        />
      </main>

      <ConfirmDialog
        open={confirm?.action === "delete"}
        title="Excluir assinante?"
        description={
          confirm &&
          `${confirm.sub.email}${confirm.sub.tier === "member" ? " é membro e" : ""} será excluído definitivamente: o email sai do cadastro e do histórico dos envios (os números dos envios continuam). Para só parar de enviar, use "Cancelar inscrição".`
        }
        confirmText="Excluir"
        type="danger"
        onConfirm={() => handleDelete(confirm.sub._id)}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm?.action === "unmember"}
        title="Remover dos membros?"
        description={
          confirm &&
          `${confirm.sub.name || confirm.sub.email} deixa de receber os conteúdos exclusivos, mas continua assinante do blog.`
        }
        confirmText="Remover dos membros"
        type="warning"
        onConfirm={() => {
          const { sub } = confirm;
          setConfirm(null);
          handleToggleMember(sub);
        }}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
