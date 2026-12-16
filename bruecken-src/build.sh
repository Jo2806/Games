#!/bin/sh
# Baut das Spiel „Brücken“ (Single-File-App): bettet den Rätsel-Generator aus hashi-src/js/hashi-core.js in bruecken.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-16.1}"
OUT="${2:-../bruecken.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/bruecken.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("../hashi-src/js/hashi-core.js","utf8"))
   .replace("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
