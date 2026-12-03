# Personalizador de leitura (laboratório, ficha 01-skins)

Botão "Personalizar a leitura" no post. O painel é um arquivo à parte (`LeituraPanel`, ~1,9 KB gzip), baixado só quando o leitor abre ou passa o mouse/foca o botão.

- **Opções:** tema (sistema, claro, escuro), tamanho do texto (normal, grande, maior), largura da coluna (estreita 40rem, média 48rem, larga 56rem) e cor de destaque (tijolo, azul, verde, violeta, grafite).
- **Formato** `tema-tam-larg-cor`, ex.: `?skin=escuro-grande-media-verde`. Salvo: `localStorage.leitura` = `tam-larg-cor`; o tema fica na chave `theme`. Link `?skin=`: vale só na visita (`sessionStorage.leitura-visita`) até o leitor clicar em "Usar esta skin".
- **Antes de pintar:** `public/theme-init.js` põe `data-tam`, `data-larg` e `data-cor` no `<html>` (2446 B para 4190 B, +1744 B). CSS em `src/styles/leitura.css`.
- **Jornal e Terminal:** continuam sem escuro; o painel mostra só a largura.
- **Eventos (só com consentimento):** `skin_open`, `skin_change` (`skin_part`, `skin_value`), `skin_share`. Liga e desliga junto com "Estilos" em Recursos do blog (`skins`).
- **Fora desta versão:** escolha de fonte, tema papel e alto contraste, 4º tamanho, 4 combinações prontas, moldura retrô, recurso próprio em Recursos (precisa do backend).

## Contraste das cores de destaque (WCAG 2.x)

Texto: link e botão (claro: degrau 600 sobre papel/branco; escuro: degrau 400 sobre tinta/superfície). Borda: degrau 500 (contorno, citação, amostra) contra papel, branco, tinta e superfície. Medido no navegador em `prints-skins/contraste-medido-no-dom.json` e travado por teste (`leitura.test.jsx`).

| Cor | Link claro | Botão claro (branco sobre 600) | Link escuro | Botão escuro (tinta sobre 400) | Borda mínima (claro / escuro) |
|---|---|---|---|---|---|
| Tijolo #D9542B | 5,49 | 6,19 | 5,38 | 5,38 | 3,54 / 3,79 |
| Azul #5687D7 | 5,22 | 5,89 | 5,99 | 5,99 | 3,19 / 4,21 |
| Verde #33995D | 5,42 | 6,11 | 6,01 | 6,01 | 3,18 / 4,22 |
| Violeta #916BC7 | 5,32 | 6,00 | 5,90 | 5,90 | 3,63 / 3,70 |
| Grafite #7C8998 | 5,26 | 5,93 | 5,91 | 5,91 | 3,16 / 4,24 |

Mínimos: texto 4,5:1, borda 3:1. Observação do tema padrão: o tijolo sobre `superficie-2` escura (#232F3D) dá 4,22:1, abaixo de 4,5 para texto pequeno (já era assim; as outras 4 cores ficam em 4,63 ou mais).
