# Anweisung: Home-Icon und Weg nach Spielende für <SPIEL>.html

> **Wichtig:** Mit „Spiel“ und `<SPIEL>` ist in dieser Anweisung immer das Spiel gemeint, das in **diesem Projekt** entwickelt wird (Sudoku, Brücken, Schiffe versenken oder ein neues Spiel), nicht Wordle. Wordle dient nur als Vorlage.

> **Schon umgesetzt?** Projekte, die diese Anleitung bereits umgesetzt haben, prüfen den Abschnitt „Änderungen an dieser Anleitung“ ganz unten und ziehen neue Einträge nach.

**Problem:** Wer das Fenster „Geschafft!“ mit dem ✕ schließt, sieht nur noch das fertige Spielfeld. Der kleine Zurück-Pfeil oben links ist als Weg zur Startseite nicht zu erkennen.

**Lösung, in allen Spielen gleich:**
1. Oben links steht ein **Haus** statt des Pfeils, überall exakt dasselbe Symbol.
2. Nach Spielende stehen unter dem Spielfeld dauerhaft eine **Ergebnisleiste** und zwei große Knöpfe: **Startseite** und **Neues Rätsel**. Sie ersetzen die Bedienelemente, die dann keine Funktion mehr haben.
3. Auch im Ergebnisfenster heißt der Weg zurück **„Zur Startseite“**, mit demselben Haus.

Vorlage ist Wordle **v2026-12-22.2**. Solange diese Version nicht auf main ist, gilt die Testversion https://claude.ai/artifact/Gpu5P5YPeG5UdeUsdp9ULa. Der Code unten ist vollständig, wordle.html wird dafür nicht gebraucht.

## Verhalten
1. **Haus oben links** (`#bk`): gleiche Knopfgröße (40 × 40 px) und Position wie der Pfeil, Symbol 24 px (in Wordle 22 px), `aria-label="Zur Startseite"`. Die Funktion bleibt unverändert: Eine laufende Runde wird gespeichert, die Startseite bietet „Spiel fortsetzen“ an.
2. **Das Haus steht nur für die Startseite.** Der Pfeil „Zurück“ zum Rückgängigmachen eines Zuges (`#un`) bleibt, wie er ist.
3. **Zeitpunkt:** Leiste und Knöpfe erscheinen zusammen mit dem Ergebnisfenster, also erst nach dem Feuerwerk. Sie liegen dahinter und sind nach dem Schließen sofort da, egal ob per ✕ oder Tipp daneben.
4. **Ergebnisleiste:** links der Ausgang („Gelöst“, „Gewonnen“, „Verloren“), in der Mitte gold das Wichtigste (in Rätseln die Zeit), rechts „▲ Ergebnis“. Ein Tipp öffnet dasselbe Ergebnisfenster wieder, beliebig oft. Es wird dabei **kein** zweiter Eintrag in der Bestenliste angelegt.
5. **Knöpfe:** links „Startseite“ mit Haus als Zweitknopf, rechts der goldene Hauptknopf, beide gleich breit. Er heißt wie im Ergebnisfenster und macht dasselbe: „Neues Rätsel“, im Duell „Neues Duell“, in Wordle „Neue Runde“.
6. **Kein neues Spiel möglich** (Tagesrätsel, Wort des Tages): nur **ein** Knopf „Startseite“, volle Breite und gold.
7. **Ergebnisfenster:** oben der goldene Hauptknopf, darunter „Zur Startseite“ mit Haus als Zweitknopf. Der bisherige Knopf „Einstellungen“ führte ebenfalls auf die Startseite und wird nur umbenannt. Das ✕ bleibt.
8. **Neues Spiel oder Fortsetzen:** Leiste und Knöpfe verschwinden, die Bedienelemente sind wieder da.
9. **Startseite unverändert.** Nur der Spielbildschirm ändert sich.

## Wo es in den Spielen sitzt (Stand main, 22.12.2026)
| | Sudoku | Brücken | Schiffe |
|---|---|---|---|
| Datei zum Bearbeiten | `sudoku.html` | `bruecken-src/src/bruecken.html`, dann `bruecken-src/build.sh <version>` | `schiffe.html` |
| Knopf oben links | `#bk` | `#bk` (`aria-label` ist dort noch „Einstellungen“) | `#bk` |
| Nach Spielende ausblenden (Klasse `ctl`) | `#pad` und `#act` | `#pal` | `#pal`, im Duell 3 Schüsse zusätzlich die Werkzeugleiste `#d3t` (steht fest im CSS, weil ihr `className` bei jedem Zeichnen neu gesetzt wird) |
| Ergebnisfenster öffnen | in `fin()`: `showM(html)` | in `fin()`: `showM(html)` | in `fin()` und am Ende des Duells (`duEnd`) |
| Knopf zur Startseite im Fenster | `#cf` „Einstellungen“ | `#cf` „Einstellungen“ | `#cf` nur beim Tagesrätsel, sonst **neu ergänzen** (Rätsel und Duell) |
| `endOff()` aufrufen (überall, wo `won=false` gesetzt wird) | `setup()` | `setup()` | `resume()`, `build()`, `duStart()`, `duResume()` |
| Spielfeld neu einpassen | `fitK="";fit()` | `fitK="";fit()` | `dispatchEvent(new Event("resize"))` |
| Hauptknopf | `newGame()` | `newGame()` | `newGame()`, im Duell der Code von `#nwd` (als `newDuel()` herausziehen) |

## Code

### Haus-Symbol (exakt übernehmen)
Für `#bk` mit `width="24" height="24"`, in den Knöpfen mit 20:
```html
<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11.2L12 4l8.5 7.2"/><path d="M5.8 9.6V20h12.4V9.6"/><path d="M9.8 20v-5.6h4.4V20"/></svg>
```
Es nimmt die Schriftfarbe des Knopfs an (`currentColor`) und passt so in Dunkel, Hell und Kontrast.

### HTML
Als **letztes Element** in `#app`. Die Bedienelemente aus der Tabelle bekommen die Klasse `ctl`.
```html
<div id="endb" hidden><button id="res"></button><div class="finb"><button class="main ghost" id="finh"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11.2L12 4l8.5 7.2"/><path d="M5.8 9.6V20h12.4V9.6"/><path d="M9.8 20v-5.6h4.4V20"/></svg>Startseite</button><button class="main" id="fina">Neues Rätsel</button></div></div>
```

### CSS
Ans Ende des `<style>`:
```css
#endb{flex:none;padding:6px 0 4px}
#res{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;height:52px;padding:0 18px;border-radius:14px;background:var(--panel);border:1px solid var(--line);font-size:15px;color:var(--dim)}
#res span{flex:none}#res b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 clamp(15px,4.6vw,20px) "Geist Mono",monospace;color:var(--gold)}
.finb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;margin-top:10px}
.finb .main{height:54px;min-width:0;max-width:none;margin:0;padding:0 8px;white-space:nowrap}
.finb .ghost,#mb #cf.ghost{background:var(--panel);border:1px solid var(--line);color:var(--tx)}
#finh,#mb #cf{display:flex;align-items:center;justify-content:center;gap:8px}
#app.end .ctl,#app.end #d3t{display:none!important}
```
Wer die Darstellung Hell und Kontrast eingebaut hat (siehe `darstellung.md`), behandelt `#res` und `.finb .ghost` wie Zweitknöpfe: Hell mit Schatten `0 1px 2px rgba(20,22,30,.06)`, Kontrast mit 2 px schwarzem Rahmen auf Weiß. Die Zeile `.finb .ghost,…` darf deren Regeln nicht überschreiben, die Blöcke `html.lt` und `html.hc` stehen deshalb dahinter.

### JavaScript
Vor `function closeM()` einsetzen. `REFIT` und `NEW` durch die Aufrufe aus der Tabelle ersetzen („Spielfeld neu einpassen“, „Hauptknopf“):
```js
const HOME_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11.2L12 4l8.5 7.2"/><path d="M5.8 9.6V20h12.4V9.6"/><path d="M9.8 20v-5.6h4.4V20"/></svg>';
let endHtml="";
function endOn(html,o){endHtml=html;$("res").innerHTML="<span>"+o.l+"</span><b>"+o.w+"</b><span>▲ Ergebnis</span>";
  $("fina").hidden=!o.nw;$("fina").textContent=o.nw||"";$("finh").classList.toggle("ghost",!!o.nw);
  $("app").classList.add("end");$("endb").hidden=false;REFIT;endOpen()}
function endOff(){$("app").classList.remove("end");$("endb").hidden=true}
function endOpen(){showM(endHtml);const h=$("mb").querySelector(".hl");if(h){const p=h.closest(".hst"),r=p.getBoundingClientRect(),z=r.height/p.offsetHeight||1;p.scrollTop=Math.max(0,(h.getBoundingClientRect().top-r.top)/z+p.scrollTop-p.clientHeight/2+17)}}
$("res").onclick=endOpen;$("finh").onclick=showStart;$("fina").onclick=()=>NEW;
```
Dann:
- In `fin()` statt `showM(html)`: `endOn(html,{l:"Gelöst",w:fmt(ms),nw:"Neues Rätsel"})`. Beim Tagesrätsel `nw:""`. Im Duell `l:win?"Gewonnen":"Verloren"` und `nw:"Neues Duell"`. Das bisherige Scrollen zum neuen Eintrag direkt danach kann entfallen, das macht `endOpen()`.
- Im Ergebnisfenster: `'<button class="main ghost" id="cf">'+HOME_SVG+'Zur Startseite</button>'`. Beim Tagesrätsel ist es der einzige Knopf und bleibt gold, also ohne `ghost`.
- `endOff()` an allen Stellen aus der Tabelle aufrufen.

### Stolperfallen
- **Schiffe:** Der Klick-Handler von `#mo` prüft `t.id==="cf"` am direkt getroffenen Element. Ein Tipp auf das Haus trifft aber das SVG und bewirkt nichts. Deshalb `t.closest("#cf")` verwenden. Sudoku und Brücken machen das schon richtig.
- **Schiffe:** `#cf` heißt auch der Knopf „Flotte und Feld ändern“ im Menü. Der behält seinen Text.
- **Name `fin`:** In Wordle heißt der Kasten `#fin`. In den anderen Spielen ist `fin()` schon eine Funktion, darum hier `#endb`.
- **Android-Zurück-Taste (Brücken):** immer `showStart()` benutzen, nie die Startseite direkt einblenden, sonst stimmt der Verlauf nicht mehr.
- **Spielfeldgröße:** In Brücken sind die Knöpfe höher als die alte Leiste. Auf kleinen iPhones wird das Spielfeld nach dem Lösen etwas kleiner. Es muss dafür neu eingepasst werden und darf nie überdeckt sein.

## Prüfen vor dem PR
- iPhone-Größe (430 × 932, sichere Ränder 59/34 px), klein (375 × 667) und iPad im Hochformat.
- Runde lösen, Fenster per ✕ und per Tipp daneben schließen: Leiste und Knöpfe sind vollständig sichtbar, nichts scrollt oder überlappt.
- „▲ Ergebnis“ mehrmals öffnen: gleiches Fenster, die Bestenliste hat weiter nur einen neuen Eintrag.
- „Startseite“ unten, „Zur Startseite“ im Fenster (**auch genau auf das Haus tippen**) und das Haus oben links führen zur Startseite. Danach wird kein „Spiel fortsetzen“ für das gelöste Spiel angeboten.
- Mitten im Spiel auf das Haus tippen: „Spiel fortsetzen“ stellt alles wieder her.
- Neues Spiel nach Spielende: Bedienelemente sind wieder da, die Leiste ist weg.
- Alle Spielarten, dazu Tagesrätsel (nur ein Knopf) und Duell gewonnen und verloren.
- Alle vorhandenen Farbmodi.

## Release
- `APP_VER` erhöhen (bei Brücken über das Argument von `build.sh`) und in `WHATS_NEW` einen Eintrag mit Bild der beiden Knöpfe ergänzen. Text: **„Nach dem Spiel geht es klarer weiter“** · „Unter dem fertigen Spielfeld stehen jetzt zwei Knöpfe: „Startseite“ und „Neues Rätsel“. Auch oben links führt ein Haus statt des Pfeils zur Startseite.“
- Zu jeder Änderung ein spielbares Artefakt mitliefern.
- **Vor jeder Übernahme nach main (Live-Gang) Jo fragen.** Danach nur kurz „Live: <Spiel> vX“.

## Änderungen an dieser Anleitung
Neueste oben, Zeiten in deutscher Zeit.

- **22.12.2026, 06:55:** Anleitung angelegt (Stand Wordle v2026-12-22.2).
