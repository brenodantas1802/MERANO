#!/bin/bash
# bash montar.sh [pasta]  -> workspace ready to preview and render
set -e; K=$(cd "$(dirname "$0")" && pwd); D=${1:-$HOME/meranno-videos}; mkdir -p "$D"/{v2,sons/w,voz/f,seg}
cp -n "$K"/codigo/v2/* "$D/v2/" 2>/dev/null || true; cp -rn "$K"/codigo/prep "$D/v2/"; cp -n "$K"/codigo/sons/* "$D/sons/"; cp -n "$K"/codigo/voz/* "$D/voz/"
sed -i "s#/home/user/meranno-videos#$D#g" "$D"/v2/*.sh "$D"/v2/*.py "$D"/voz/*.py 2>/dev/null; mkdir -p "$D/v2/a" "$D/previa"; sed -i "s#/tmp/claude-0/s/[0-9]*/scratchpad/\?#$D/previa/#g" "$D"/v2/*.{js,sh,py} "$D"/v2/prep/*.py
R=$(cd "$K/../../.." && pwd); sed -i "s#/home/user/brenodantas1802/merano#$R#g" "$D"/v2/prep/*.py
python3 -I - "$K" "$D" <<'P'
import sys,glob,os,shutil
from PIL import Image
K,D=sys.argv[1:]
for f in glob.glob(K+'/imagens/*'):
    b=os.path.basename(f)
    if b.endswith('.png.webp'):Image.open(f).save(f'{D}/v2/a/{b[:-5]}')
    else:shutil.copy(f,f'{D}/v2/a/{b}')
P
for f in "$K"/sons/*.ogg; do ffmpeg -v error -y -i "$f" -c:a pcm_s16le "$D/sons/w/$(basename "${f%.ogg}").wav"; done
for f in "$K"/voz/*.ogg; do [ -e "$f" ] && ffmpeg -v error -y -i "$f" -c:a pcm_s16le "$D/voz/f/$(basename "${f%.ogg}").wav"; done
cd "$D/v2"; touch fila.txt; [ -d node_modules/three ] || npm i three@0.188.0 --no-audit --no-fund --silent
python3 -c "import numpy,scipy,PIL,cv2" 2>/dev/null || pip install -q numpy scipy pillow opencv-python-headless
echo "pronto: $D"
