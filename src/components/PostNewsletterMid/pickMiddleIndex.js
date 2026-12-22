// Posts com menos blocos de primeiro nível que isto ficam só com a caixa do fim
export const MIN_BLOCKS = 6;
const HEADING = /^H[1-6]$/;

/**
 * Posição da caixa do meio: índice do bloco ANTES do qual ela entra (1..n-1), ou -1.
 * Prefere o começo de um h2 perto da metade (janela de 20% dos blocos), onde a leitura
 * já respira; sem h2 perto, usa a metade e recua para não deixar um título sozinho
 * no fim do trecho de cima.
 */
export function pickMiddleIndex(blocks) {
  const n = blocks.length;
  if (n < MIN_BLOCKS) return -1;
  const mid = Math.floor(n / 2);
  const window = Math.max(1, Math.ceil(n * 0.2));
  let best = -1;
  for (let i = Math.max(1, mid - window); i <= Math.min(n - 1, mid + window); i++) {
    if (blocks[i].tagName !== "H2") continue;
    if (best === -1 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  }
  if (best !== -1) return best;
  let i = mid;
  while (i > 1 && HEADING.test(blocks[i - 1].tagName)) i--;
  return i;
}
