#!/bin/bash
# Encodes one video for adaptive playback: four sizes (HLS, one file each) and a playlist listing 540 first,
# so playback starts there and moves with the connection. Usage: scripts/encode-video.sh in.mp4 out-folder
set -euo pipefail
in=$1; out=$2; mkdir -p "$out"
nice -n 10 ffmpeg -v error -y -i "$in" -filter_complex "[0:v]split=4[a][b][c][d];[a]scale=540:-2[v0];[b]scale=360:-2[v1];[c]scale=720:-2[v2];[d]scale=1080:-2[v3]" \
  -map "[v0]" -map 0:a:0 -map "[v1]" -map 0:a:0 -map "[v2]" -map 0:a:0 -map "[v3]" -map 0:a:0 \
  -c:v libx264 -preset veryfast -profile:v high -pix_fmt yuv420p -force_key_frames "expr:gte(t,n_forced*4)" -sc_threshold 0 \
  -crf:v:0 24 -maxrate:v:0 950k -bufsize:v:0 1900k -crf:v:1 25 -maxrate:v:1 420k -bufsize:v:1 840k \
  -crf:v:2 23 -maxrate:v:2 1900k -bufsize:v:2 3800k -crf:v:3 22 -maxrate:v:3 4000k -bufsize:v:3 8000k \
  -c:a aac -ac 2 -b:a:0 80k -b:a:1 56k -b:a:2 96k -b:a:3 128k \
  -f hls -hls_time 4 -hls_playlist_type vod -hls_flags independent_segments+single_file -hls_segment_type fmp4 \
  -hls_segment_filename "$out/%v/video.mp4" -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0,name:540 v:1,a:1,name:360 v:2,a:2,name:720 v:3,a:3,name:1080" "$out/%v/index.m3u8"
