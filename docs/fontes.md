# Fontes do tema Relatório de campo

O visual padrão do blog usa três famílias, servidas do próprio site (`public/fonts/`):

| Arquivo               | Família                             | Uso                      | Tamanho |
| --------------------- | ----------------------------------- | ------------------------ | ------- |
| `fraunces-600.woff2`  | Fraunces, peso 600 fixo             | títulos (h1, h2, h3)     | ~17 KB  |
| `plex-sans-400.woff2` | IBM Plex Sans 400                   | texto                    | ~14 KB  |
| `plex-sans-600.woff2` | IBM Plex Sans 600 (serve 500 a 700) | negrito e destaques      | ~15 KB  |
| `plex-mono-400.woff2` | IBM Plex Mono 400                   | datas, números e rótulos | ~9 KB   |

Juntas somam ~55 KB. Antes eram ~98 KB, com o Fraunces variável de 100 a 900 e o hinting TrueType.

## Regras

- **Preload:** só a fonte do título (`public/theme-init.js`). Ela costuma ser o maior elemento da
  primeira tela (LCP). As outras entram com `font-display: swap`.
- **Cache:** `/fonts/*` tem cache de 1 ano, `immutable` (`vercel.json`). Por isso, **toda mudança numa
  fonte exige nome de arquivo novo**. Reaproveitar o nome deixa o leitor com a fonte antiga.
- **Pesos:** Fraunces só no 600, o peso de todos os títulos (`--peso-titulo`). Para usar outro peso,
  gere de novo com o eixo no valor certo, ou volte para a versão variável.
- **Caracteres:** recorte latino da Fontsource (português, espanhol e pontuação comum). Caractere fora
  do recorte cai na fonte do sistema.
- O Plex Mono do Terminal (`public/skins/fonts/`) é outro arquivo e não muda.

## Gerar de novo

Os originais (recorte latino da Fontsource) estão no histórico: commit `6721b42` para o Fraunces e o
Plex Sans, e `public/skins/fonts/ibm-plex-mono-400.woff2` para o Plex Mono.

```bash
pip install fonttools brotli
mkdir -p /tmp/fontes-originais
for f in fraunces-latin-wght ibm-plex-sans-400 ibm-plex-sans-600; do
  git show 6721b42:public/fonts/$f.woff2 > /tmp/fontes-originais/$f.woff2
done
cp public/skins/fonts/ibm-plex-mono-400.woff2 /tmp/fontes-originais/
python scripts/fontes-relatorio.py /tmp/fontes-originais public/fonts
```

Depois, renomeie os arquivos (por causa do cache), atualize `src/styles/relatorio.css` e o preload
em `public/theme-init.js`, e confira o Lighthouse mobile da home.
