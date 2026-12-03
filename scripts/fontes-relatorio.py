"""Gera as fontes enxutas do tema Relatório de campo (P-20261201-08, item 2). Ver docs/fontes.md.

- Fraunces: congela o eixo wght em 600 (único peso usado: h1-h3), sem tabelas de variação.
- IBM Plex Sans 400/600 e Plex Mono 400: mesmos caracteres dos originais (recorte latino), sem hinting.

Uso: python scripts/fontes-relatorio.py <pasta com os originais> public/fonts
Originais esperados: fraunces-latin-wght.woff2, ibm-plex-sans-400.woff2, ibm-plex-sans-600.woff2,
ibm-plex-mono-400.woff2. Requer: pip install fonttools brotli
"""
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

origem = Path(sys.argv[1])
destino = Path(sys.argv[2])


def enxugar(src: Path, dst: Path, wght: int | None = None) -> None:
    font = TTFont(src)
    unicodes = set(font.getBestCmap().keys())
    if wght is not None:
        font = instantiateVariableFont(font, {"wght": wght}, updateFontNames=False)
    opts = Options()
    opts.flavor = "woff2"
    opts.hinting = False  # navegador moderno renderiza sem; corta fpgm/prep/cvt
    opts.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.drop_tables += ["STAT", "DSIG"]
    sub = Subsetter(options=opts)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(dst)
    print(f"{src.name} ({src.stat().st_size} B) -> {dst.name} ({dst.stat().st_size} B)")


enxugar(origem / "fraunces-latin-wght.woff2", destino / "fraunces-600.woff2", wght=600)
enxugar(origem / "ibm-plex-sans-400.woff2", destino / "plex-sans-400.woff2")
enxugar(origem / "ibm-plex-sans-600.woff2", destino / "plex-sans-600.woff2")
enxugar(origem / "ibm-plex-mono-400.woff2", destino / "plex-mono-400.woff2")
