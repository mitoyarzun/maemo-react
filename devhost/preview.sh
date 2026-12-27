#!/usr/bin/env bash
# Show an application without a tablet: run it in the desktop host on a virtual
# 800x480 screen and save a screenshot.
#
#   devhost/preview.sh <application folder> <out.png> [arguments of the application...]
#   devhost/preview.sh ../tocata /tmp/tocata.png --demo
#
# Build the application first (npm run build in its folder makes dist/app.js).
# This script builds the desktop host. It uses Docker, unless this computer has
# GTK 2, Xvfb and curl 8.22 or later. It needs no n810-modern checkout and no
# n810-build volume.
#   WAIT=8   seconds between the start and the screenshot (default 5)
# The localStorage of the application is empty at each start.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"
IMAGE="${IMAGE:-maemo-react-dev}"
WAIT="${WAIT:-5}"

if [ "${1:-}" != --inside ]; then
  [ $# -ge 2 ] || { sed -n '2,/^set /s/^# \{0,1\}//p' "$0" >&2; exit 2; }
  [ -f "$1/dist/app.js" ] || { echo "no $1/dist/app.js -- run 'npm run build' in $1" >&2; exit 1; }
  [ -f "$REPO/prelude/dist/prelude.js" ] || { echo "no prelude -- run 'npm ci && npm run build:prelude' in $REPO" >&2; exit 1; }
  APP="$(cd "$1" && pwd)"
  OUT="$2"
  shift 2
  if pkg-config --exists gtk+-2.0 'libcurl >= 8.22' 2>/dev/null && command -v Xvfb >/dev/null; then
    WAIT="$WAIT" "$HERE/preview.sh" --inside "$APP" "$@" > "$OUT.tmp" || { rm -f "$OUT.tmp"; exit 1; }
  else
    command -v docker >/dev/null || { echo "docker not found, and no GTK 2, Xvfb and curl 8.22 on this computer" >&2; exit 1; }
    docker image inspect "$IMAGE" >/dev/null 2>&1 || {
      echo "building the image $IMAGE (once, some minutes)" >&2
      docker build -q -t "$IMAGE" "$HERE" >/dev/null
    }
    docker run --rm --init -e WAIT="$WAIT" -v "$REPO:/repo" -v "$APP:/app:ro" -w /repo \
      "$IMAGE" devhost/preview.sh --inside /app "$@" > "$OUT.tmp" || { rm -f "$OUT.tmp"; exit 1; }
  fi
  mv "$OUT.tmp" "$OUT"
  echo "$OUT"
  exit
fi

# Here GTK, Xvfb and curl are present. The PNG goes to the standard output, so
# all other output goes to the standard error.
APP="$2"
shift 2
"$REPO/runtime/build.sh" desktop >/tmp/mr-preview-build.log 2>&1 || { tail -20 /tmp/mr-preview-build.log >&2; exit 1; }
T="$(mktemp -d)"
trap 'kill ${HPID:-} ${XPID:-} 2>/dev/null || true; rm -rf "$T"' EXIT
mkfifo "$T/display"
# Xvfb selects a free display and keeps its screen in an XWD file.
Xvfb -displayfd 3 -screen 0 800x480x24 -fbdir "$T" 3>"$T/display" >/dev/null 2>&1 &
XPID=$!
read -r N < "$T/display"
DISPLAY=":$N" MR_DATA_DIR="$T/data" "$REPO/runtime/build/desktop/bin/maemo-react-host" "$APP/dist/app.js" "$@" >&2 &
HPID=$!
sleep "$WAIT"
kill -0 $HPID 2>/dev/null || { echo "the application ended before the screenshot" >&2; exit 1; }
python3 - "$T/Xvfb_screen0" <<'PY'
import struct, sys, zlib
d = open(sys.argv[1], 'rb').read()
h = struct.unpack('>25I', d[:100])
w, height, order, stride = h[4], h[5], h[7], h[12]
pixels = d[h[0] + h[19] * 12:]
r, g, b = (2, 1, 0) if order == 0 else (1, 2, 3)
rows = bytearray()
for y in range(height):
    line = pixels[y * stride:y * stride + w * 4]
    row = bytearray(w * 3)
    row[0::3], row[1::3], row[2::3] = line[r::4], line[g::4], line[b::4]
    rows += b'\0' + row
def chunk(t, c): return struct.pack('>I', len(c)) + t + c + struct.pack('>I', zlib.crc32(t + c))
sys.stdout.buffer.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, height, 8, 2, 0, 0, 0))
                        + chunk(b'IDAT', zlib.compress(bytes(rows))) + chunk(b'IEND', b''))
PY
