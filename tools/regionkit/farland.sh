#!/bin/sh
# The far land for a region with a place file (Bogmire, the Heartwood...), cut round its frame's middle after each cut:
#   sh tools/regionkit/farland.sh bogmire
# An island cut (regions.json "island": the Heartisle) is first made on a copy of the map (tools/regionkit/island.py),
# so the far land shows the same new coast and strait as the region.
set -e
r=$1
c=$(python3 -c "import json;d=json.loads(open('game/src/regions/$r.js').read().split('export default ',1)[1].rstrip().rstrip(';'));print(*d['atlas']['centre'])")
map=map/aethermoor-map.html
if python3 -c "import json,sys;sys.exit(0 if json.load(open('tools/regionkit/regions.json'))['$r'].get('island') else 1)"; then
  map=/tmp/$r-map.html; python3 tools/regionkit/island.py $r --map-out $map
fi
python3 game/src/edges/make_farland.py $map $c $r game/src/edges/farland_$r.js
