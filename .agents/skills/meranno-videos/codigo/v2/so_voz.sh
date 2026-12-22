# adds the narrated version to a closed video: bash so_voz.sh 6
cd /home/user/meranno-videos/v2; v=$1; N=$(ls final/MERANNO_0${v}_*.mp4 | grep -vE "so-efeitos|com-voz|bpm"); python3 voz.py $v || exit 1
ffmpeg -v error -y -i $N -i som${v}_voz.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-14:TP=-2:LRA=9,aresample=192000,alimiter=limit=0.7:level=false,aresample=48000" -ar 48000 -c:a aac -b:a 256k -t 16 -movflags +faststart ${N%.mp4}_com-voz.mp4
ffmpeg -hide_banner -i ${N%.mp4}_com-voz.mp4 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2 | tr '\n' ' '; bash valida.sh | grep "0$v.*voz"
