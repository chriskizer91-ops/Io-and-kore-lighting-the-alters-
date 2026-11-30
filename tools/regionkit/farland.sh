#!/bin/sh
# The far land for a region with a place file (Bogmire, the Heartwood...), cut round its frame's middle after each cut:
#   sh tools/regionkit/farland.sh bogmire
set -e
r=$1
c=$(python3 -c "import json;d=json.loads(open('game/src/regions/$r.js').read().split('export default ',1)[1].rstrip().rstrip(';'));print(*d['atlas']['centre'])")
python3 game/src/edges/make_farland.py map/aethermoor-map.html $c $r game/src/edges/farland_$r.js
