import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, X } from "lucide-react";
import RecipientsTable from "../RecipientsTable";
import CampaignService from "../../services/campaign.service";
import { campaignAudienceLabel, audienceToApi } from "../../utils/campaignAudience";
import { Loading, Skeleton } from "../Skeleton";
import useDialogFocus from "../../hooks/useDialogFocus";

// Rascunho ainda não tem destinatários fixados: mostra quem receberia hoje
function DraftAudience({ campaign }) {
  const [preview, setPreview] = useState(null);
  const selected = campaign.audience?.type === "selected" ? campaign.audience.subscribers || [] : null;

  useEffect(() => {
    if (selected) return;
    CampaignService.audiencePreview(audienceToApi(campaign.audience))
      .then(setPreview)
      .catch(() => setPreview({ count: 0, sample: [] }));
  }, [campaign]); // eslint-disable-line react-hooks/exhaustive-deps

  const people = selected ?? preview?.sample ?? [];
  const total = selected ? selected.length : preview?.count;

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500 dark:text-gray-300">
        Rascunho: a lista final é fixada no momento do envio.{" "}
        {total !== undefined && `${total} destinatário${total !== 1 ? "s" : ""} hoje.`}
      </p>
      <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-lg border dark:border-gray-800">
        {people.map((s) => (
          <li key={s._id} className="flex items-center gap-2 px-3 py-2 text-sm">
            {s.tier === "member" && <Crown size={13} className="text-amber-500" />}
            <span className="text-gray-900 dark:text-gray-100">{s.email}</span>
            {s.name && <span className="text-gray-500 dark:text-gray-300">· {s.name}</span>}
          </li>
        ))}
      </ul>
      {!selected && preview && preview.count > people.length && (
        <p className="text-xs text-gray-500 dark:text-gray-300">e mais {preview.count - people.length}</p>
      )}
    </div>
  );
}

/** Modal com o público de um envio e o status de cada destinatário */
export default function CampaignAudienceModal({ campaignId, onClose }) {
  const [campaign, setCampaign] = useState(null);
  const [error, setError] = useState(null);
  const dialogRef = useDialogFocus();

  useEffect(() => {
    CampaignService.getById(campaignId)
      .then(setCampaign)
      .catch(() => setError("Não foi possível carregar o público deste envio."));
  }, [campaignId]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Público do envio"
        className="bg-gray-50 dark:bg-gray-950 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 p-5 border-b dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
              {campaign?.subject ?? <Skeleton as="span" className="block h-6 w-64 max-w-full" />}
            </h2>
            {!campaign && !error && <Skeleton className="h-4 w-48 mt-2" />}
            {campaign && (
              <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
                {campaignAudienceLabel(campaign)}
                {campaign.status !== "draft" &&
                  ` · ${campaign.stats.sent} entregue(s), ${campaign.stats.failed} falha(s)`}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Fechar"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {!campaign && !error && (
            <Loading label="Carregando público do envio" className="rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-3">
              <Skeleton className="h-10 w-full" rounded="rounded-lg" />
              <div className="flex gap-2">
                {[16, 20, 14].map((w) => <Skeleton key={w} className="h-7" rounded="rounded-full" style={{ width: `${w * 4}px` }} />)}
              </div>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className={`h-4 ${i % 2 ? "w-1/3" : "w-2/5"}`} />
                  <Skeleton className="h-4 w-1/5" />
                  <Skeleton className="h-4 w-16 ml-auto" />
                </div>
              ))}
            </Loading>
          )}
          {campaign && campaign.status === "draft" && <DraftAudience campaign={campaign} />}
          {campaign && campaign.status !== "draft" && <RecipientsTable campaign={campaign} />}
          {campaign && (
            <Link
              to={`/admin/campaigns/${campaign._id}`}
              className="inline-block text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              Abrir envio completo →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
