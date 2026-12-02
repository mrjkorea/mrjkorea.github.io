#!/bin/sh
# Build a preview copy of this branch where the dashboard is the front door.
# The app keeps its own file (study.html) so the dashboard's links to #levels,
# #placement, #scores and #news still open the app and not the dashboard.
set -e
OUT=${1:-/tmp/site-preview}
rm -rf "$OUT"; mkdir -p "$OUT"
git archive HEAD | tar -x -C "$OUT"
mv "$OUT/index.html" "$OUT/study.html"
cp "$OUT/dashboard.html" "$OUT/index.html"
# inside the copy only: the dashboard's app links -> study.html
python3 - "$OUT" <<'PY'
import sys, pathlib
root = pathlib.Path(sys.argv[1])
p = root / 'index.html'
s = p.read_text(encoding='utf-8')
s = s.replace("'index.html#", "'study.html#").replace('"index.html#', '"study.html#')
p.write_text(s, encoding='utf-8')
d = root / 'dashboard.html'
s2 = d.read_text(encoding='utf-8').replace("'index.html#", "'study.html#").replace('"index.html#', '"study.html#')
d.write_text(s2, encoding='utf-8')
print('built', root)
PY
