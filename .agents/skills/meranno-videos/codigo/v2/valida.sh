# every final file: packets readable, 960 frames, 16 s
cd /home/user/meranno-videos/v2/final; for f in ${1:-MERANNO_*.mp4}; do e=$(ffmpeg -v error -i $f -c copy -f null - 2>&1 | wc -l); echo "$f erros=$e $(ffprobe -v error -select_streams v -show_entries stream=nb_frames,width,height,duration -of csv=p=0 $f 2>/dev/null)"; done
