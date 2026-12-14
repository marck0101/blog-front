import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/comments.service", () => ({ default: { pendingCount: vi.fn() } }));
vi.mock("../services/suggestions.service", () => ({ default: { newCount: vi.fn() } }));

import CommentsService from "../services/comments.service";
import SuggestionsService from "../services/suggestions.service";
import { notifyPendingCommentsChanged, usePendingComments } from "./pendingComments";
import { notifyNewSuggestionsChanged, useNewSuggestions } from "./newSuggestions";

afterEach(() => vi.clearAllMocks());

// Os dois selos da sidebar seguem o mesmo contrato: número inicial da API e
// atualização imediata pelo evento da tela correspondente.
describe.each([
  ["comentários pendentes", usePendingComments, notifyPendingCommentsChanged, () => CommentsService.pendingCount],
  ["sugestões novas", useNewSuggestions, notifyNewSuggestionsChanged, () => SuggestionsService.newCount],
])("selo de %s", (_, useBadge, notify, fetchCount) => {
  it("começa em 0 e mostra o número da API", async () => {
    fetchCount().mockResolvedValue(3);
    const { result } = renderHook(() => useBadge());
    expect(result.current).toBe(0);
    await waitFor(() => expect(result.current).toBe(3));
  });

  it("o evento da tela atualiza sem nova requisição; valor inválido vira 0", async () => {
    fetchCount().mockResolvedValue(3);
    const { result } = renderHook(() => useBadge());
    await waitFor(() => expect(result.current).toBe(3));
    act(() => notify(1));
    expect(result.current).toBe(1);
    act(() => notify("abc"));
    expect(result.current).toBe(0);
    expect(fetchCount()).toHaveBeenCalledTimes(1);
  });

  it("falha da API mantém 0, sem erro", async () => {
    fetchCount().mockRejectedValue(new Error("401"));
    const { result } = renderHook(() => useBadge());
    await act(async () => {});
    expect(result.current).toBe(0);
  });

  it("resposta depois de desmontar é ignorada e o ouvinte sai", async () => {
    let resolve;
    fetchCount().mockReturnValue(new Promise((r) => (resolve = r)));
    const remove = vi.spyOn(window, "removeEventListener");
    const { result, unmount } = renderHook(() => useBadge());
    unmount();
    await act(async () => resolve(9));
    expect(result.current).toBe(0);
    expect(remove).toHaveBeenCalledWith(expect.stringMatching(/-change$/), expect.any(Function));
    remove.mockRestore();
  });
});
