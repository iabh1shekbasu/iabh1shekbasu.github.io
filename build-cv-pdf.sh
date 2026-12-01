#!/bin/bash
# Builds the CV files with headless Chrome:
#   assets/pdfs/cv_full.pdf                full CV, from cv.html
#   assets/pdfs/cv_one_page.pdf            one-page CV, from cv_one_page.tex when a TeX
#                                          engine is installed, else from cv-one-page.html
#   assets/pdfs/cv_one_page_preview.png    image of the one-page CV
# Usage: ./build-cv-pdf.sh
set -euo pipefail
cd "$(dirname "$0")"

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
if [[ ! -x "$CHROME" ]]; then
  CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
fi
[[ -n "$CHROME" && -x "$CHROME" ]] || { echo "Chrome not found. Set CHROME=/path/to/chrome" >&2; exit 1; }

OUT_DIR="assets/pdfs"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT_DIR"

# Chrome flags its output as a download (quarantine). Copy the bytes into a
# fresh file so the committed files carry no such flag.
place() { rm -f "$2"; cat "$1" > "$2"; echo "Wrote $2"; }

# "?print" makes eml.js reveal the email address before printing. The time
# budget lets web fonts finish loading first.
pdf() {
  "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
    --virtual-time-budget=8000 --print-to-pdf="$TMP/$2" "file://$PWD/$1?print" 2>/dev/null
  [[ -s "$TMP/$2" ]] || { echo "PDF was not written for $1" >&2; exit 1; }
  place "$TMP/$2" "$OUT_DIR/$2"
}

pdf cv.html cv_full.pdf
# One-page CV: prefer the LaTeX source; fall back to the HTML version.
if command -v tectonic >/dev/null 2>&1; then
  tectonic --outdir "$TMP" cv_one_page.tex >/dev/null
  place "$TMP/cv_one_page.pdf" "$OUT_DIR/cv_one_page.pdf"
elif command -v pdflatex >/dev/null 2>&1; then
  pdflatex -interaction=nonstopmode -halt-on-error -output-directory "$TMP" cv_one_page.tex >/dev/null
  place "$TMP/cv_one_page.pdf" "$OUT_DIR/cv_one_page.pdf"
else
  echo "No TeX engine found (tectonic or pdflatex); building the one-page CV from cv-one-page.html instead." >&2
  pdf cv-one-page.html cv_one_page.pdf
fi

# Preview image: the one-page sheet at A4 proportions (794 x 1123 CSS px, 2x).
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
  --virtual-time-budget=8000 --window-size=794,1123 \
  --screenshot="$TMP/preview.png" "file://$PWD/cv-one-page.html?print&preview" 2>/dev/null
[[ -s "$TMP/preview.png" ]] || { echo "Preview image was not written" >&2; exit 1; }
place "$TMP/preview.png" "$OUT_DIR/cv_one_page_preview.png"
