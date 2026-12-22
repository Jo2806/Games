# Anweisung: Darstellung Dunkel, Hell und Kontrast für <SPIEL>.html

> **Wichtig:** Mit „Spiel“ und `<SPIEL>` ist in dieser Anweisung immer das Spiel gemeint, das in **diesem Projekt** entwickelt wird, also nicht Wordle. `<SPIEL>.html` ist dessen Datei im Repo. Wordle dient nur als Vorlage.

> **Schon umgesetzt?** Projekte, die diese Anleitung bereits umgesetzt haben, prüfen den Abschnitt „Änderungen an dieser Anleitung“ ganz unten und ziehen neue Einträge nach.

Baue in <SPIEL>.html (Repo jo2806/games) dieselbe Einstellung „Darstellung“ mit den drei Farbmodi **Dunkel**, **Hell** und **Kontrast** ein, wie sie in Wordle umgesetzt ist, mit **exakt denselben Farben**. Vorlage ist **wordle.html auf main** (Stand Wordle v2026-12-22.1). Alle Spiele haben schon dieselben Grundfarben (`--bg`, `--panel`, `--tile`, `--line`, `--tx`, `--dim`, `--gold`, `--gold-d`) und ein Einstellungsfenster auf der Startseite. Die Darstellung kommt dort als **erste Option** hinein.

## Was im Wordle-Code zu finden ist (wordle.html)
- Kleines Skript im `<head>` direkt nach den Meta-Tags: setzt die Klasse **vor** dem ersten Zeichnen (kein Aufblitzen im falschen Modus).
- `thGet()`, `thSet(t)` und der Klick-Handler auf `#set`: Speichern und Umschalten.
- HTML im Einstellungsfenster `#set`: `<h3>Darstellung</h3>` und `.thm` mit drei `.tho`-Knöpfen.
- CSS: `.thm`, `.tho`, `.thp` (Vorschaubilder), danach die Blöcke `html.lt{…}` (Hell) und `html.hc{…}` (Kontrast).
- Speicher-Schlüssel `wq-th` mit den Werten `dark` (Standard), `light`, `contrast`.

## Verhalten (Vorgaben von Jo)
1. **Standard ist Dunkel.** Ohne gespeicherten Wert bleibt alles wie bisher.
2. **Immer die erste Option im Einstellungsfenster**, mit der Überschrift „Darstellung“, darunter drei gleich breite Karten nebeneinander: Vorschau, Name, eine kurze Zeile. **Kein** Hinweistext darunter (kein „Gilt sofort …“).
   - Dunkel · „Anthrazit mit Gold“
   - Hell · „Hellgrau mit Gold“
   - Kontrast · „Schwarz auf Weiß, kräftige Farben“
3. **Wirkt sofort** beim Antippen, überall (Startseite, Spielfeld, Tastatur, alle Fenster, „Was ist neu“, Bestenlisten). Das Fenster bleibt offen.
4. **Gespeichert** in `<präfix>-th` (Präfix des Spiels, z. B. `sd-th`), Werte `dark` / `light` / `contrast`.
5. **Vor dem ersten Zeichnen anwenden** (Skript im `<head>`), dazu `theme-color` und die iOS-Statusleiste umstellen (siehe unten).
6. **Startseiten-Layout bleibt unverändert.** Die Modi ändern nur Farben, Rahmen und Schatten, nie Größen oder Abstände.
7. **Hell:** neutrales Hellgrau mit weißen Flächen. **Keine** Gold- oder Ockerflächen als Hintergrund. Gold bleibt die Akzentfarbe: Hauptknöpfe gold mit dunkler Schrift (**nicht schwarz**), Auswahl mit hellgoldener Fläche und kräftigem Goldrahmen. Kontraste nicht übertreiben.
8. **Kontrast:** für Spieler, die schlecht sehen. Weißer Grund, schwarze Schrift, schwarze 2-px-Rahmen, kräftige Farben, fette Schrift auf Feldern und Tasten, keine Schatten.

## Farben (exakt übernehmen)

### Grundfarben (CSS-Variablen)
| Variable | Rolle | Dunkel (`:root`) | Hell (`html.lt`) | Kontrast (`html.hc`) |
|---|---|---|---|---|
| `--bg` | Seitenhintergrund | `#1b1c1e` (mit Körnung) | `#f0f0f2` (ohne Körnung) | `#fff` |
| `--panel` | Fenster, Zweitknöpfe | `#252628` | `#ffffff` | `#fff` |
| `--tile` | Felder, Karten | `#2d2e31` | `#ffffff` | `#fff` |
| `--line` | Rahmen | `#3b3c40` | `#cfd0d6` | `#000` |
| `--tx` | Schrift | `#ece8df` | `#1d1e22` | `#000` |
| `--dim` | Zweitschrift | `#8d8b86` | `#5e616a` | `#2b2b2b` |
| `--gold` | Akzent-Schrift, Rahmen | `#c9b17a` | `#8a6516` | `#000` |
| `--gold-d` | Auswahl-Fläche | `#2a2519` | `#f8eed5` | `#fff4c2` |
| `color-scheme` | | `dark` | `light` | `light` |

### Spielfarben
| Rolle | Dunkel | Hell | Kontrast |
|---|---|---|---|
| Richtig / Erfolg (Wordle-Grün, `--gc`) | `#4f7a5a`, Schrift weiß | `#4e9a5f`, Schrift weiß | `#178a3a`, Schrift weiß |
| Teilweise / Hinweis (Wordle-Ocker, `--gp`) | `#a98a3f`, Schrift weiß | `#c9a133`, Schrift weiß | `#ffc400`, Schrift **schwarz** |
| Verbraucht / nicht enthalten (`--ka`) | `#242528`, Schrift `#6a6a6e` | `#b9bcc3`, Schrift weiß | `#c4c4c4`, Schrift schwarz bzw. `#555` auf Tasten |
| Fehler / Strafe | `#a4493d`, rote Schrift `#d0574a` | `#a4493d`, rote Schrift `#b3402f` | `#a4493d`, rote Schrift `#d0574a` |
| Freie Taste (`--kb`) | `#4b4c51`, Schrift hell | `#ffffff`, Schrift `#1d1e22`, Schatten `inset 0 0 0 1px #d3d5da, 0 1px 0 #a9acb4` | `#fff`, Schrift schwarz fett, Rahmen `inset 0 0 0 2px #000` |
| Funktionstaste (Löschen, Hinweis) | `#2f3033` | `#e2e4e8` | `#e4e4e4` |

Spiele mit eigenen Zusatzfarben (z. B. `--red`, `--cu`, `--br`) legen diese drei Mal fest nach derselben Regel: Hell etwas klarer und kräftiger als Dunkel, Kontrast voll gesättigt und mit Schrift, die mindestens 4,5 : 1 Kontrast hat.

### Knöpfe, Auswahl, Fenster
| Element | Dunkel | Hell | Kontrast |
|---|---|---|---|
| Hauptknopf (`.main`, „Prüfen“, „Los geht’s“) | `#c9b17a`, Schrift `#1b1c1e` | `#d6b565`, Schrift `#2a2210`, Schatten `0 1px 2px rgba(90,65,10,.22), 0 6px 16px rgba(90,65,10,.12)` | `#ffd60a`, Rahmen 2 px `#000`, Schrift `#000` fett, kein Schatten |
| Zweitknopf (`.main.ghost`) | `--panel`, Rahmen `--line` | `#fff`, Rahmen 1 px `#cfd0d6`, Schatten `0 1px 2px rgba(20,22,30,.06)` | `#fff`, Rahmen 2 px `#000` |
| Löschen / Gefahr (`.main.dng`) | `#8a4a4a`, Schrift weiß | `#b3402f`, Schrift weiß | `#8a4a4a`, Schrift weiß |
| Gewählter Chip / Karte (`.on`) | Fläche `--gold-d`, Rahmen `--gold` | Fläche `#f8eed5`, Rahmen `#b38a2c` plus `inset 0 0 0 1px #b38a2c` | Fläche `#fff4c2`, Rahmen `#000` plus `inset 0 0 0 2px #000` |
| Aktives Feld | Rahmen 2 px `--gold`, Schein `rgba(201,177,122,.15)` | Rahmen `#b38a2c`, Schein `0 0 0 3px rgba(179,138,44,.25)` | Rahmen 3 px `#000`, Fläche `#fff4c2` |
| Leere Felder | `--tile`, Rahmen `--line` | Rahmen 1,5 px `#9a9da6` | Rahmen 2 px `#000` |
| Fortschrittsbalken leer / voll | `--tile` / `--gold` | `#d5d6dc` / `#c9a447` | `#c4c4c4` / `#000` |
| Abdunklung hinter Fenstern | `rgba(10,10,11,.72)` | `rgba(20,21,24,.4)` (Auswahlliste `.28`) | `rgba(0,0,0,.55)` |
| Fenster (`.hbox`, `.card`) | `--panel`, Rahmen `--line` | weiß, Schatten `0 18px 50px rgba(20,22,30,.22)` | weiß, Rahmen 2 px `#000` |
| Fließtext in Fenstern | `#cfcac0` | `#33353b` | `#000` |
| „Neu“-Plakette | Schrift `#8fb0ee` | Schrift `#2456b3` | Schrift `#0b3d91` |
| Update-Banner | `#3a6fd0` (bleibt) | Schatten `0 10px 30px rgba(40,60,110,.3)` | zusätzlich Rahmen 2 px `#000` |
| Zahnrad | `--tx`, Deckkraft .85 | `#3d4047`, Deckkraft .85 | `#000` |

Feste Farbwerte im Code (`#4f7a5a` usw.) durch Variablen ersetzen, damit die drei Blöcke greifen. Was per JavaScript als Inline-Stil oder in SVG gezeichnet wird, liest ebenfalls die Variablen (`style.background="var(--gc)"`) oder wählt die Farbe nach der aktiven Klasse.

## Bausteine

### Im `<head>`, nach den Meta-Tags `theme-color` und `apple-mobile-web-app-status-bar-style`
```html
<script>
(function(){var t="dark";try{t=localStorage.getItem("<präfix>-th")||"dark"}catch(e){}
var r=document.documentElement,m=document.querySelector('meta[name="theme-color"]'),b=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
if(t==="light"){r.classList.add("lt");if(m)m.content="#f0f0f2";if(b)b.content="default"}
else if(t==="contrast"){r.classList.add("hc");if(m)m.content="#ffffff";if(b)b.content="default"}})();
</script>
```

### Umschalten
```js
function thGet(){const t=ls.get("<präfix>-th");return t==="light"||t==="contrast"?t:"dark"}
function thSet(t){ls.set("<präfix>-th",t);const r=document.documentElement;
  r.classList.toggle("lt",t==="light");r.classList.toggle("hc",t==="contrast");
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="light"?"#f0f0f2":t==="contrast"?"#ffffff":"#1b1c1e";
  const b=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(b)b.content=t==="dark"?"black-translucent":"default";
  document.querySelectorAll(".tho").forEach(o=>{const on=o.dataset.th===t;o.classList.toggle("on",on);o.setAttribute("aria-checked",on)})}
```
Beim Öffnen des Einstellungsfensters `thSet(thGet())` aufrufen (markiert die aktive Karte), ein Tipp auf eine `.tho` ruft `thSet(o.dataset.th)`.
Auf dem iPhone als Home-Bildschirm-App übernimmt die Statusleiste die Änderung erst beim nächsten Öffnen der App. Das ist bekannt und in Ordnung.

### Auswahl im Einstellungsfenster
HTML (als erster Abschnitt, Buchstabe in der Vorschau = Anfangsbuchstabe des Spiels):
```html
<h3>Darstellung</h3>
<div class="thm" role="radiogroup" aria-label="Darstellung">
<button class="tho" role="radio" data-th="dark"><span class="thp dk"><i class="h">S</i><span><i class="c"></i><i class="p"></i><i></i></span><i class="b"></i></span><b>Dunkel</b><small>Anthrazit mit Gold</small></button>
<button class="tho" role="radio" data-th="light"><span class="thp lt0"><i class="h">S</i><span><i class="c"></i><i class="p"></i><i></i></span><i class="b"></i></span><b>Hell</b><small>Hellgrau mit Gold</small></button>
<button class="tho" role="radio" data-th="contrast"><span class="thp hc0"><i class="h">S</i><span><i class="c"></i><i class="p"></i><i></i></span><i class="b"></i></span><b>Kontrast</b><small>Schwarz auf Weiß, kräftige Farben</small></button>
</div>
```
CSS (unverändert aus Wordle übernehmen):
```css
.thm{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px}
.tho{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px;border-radius:14px;background:var(--tile);border:1px solid var(--line);text-align:left}
.tho b{font-size:15px;font-weight:600;margin-top:8px}.tho small{font-size:12px;color:var(--dim)}
.tho.on{background:var(--gold-d);border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}.tho.on b{color:var(--gold)}
.thp{width:100%;height:84px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border:1px solid}
.thp i{display:block;font-style:normal}.thp .h{font:700 17px Geist,sans-serif;letter-spacing:-.02em}
.thp>span{display:flex;gap:3px}.thp>span i{width:16px;height:16px;border-radius:4px}.thp i.c{background:#4f7a5a}.thp i.p{background:#a98a3f}
.thp .b{width:62px;height:11px;border-radius:4px}
.thp.dk{background:#1b1c1e;border-color:#3b3c40}.thp.dk .h{color:#c9b17a}.thp.dk>span i:last-child{background:#2d2e31;border:1px solid #3b3c40}.thp.dk .b{background:#c9b17a}
.thp.lt0{background:#f0f0f2;border-color:#cfd0d6}.thp.lt0 .h{color:#876519}.thp.lt0>span i:last-child{background:#fff;border:1px solid #b9bbc3}.thp.lt0 .b{background:#d6b565}.thp.lt0 i.c{background:#4e9a5f}.thp.lt0 i.p{background:#c9a133}
.thp.hc0{background:#fff;border:2px solid #000}.thp.hc0 .h{color:#000}.thp.hc0>span i:last-child{background:#fff;border:2px solid #000}.thp.hc0 .b{background:#ffd60a;border:1.5px solid #000}.thp.hc0 i.c{background:#178a3a}.thp.hc0 i.p{background:#ffc400}
html.lt .tho{box-shadow:0 1px 2px rgba(20,22,30,.06)}
html.lt .tho.on{border-color:#b38a2c;box-shadow:inset 0 0 0 1px #b38a2c}
html.hc .tho{border:2px solid #000;background:#fff;color:#000}
html.hc .tho.on{background:#fff4c2;border-color:#000;box-shadow:inset 0 0 0 2px #000}
```
Die Vorschaukarten zeigen bewusst immer die festen Farben ihres Modus, nicht die aktuellen Variablen.

### Hell- und Kontrast-Blöcke
Die Blöcke `html.lt{…}` und `html.hc{…}` mit den Werten aus den Tabellen oben ans Ende des `<style>` setzen. Für jedes Element des Spiels, das im Dunkel-Modus eine feste Farbe hat (eigene Felder, Linien, Symbole, SVG-Striche), eine passende Regel in beiden Blöcken ergänzen. Hell entfernt die Körnung im Hintergrund (`background:var(--bg)`).

## Prüfen vor dem PR
- Alle drei Modi auf iPhone-Größe (390×844) und klein (375×667) durchklicken: Startseite, Einstellungen, Spielfeld mit allen Zustandsfarben, Tastatur bzw. Bedienleiste, Hilfe, Bestenliste, Ergebnis, „Was ist neu“.
- Keine Stelle bleibt dunkel im Hell-/Kontrast-Modus (feste Farben suchen: `grep -n '#[0-9a-f]\{6\}' <SPIEL>.html`).
- Startseite passt in allen Modi gleich auf eine Seite, nichts verschiebt sich.
- Neuladen behält den Modus, ohne kurz dunkel aufzublitzen.

## Release
- `APP_VER` erhöhen und einen Eintrag in „Was ist neu“ mit kleinem Bild der drei Vorschaukarten (wie `WN_PIC.hc` in Wordle), z. B. „Dunkel, Hell oder Kontrast · Über das Zahnrad stellst du die Darstellung ein.“
- Zu jeder Änderung ein spielbares Artefakt mitliefern.
- Auf dem Arbeitszweig committen und einen PR öffnen ist ohne Rückfrage in Ordnung. **Vor jeder Übernahme nach main (Live-Gang) Jo fragen.** Danach nur kurz „Live: <Spiel> vX“.

## Änderungen an dieser Anleitung
Neueste oben, Zeiten in deutscher Zeit.

- **22.12.2026, 06:50:** Anleitung angelegt (Stand Wordle v2026-12-22.1).
