#!/bin/sh
# Bake, pack, rebuild the creatures5 viewer and take quick looks (slip creatures5):  sh rebake.sh key [key...]
set -e
HERE=$(cd "$(dirname "$0")" && pwd); C2="$HERE/../.."
cd "$C2/tools" && node bake.mjs "$@" 2>&1 | grep -v -i "warning\|reparsing\|eliminate\|trace-warnings" && python3 pack.py "$@" | cut -c1-200
cd "$C2/../.." && node src/creatures2/common/viewer5/build.mjs
cd "$HERE" && python3 look.py "$@"
