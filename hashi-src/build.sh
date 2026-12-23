#!/bin/sh
# Baut die Single-File-App: bettet Generator, Spielarten und PDF-Layout in hashi.html ein.
# js/varianten.js ist eine unveränderte Kopie von bruecken/src/varianten.js aus Jo2806/denkart-games.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-13.1}"
OUT="${2:-../hashi.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/template.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("js/hashi-core.js","utf8"))
   .replace("/*__VAR__*/",()=>"const HashiVar=(()=>{const module={exports:{}};\n"+fs.readFileSync("js/varianten.js","utf8")+"\nreturn module.exports})();self.HashiVar=HashiVar;")
   .replace("/*__REZEPT__*/",()=>fs.readFileSync("js/rezept.js","utf8"))
   .replace("/*__PDF__*/",()=>fs.readFileSync("src/pdf-layout.js","utf8"))
   .replace("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
