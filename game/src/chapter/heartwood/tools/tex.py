# Writes game/src/chapter/heartwood/tex.js: three of Chris's texture photos (game/src/edges/bake/tex/), 256 px, as
# data URLs, for the Heartwood's own places.   cd game/src/edges/bake/tex && python3 ../../../chapter/heartwood/tools/tex.py
from PIL import Image
import base64, io, os
here = os.path.dirname(os.path.abspath(__file__))
out = ["// Chris's texture photos for the Heartwood's own places (the same photos the edges' wall kit and the region kits are",
       "// painted from: game/src/edges/bake/tex/), cut down to 256 px so the chapter's page stays small. Used to paint the",
       "// oldest oak, the root ring and its arch, the hollow giant, the fallen belfry's stones and the town gate.",
       "// Made by game/src/chapter/heartwood/tools/tex.py; do not edit by hand."]
for key, f, q in [('bark', 'eldergrove_elder_bark.webp', 78), ('stone', 'eldergrove_ruin_stone.webp', 78), ('moss', 'thorn_moss_ground.webp', 72)]:
    im = Image.open(f).convert('RGB').resize((256, 256), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q)
    out.append(f"export const {key.upper()} = 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}';")
open(os.path.join(here, '..', 'tex.js'), 'w').write('\n'.join(out) + '\n')
