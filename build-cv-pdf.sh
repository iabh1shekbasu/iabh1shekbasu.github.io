#!/bin/bash
# Builds the CV files:
#   assets/pdfs/cv_full.pdf                full CV, printed from cv.html with headless Chrome
#   assets/pdfs/cv_one_page.pdf            one-page CV, compiled from cv_one_page.tex
#   assets/pdfs/cv_one_page_preview.png    image of the one-page CV (for the toggle on cv.html)
# Needs Chrome, a TeX engine (tectonic or pdflatex) and pdftoppm (poppler).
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

# Full CV. "?print" makes eml.js reveal the email address before printing; the
# time budget lets web fonts finish loading first.
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf="$TMP/cv_full.pdf" "file://$PWD/cv.html?print" 2>/dev/null
[[ -s "$TMP/cv_full.pdf" ]] || { echo "Full CV PDF was not written" >&2; exit 1; }
place "$TMP/cv_full.pdf" "$OUT_DIR/cv_full.pdf"

# One-page CV, from LaTeX.
if command -v tectonic >/dev/null 2>&1; then
  tectonic --outdir "$TMP" cv_one_page.tex >/dev/null 2>&1
elif command -v pdflatex >/dev/null 2>&1; then
  pdflatex -interaction=nonstopmode -halt-on-error -output-directory "$TMP" cv_one_page.tex >/dev/null
  pdflatex -interaction=nonstopmode -halt-on-error -output-directory "$TMP" cv_one_page.tex >/dev/null
else
  echo "No TeX engine found. Install one (brew install tectonic) to build the one-page CV." >&2; exit 1
fi
[[ -s "$TMP/cv_one_page.pdf" ]] || { echo "One-page CV PDF was not written" >&2; exit 1; }
if command -v pdfinfo >/dev/null 2>&1; then
  pages="$(pdfinfo "$TMP/cv_one_page.pdf" | awk '/^Pages:/{print $2}')"
  [[ "$pages" == "1" ]] || { echo "One-page CV is $pages pages; trim cv_one_page.tex" >&2; exit 1; }
fi
place "$TMP/cv_one_page.pdf" "$OUT_DIR/cv_one_page.pdf"

# Preview image of the one-page CV.
command -v pdftoppm >/dev/null 2>&1 || { echo "pdftoppm not found (brew install poppler)" >&2; exit 1; }
pdftoppm -png -r 180 -singlefile "$TMP/cv_one_page.pdf" "$TMP/cv_one_page_preview"
place "$TMP/cv_one_page_preview.png" "$OUT_DIR/cv_one_page_preview.png"
