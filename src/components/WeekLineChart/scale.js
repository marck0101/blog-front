/** Topo "redondo" da escala: 1, 2, 2,5 ou 5 × 10^k, no mínimo 1 */
export function niceMax(v) {
  if (!Number.isFinite(v) || v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => v <= s * exp);
  return step * exp;
}
