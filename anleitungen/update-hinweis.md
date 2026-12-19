# Anweisung: Update-Hinweis und „Was ist neu“ für <SPIEL>.html

> **Wichtig:** Mit „Spiel“ und `<SPIEL>` ist in dieser Anweisung immer das Spiel gemeint, das in **diesem Projekt** entwickelt wird, also nicht Wordle. `<SPIEL>.html` ist dessen Datei im Repo. Wordle dient nur als Vorlage.

> **Schon umgesetzt?** Projekte, die diese Anleitung bereits umgesetzt haben, prüfen den Abschnitt „Änderungen an dieser Anleitung“ ganz unten und ziehen neue Einträge nach.

Baue in <SPIEL>.html (Repo jo2806/games) denselben Update-Hinweis und dasselbe „Was ist neu“-Fenster ein, wie es in Wordle umgesetzt ist, in völliger Analogie. Vorlage ist **wordle.html auf main** (Stand Wordle v2026-12-19.7). Übernimm Code, CSS und Verhalten von dort und passe nur an, was das Spiel verlangt (Speicher-Präfix, Speicherfunktion, Bilder, Einträge).

## Was im Wordle-Code zu finden ist (wordle.html)
- `APP_VER` (Format `JJJJ-MM-TT.N`) und `verNum()` zum Vergleichen von Versionen.
- `WQ_SEEN`: prüft direkt nach dem localStorage-Helfer `ls`, ob das Gerät das Spiel schon einmal benutzt hat, **bevor** irgendetwas gespeichert wird.
- `checkUpd()`, `showUpd()`, Klick-Handler auf `#upd`: Hintergrundprüfung und Banner.
- `WHATS_NEW`, `WN_PIC` mit den Helfern `wT()` (Mini-Kacheln) und `wP()` (Bildrahmen), `showWn(since)`, `wnDate()`: das „Was ist neu“-Fenster.
- HTML `#upd` und `#wn` direkt vor `#toast`; CSS ab `#upd{…}` sowie `.wn…`/`.wt…`-Regeln.
- **wordle-sw.js**: Service Worker, der die installierte Version festhält (siehe Punkt 0). Registriert am Ende des Banner-Codes mit `scope:"./wordle.html"`.
- Speicher-Schlüssel `wq-ver` = zuletzt gesehene Version.

## Verhalten (Vorgaben von Jo, nicht alle stehen im Code)
0. **Update nur auf Tippen (wichtigste Regel).** Eine neue Version darf erst geladen werden, wenn der Spieler auf den blauen Banner tippt. Ohne Service Worker lädt der Browser bei jedem Neuladen, Öffnen der App oder wenn iOS die App neu startet einfach die neueste Datei. Dann erscheint „Was ist neu“ sofort, ohne dass je ein Banner kam (so in Wordle bis v2026-12-19.4 passiert). Darum braucht jedes Spiel einen Service Worker `<SPIEL>-sw.js` wie `wordle-sw.js`: Die Seite kommt **aus dem Cache zuerst** (eigener Cache, z. B. `<spiel>-page`); nur ohne Kopie wird sie aus dem Netz geholt und gespeichert. Der Banner-Tipp holt die neue Datei (`cache:"no-store"`), legt sie unter der Seiten-URL ohne Query in diesen Cache und lädt dann neu. Die Versionsprüfung (`<SPIEL>.html?v=…`) muss am Service Worker vorbei ins Netz gehen (nur Navigationen auf die Seite abfangen). Spiele, die schon einen Service Worker mit „Netz zuerst“ für die Seite haben (Sudoku, Brücken), stellen die Seite auf „Cache zuerst“ um; Schriften, Icons und Offline-Betrieb bleiben wie sie sind.
1. **Prüfung im Hintergrund.** Die Spieler schließen die App/den Browser nie. Darum prüft das Spiel alle 5 Minuten und bei jeder Rückkehr zum Tab bzw. zur App (`visibilitychange`, `focus`, `pageshow`, `online`, höchstens alle 30 s), ob online eine neuere Version liegt: eigene Datei mit `cache:"no-store"` laden und `APP_VER` daraus lesen. Nur eine **neuere** Version zählt.
2. **Banner blau, ohne Kreuz.** Oben mittig eingeblendet, blau (#3a6fd0, weiße Schrift), Text „Neue Version verfügbar“ / „Tippen zum Aktualisieren“. Er bleibt stehen, bis man ihn antippt, auch mitten im Spiel. Blau, damit er sich vom goldenen Spiel abhebt und nicht wie ein Teil der Startseite wirkt. Er sitzt eingeblendet **knapp unterhalb von Statusleiste und Dynamic Island**, nicht tiefer: `top: max(calc(env(safe-area-inset-top) + 8px), 58px)`. 48px waren auf dem iPhone verdeckt, 66px zu tief. Die Mindesthöhe 58px ist nötig, weil Safari im Browser-Tab die Safe Area teils als 0 meldet und der Banner sonst teilweise verdeckt ist (Fehler in Wordle bis v2026-12-19.7). Dieselbe Regel gilt für alle anderen Einblendungen am oberen Rand, zum Beispiel aufklappende Auswahllisten, nie hinter Statusleiste oder Dynamic Island. Ausgeblendet muss er **ganz** verschwinden: `visibility:hidden` und um die eigene Höhe plus Safe Area nach oben verschoben. Sonst schimmert er auf dem iPhone verschwommen hinter der Statusleiste durch (Fehler in Wordle v2026-12-19.2, behoben in v2026-12-19.3).
3. **Startbildschirm-Layout bleibt unverändert.** Banner und Fenster liegen nur darüber (position: fixed), nichts verschiebt sich.
4. **Laufende Runde bleibt erhalten.** Ein Tipp auf den Banner speichert zuerst die Runde (Spielstand-Funktion des Spiels), lädt die Datei mit `cache:"reload"` und dann `location.reload()`. Nach dem Neuladen wird die Runde wie gewohnt wiederhergestellt.
5. **„Was ist neu“ erst nach dem Neuladen.** Das Fenster erscheint einmal, wenn `wq-ver` (bzw. das Gegenstück des Spiels) älter als `APP_VER` ist. Hat ein Gerät noch keinen Versionsschlüssel, aber schon andere Spieldaten (Präfix des Spiels), gilt es als bisheriger Spieler und sieht das Fenster auch. Neue Spieler sehen es nicht. Kreuz und „Los geht’s“ schließen es nur; das Update ist zu diesem Zeitpunkt schon eingespielt.
6. **Alle Versionen bis zur allerersten**, neueste oben, jede in einem eigenen Abschnitt mit Versionsnummer und Datum („19. Dezember 2026“). Die Einträge für alte Versionen aus dem Git-Verlauf der Spieldatei ableiten (`git log -- <SPIEL>.html`).
7. **„Neu“ markieren**: alle Versionen, die neuer sind als die zuletzt gesehene, bekommen ein dezentes blaues „Neu“ und sind **aufgeklappt**. Alle älteren sind **zugeklappt** (Überschriften sichtbar, Aufklappen per Tipp). Untertitel: „N neue Versionen seit deinem letzten Besuch“ bzw. „Neu in Version vX“.
8. **Keine gelben Flächen** hinter den Versionsnummern: neue Versionen nur goldene Schrift, ältere grau. Der kräftige goldene „Los geht’s“-Knopf soll im Fokus bleiben.
9. **„Los geht’s“ fest unten.** Nur die Liste darüber scrollt, der Knopf ist ohne Scrollen erreichbar.
10. **Kurze Texte:** je Eintrag ein kurzer Titel und ein kurzer, leicht verständlicher Satz. **Kleine Layout-Anpassungen** (nur Abstände, Größen, Positionen) werden nicht im Detail beschrieben: nur ein kurzer Eintrag „Kleine Anpassungen am Layout“, ohne Text darunter und ohne Bild (`{h:"Kleine Anpassungen am Layout"}`). **Abgrenzung:** Neue Modi, neue Einstellungen, neue Funktionen und sichtbare Änderungen an Farben oder Darstellung sind nie „kleine Anpassungen“, sie bekommen immer einen eigenen Eintrag mit Bild.
11. **Bilder nur bei neuen Funktionen**, gebaut aus echten Kacheln, Tasten und Knöpfen des Spiels (wie `WN_PIC` in Wordle), keine Bilddateien nötig. Reine Fehlerbehebungen und kleine Korrekturen nur Text.
12. **Bei jedem künftigen Release:** `APP_VER` erhöhen und oben in `WHATS_NEW` einen Eintrag ergänzen.
13. **Versionsnummer öffnet den Versionsverlauf.** Die Versionsnummer unten rechts auf dem Startbildschirm ist antippbar und nur dezent als solche erkennbar (gepunktete Unterstreichung, größere Tippfläche, Layout unverändert). Ein Tipp öffnet dasselbe „Was ist neu“-Fenster mit der ganzen Historie, wie nach einem Update, nur ohne „Neu“-Markierungen und mit **allen** Versionen zugeklappt (auch die neueste), Untertitel „Versionsverlauf · aktuell vX“. In Wordle: `#ver` ist ein `<button>`, `showWn(APP_VER,true)` (Wordle v2026-12-19.7).

## Testversion
- Zu jeder Änderung ein spielbares Artefakt mitliefern und aktuell halten.
- Nur in der Testversion (nicht im Repo) am Skriptende eine kleine Vorführung anhängen: nach 3 Sekunden `showUpd()`, und ein Tipp auf den Banner öffnet statt neu zu laden `showWn("<eine ältere Version>")`, damit man den echten Ablauf mit mehreren neuen Versionen sieht.

## Arbeitsweise
- Auf dem Arbeitszweig committen und einen PR öffnen ist ohne Rückfrage in Ordnung.
- **Vor jeder Übernahme nach main (Live-Gang) Jo fragen.** „push“ von Jo heißt: nach main übernehmen.
- Nach dem Live-Gang nur kurz die Version nennen, z. B. „Live: <Spiel> v2026-12-19.1“.

## Änderungen an dieser Anleitung
Neueste oben, Zeiten in deutscher Zeit.

- **19.12.2026, 15:58:** Mindestabstand des Banners von 48px auf 58px erhöht (`top: max(calc(env(safe-area-inset-top) + 8px), 58px)`), 48px waren auf dem iPhone wieder verdeckt. Regel 10 geschärft: Neue Modi, Einstellungen, Funktionen und sichtbare Farbänderungen sind nie „kleine Anpassungen“ und bekommen immer einen eigenen Eintrag mit Bild.
- **19.12.2026, 13:02:** Banner wieder etwas höher: `top: max(calc(env(safe-area-inset-top) + 8px), 48px)` statt `+ 16px` und `66px`, das war deutlich zu tief. Nur knapp unter die Statusleiste setzen. Gilt auch für andere Einblendungen oben.
- **19.12.2026, 13:00:** Ergänzung zu Regel 10: Kleine Layout-Anpassungen bekommen in „Was ist neu“ nur den Hinweis „Kleine Anpassungen am Layout“, ohne Details und ohne Bild. Ein Eintrag darf dafür ohne `t` sein.
- **19.12.2026, 12:58:** Banner eingeblendet deutlich tiefer: `top: max(calc(env(safe-area-inset-top) + 16px), 66px)`, ausgeblendet um Höhe plus diesen Wert plus 24px nach oben verschoben. Vorher war er auf dem iPhone teilweise hinter Statusleiste bzw. Dynamic Island verdeckt. Gilt ebenso für andere Einblendungen am oberen Rand (in Wordle die Spielart-Auswahl). Siehe Punkt 2 und Wordle v2026-12-19.8.
- **19.12.2026, 12:40:** Regel 13 präzisiert: Beim Öffnen über die Versionsnummer sind alle Versionen zugeklappt.
- **19.12.2026, 12:37:** Neue Regel 13 „Versionsnummer öffnet den Versionsverlauf“: Versionsnummer unten rechts dezent antippbar, öffnet „Was ist neu“ mit allen Versionen. Vorlage Wordle v2026-12-19.7.
- **19.12.2026, 10:20:** Neue Regel 0 „Update nur auf Tippen“: Service Worker mit „Cache zuerst“ für die Seite, damit sich die Version nicht beim Neuladen oder durch iOS von selbst ändert und „Was ist neu“ nur nach dem Banner-Tipp kommt. Vorlage `wordle-sw.js` und der Banner-Klick in wordle.html (Wordle v2026-12-19.5).
- **19.12.2026, 07:51:** Banner im ausgeblendeten Zustand komplett unsichtbar (`visibility:hidden`, um Höhe plus Safe Area nach oben verschoben) und eingeblendet unterhalb der Statusleiste (`top: calc(env(safe-area-inset-top) + 8px)`). Vorher schimmerte er auf dem iPhone verschwommen hinter der Statusleiste durch. Siehe Punkt 2 und Wordle v2026-12-19.3.
