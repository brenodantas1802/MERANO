# fits a finished video to the BPM of a song: bash ritmo.sh 4 125 [song.mp3] [second of the song that is the first strong beat]
# scenes are cut on a 120 BPM grid; speed changes by BPM/120 (doubles/halves so it stays closest to 1)
cd /home/user/meranno-videos/v2; v=$1; b=$2; m=$3; o=${4:-0}; mkdir -p final
f=$(python3 -c "import math;print('%.6f'%min((float('$b')*k/120 for k in (.5,1,2)),key=lambda r:abs(math.log(r))))"); d=$(python3 -c "print('%.4f'%(16/$f))")
P=$(ls final/MERANNO_0${v}_*.mp4 | grep -vE "so-efeitos|com-voz|bpm" | head -1); O=${P%.mp4}_${b}bpm.mp4
V="[0:v]setpts=PTS/$f,fps=60[v]"
if [ -n "$m" ]; then ffmpeg -v error -y -i "$P" -i som${v}_so-efeitos.wav -ss $o -i "$m" -filter_complex "$V;[1:a]atempo=$f,volume=0.8[e];[2:a]aresample=48000,loudnorm=I=-15:TP=-2,aresample=48000,afade=t=out:st=$(python3 -c "print($d-.7)"):d=.7[s];[s][e]amix=2:duration=longest:normalize=0,alimiter=limit=0.75:level=false[a]" -map "[v]" -map "[a]" -t $d -c:v libx264 -preset faster -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$O"
else ffmpeg -v error -y -i "$P" -i som${v}_so-efeitos.wav -filter_complex "$V;[1:a]atempo=$f,volume=5dB,alimiter=limit=0.7:level=false[a]" -map "[v]" -map "[a]" -t $d -c:v libx264 -preset faster -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$O"; fi
echo "$O velocidade x$f duracao ${d}s"
