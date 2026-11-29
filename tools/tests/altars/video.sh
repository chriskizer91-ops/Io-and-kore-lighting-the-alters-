#!/bin/sh
# Stitches a walk-through's pictures (walkthrough.py wrote sequence.txt beside them) into a video and a small GIF.
#   sh tools/tests/altars/video.sh /home/claude/shots/walk out_name
D=${1:-/home/claude/shots/walk}; N=${2:-walkthrough}
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/sequence.txt" -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=12,format=yuv420p" -c:v libx264 -preset veryfast -crf 26 "$D/$N.mp4"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/sequence.txt" -vf "fps=4,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer" "$D/$N.gif"
ls -la "$D/$N.mp4" "$D/$N.gif"
