# picture + sound -> final: bash fecha.sh 4
cd /home/user/meranno-videos/v2; v=$1; declare -A NM=([1]=01_Personalizador-Tigre [2]=02_Provador [3]=03_Personalizador-Tenis [4]=04_Rabisco [5]=05_Todos-iguais [6]=06_Segunda-feira [7]=07_Paris [8]=08_Chute [9]=09_Presente); n=MERANNO_${NM[$v]}; mkdir -p final
L="loudnorm=I=-14:TP=-2.5:LRA=9,aresample=192000,alimiter=limit=0.6:level=false,aresample=48000"
[ final/$n.mp4 -nt mudo$v.mp4 ] && P=final/$n.mp4 || P=mudo$v.mp4
if [ $P = mudo$v.mp4 ]; then ffmpeg -v error -y -i mudo$v.mp4 -i som$v.wav -c:v libx264 -preset faster -crf 19 -maxrate 28M -bufsize 40M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "$L" -ar 48000 -c:a aac -b:a 256k -t 16 -movflags +faststart final/$n.mp4
else ffmpeg -v error -y -i $P -i som$v.wav -map 0:v -map 1:a -c:v copy -af "$L" -ar 48000 -c:a aac -b:a 256k -t 16 -movflags +faststart final/x$v.mp4 && mv final/x$v.mp4 final/$n.mp4; fi
ffmpeg -v error -y -i final/$n.mp4 -i som${v}_so-efeitos.wav -map 0:v -map 1:a -c:v copy -af "volume=5dB,aresample=192000,alimiter=limit=0.7:level=false,aresample=48000" -ar 48000 -c:a aac -b:a 256k -t 16 -movflags +faststart final/${n}_so-efeitos.mp4
[ -s som${v}_voz.wav ] && ffmpeg -v error -y -i final/$n.mp4 -i som${v}_voz.wav -map 0:v -map 1:a -c:v copy -af "$L" -ar 48000 -c:a aac -b:a 256k -t 16 -movflags +faststart final/${n}_com-voz.mp4
ls -la final/$n*; for f in final/$n*.mp4; do ffmpeg -hide_banner -i $f -vn -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2 | tr '\n' ' '; echo; done
ffmpeg -v error -y -i final/$n.mp4 -vf "select='not(mod(n\,40))',scale=250:-1,tile=8x3:padding=4" -frames:v 1 /tmp/claude-0/s/995852426022/scratchpad/fin$v.jpg
