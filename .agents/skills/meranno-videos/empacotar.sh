#!/bin/bash
# bash empacotar.sh pasta-de-trabalho  -> copies code, images, sounds and voice lines back into the skill
set -e; K=$(cd "$(dirname "$0")" && pwd); D=${1:-$HOME/meranno-videos}; mkdir -p "$K"/codigo/{v2,prep,sons,voz} "$K"/{imagens,sons,voz}
cd "$D/v2"; cp motor.js comum.js cenas.js marca-oficial.js index.html video*.js lista.js render2.js fila.sh fecha.sh valida.sh ritmo.sh so_voz.sh voz.py som2.py "$K/codigo/v2/"; cp prep/*.py "$K/codigo/prep/"; cp ../sons/mede.py "$K/codigo/sons/"; cp ../voz/{gera,refaz,ouve,onda}.py ../voz/inst.sh ../voz/falas.json ../voz/t/ref_pm_santa.wav "$K/codigo/voz/"; cp ../seg/*.py "$K/codigo/prep/"
python3 -I - "$K" "$D" <<'P'
import sys,glob,os,shutil
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as X
K,D=sys.argv[1:]
def f(p):
    b=os.path.basename(p)
    if b.endswith('.png'):
        o=f'{K}/imagens/{b}.webp'
        if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(p):Image.open(p).save(o,quality=90,method=4,alpha_quality=95)
    elif b.endswith(('.jpg','.webp','.woff2','.js')):shutil.copy(p,f'{K}/imagens/{b}')
list(X(2).map(f,glob.glob(D+'/v2/a/*')))
P
for n in $(grep -oE "'[a-z]+_[0-9]+'" som2.py | tr -d "'" | sort -u); do [ -f "$K/sons/$n.ogg" ] || ffmpeg -v error -y -i ../sons/w/$n.wav -t 28 -c:a libvorbis -q:a 5 "$K/sons/$n.ogg"; done
for f in ../voz/f/*.wav; do [ -e "$f" ] && ffmpeg -v error -y -i $f -c:a libvorbis -q:a 6 "$K/voz/$(basename ${f%.wav}).ogg"; done
du -sh "$K" "$K"/*
