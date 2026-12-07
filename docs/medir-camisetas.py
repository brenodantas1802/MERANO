# Measures the tee photos of the Personalizador (public/personalizador/assets/garments/<fit>-v2.webp: front on the left
# half, back on the right) and prints the numbers that js/garments.js (FOTO) needs to place the print in real
# centimetres: the tee's centre line, the top of the collar, the chest width (just under the sleeves) and the hem.
# Run it again whenever a photo changes (owners, 2026-12-07: new photos in the Remix proportions are on the way):
#   python docs/medir-camisetas.py
from pathlib import Path
import numpy as np
from PIL import Image

PASTA = Path(__file__).resolve().parent.parent / "public" / "personalizador" / "assets" / "garments"
for fit in ("regular", "oversized", "boxy"):
    alpha = np.asarray(Image.open(PASTA / f"{fit}-v2.webp").convert("RGBA"))[:, :, 3] > 128
    medidas = {}
    for lado, x0 in (("front", 0), ("back", 768)):
        m = alpha[:, x0:x0 + 768]
        linhas = np.where(m.any(1))[0]
        topo, barra = int(linhas[0]), int(linhas[-1])
        larg = {y: (np.where(m[y])[0][0], np.where(m[y])[0][-1]) for y in range(topo, barra + 1)}
        largura = {y: r - l for y, (l, r) in larg.items()}
        mais_larga = max(largura, key=largura.get)  # sleeves spread out
        # the armpit: first row under the sleeves where the tee is narrower than 70 % of its widest row
        axila = next(y for y in range(mais_larga, barra) if largura[y] < .7 * largura[mais_larga])
        corpo = [y for y in range(axila + 5, int(axila + .35 * (barra - axila)))]
        peito = min(largura[y] for y in corpo)
        centro = float(np.median([(larg[y][0] + larg[y][1]) / 2 for y in range(axila + 5, barra - 5)]))
        medidas[lado] = dict(centro=round(centro, 1), topo=topo, peito=int(peito), barra=barra)
    print(fit, medidas)
