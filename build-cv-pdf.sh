#!/bin/bash
# Renders cv.html to assets/pdfs/cv_abhishek_basu.pdf (A4) with headless Chrome.
# Usage: ./build-cv-pdf.sh
set -euo pipefail
cd "$(dirname "$0")"

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
if [[ ! -x "$CHROME" ]]; then
  CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
fi
[[ -n "$CHROME" && -x "$CHROME" ]] || { echo "Chrome not found. Set CHROME=/path/to/chrome" >&2; exit 1; }

OUT="assets/pdfs/cv_abhishek_basu.pdf"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$(dirname "$OUT")"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf="$TMP/cv.pdf" "file://$PWD/cv.html?print" 2>/dev/null
[[ -s "$TMP/cv.pdf" ]] || { echo "PDF was not written" >&2; exit 1; }
# Chrome flags its output as a download (quarantine). Copy the bytes into a
# fresh file so the committed PDF carries no such flag.
rm -f "$OUT"
cat "$TMP/cv.pdf" > "$OUT"
echo "Wrote $OUT"
