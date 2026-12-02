import { useEffect, useId, useState } from "react";
import PollsService from "../../services/polls.service";
import { trackEvent } from "../../utils/analytics";
import { errorText } from "../../utils/apiError";

// Enquete anônima de 1 clique. Só é carregada quando a enquete aparece na tela
// (ver PostPolls). O servidor guarda só a contagem por opção; o navegador guarda
// a opção escolhida em localStorage "poll:<chave>" para não pedir o voto de novo.
const storageKey = (key) => `poll:${key}`;

function readVoted(key) {
  try {
    return localStorage.getItem(storageKey(key));
  } catch {
    return null;
  }
}

function saveVoted(key, optionId) {
  try {
    localStorage.setItem(storageKey(key), optionId);
  } catch {
    /* sem localStorage: vale só nesta visita */
  }
}

export const NOT_ENOUGH = "Obrigado! O resultado aparece quando houver mais votos.";

export default function Poll({ pollKey, onUnavailable }) {
  const headingId = useId();
  const [poll, setPoll] = useState(null);
  const [voted, setVoted] = useState(() => readVoted(pollKey));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    PollsService.get(pollKey)
      .then((data) => {
        if (!cancelled) setPoll(data);
      })
      .catch(() => {
        // Enquete apagada, desligada ou API fora: o post segue sem ela
        if (!cancelled) onUnavailable?.();
      });
    return () => {
      cancelled = true;
    };
  }, [pollKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const vote = async (option) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await PollsService.vote(pollKey, option.id);
      saveVoted(pollKey, option.id);
      setPoll(result);
      setVoted(option.id);
      trackEvent("poll_vote", { poll_id: pollKey, opcao: option.label });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) onUnavailable?.();
      else if (status === 429) setError("Muitos votos em pouco tempo. Tente de novo daqui a alguns minutos.");
      else setError(errorText(err) || "Não foi possível registrar o voto. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  if (!poll) {
    return <div className="poll-box" aria-busy="true" />;
  }

  const chosen = poll.options.find((o) => o.id === voted);
  const percent = chosen && poll.percentages ? poll.percentages[chosen.id] : null;

  let resultText = "";
  if (voted) {
    resultText =
      percent != null && chosen
        ? `Você está entre os ${percent}% que responderam ‘${chosen.label}’.`
        : NOT_ENOUGH;
  }

  return (
    <div className="poll-box not-prose">
      <fieldset aria-describedby={`${headingId}-lgpd`} className="poll-fieldset">
        <legend id={headingId} className="poll-question">
          {poll.question}
        </legend>

        {!voted && (
          <div className="poll-options">
            {poll.options.map((option) => (
              <button key={option.id} type="button" disabled={busy} onClick={() => vote(option)} className="poll-option">
                {option.label}
              </button>
            ))}
          </div>
        )}

        <div aria-live="polite" className="poll-result">
          {resultText}
        </div>
        {error && (
          <p role="alert" className="poll-error">
            {error}
          </p>
        )}
      </fieldset>
      <p id={`${headingId}-lgpd`} className="poll-note">
        Voto anônimo: guardamos só quantas pessoas escolheram cada opção.
      </p>
    </div>
  );
}
