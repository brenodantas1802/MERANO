# renders the picture (no sound) of each video in turn: bash fila.sh 3 6 7 ...   later additions: echo 8 >> fila.txt
cd /home/user/meranno-videos/v2; while pgrep -f "tudo.sh" >/dev/null; do sleep 2; done
while true; do v=$(head -1 fila.txt); [ -z "$v" ] && { sleep 3; continue; }; [ "$v" = fim ] && break; sed -i 1d fila.txt; echo "$v" > agora.txt; t=$SECONDS
nice -n 2 node render2.js $v video 2>&1 | tail -3; [ -s mudo$v.mp4 ] && echo "IMAGEM $v PRONTA em $((SECONDS-t))s ($(date +%T))" || echo "ERRO no video $v"; done
