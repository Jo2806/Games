# Games

Small single-file web apps for iPhone (plain HTML, CSS and JavaScript, no build step, no server).
They are meant to be installed as home screen web apps via Safari (Share, then "Add to Home Screen").

Live (GitHub Pages):

- Wordle: https://jo2806.github.io/Games/wordle.html
- Schiffe versenken (Battleship Solitaire): https://jo2806.github.io/Games/schiffe.html
- Brücken (Hashi bridge puzzle game): https://jo2806.github.io/Games/bruecken.html
- Sudoku: https://jo2806.github.io/Games/sudoku.html
- Brücken Generator (printable bridge puzzles, formerly Hashi Generator): https://jo2806.github.io/Games/hashi.html

The user interface is in German. Umlauts are typed as AE, OE, UE and the sharp s as SS.

## wordle.html

Guess a German noun.

- Word length 3 to 10 and 4 to 15 tries, chosen on the start screen (defaults: 4 letters, 8 tries).
- **Game types (Spielart):** chosen on the start screen in a field that opens a list with a small preview per type, as in Sudoku and Brücken. The animated start screen example always shows the selected type. Word length, tries, keyboard and hint work as before in every type.
  - Klassisch: as before.
  - Wort des Tages: one fixed word per day and word length, the same on every device (hash of the local date). Each can be played once a day; the result can be shared as colored squares (share sheet or clipboard). A streak per word length counts the days solved in a row.
  - Strenger Modus: every hint must be used in the next guess (green letters stay in place, ochre letters must occur again); other guesses are refused with a short message.
  - Zwei Wörter / Vier Wörter: two or four words at once with one or three extra tries. Every guess counts for all boards, a solved board stops. Each key is split into halves or quarters with the color for each board, including the diagonal split and stripe marks of a single board; a solved board's part turns dark. The hint reveals a letter of the first unsolved board.
  - Hinterlistig: the word is not fixed; after each guess the app picks the color pattern that leaves the most words of the built-in list (shown as "noch N möglich"). You win when only your guess is left. The keyboard marks a letter as occurring more often only when it does so in every word still possible. In the highscore list, the long-press history shows next to each row how many words were still possible after that guess (entries from v2026-12-18.7 on).
  - Flunker: exactly one tile per row is colored wrong; the lies are shown dashed at the end. The keyboard stays uncolored.
  - Nur Zählen: tiles stay neutral, two counters next to each row show how many letters are in the right place and how many occur elsewhere. The colors are revealed at the end.
  - Rückwärts: the solution is shown on top in green, every row gives a color pattern (made from real words of the list), drawn as a colored outline with a soft fill; the active cell has a separate light ring. Enter a noun that would give exactly that pattern. The number of tries sets the number of rows; a hint fills the current row (+1 minute).
  - Zeitrennen: 3 minutes counting down; a solved word gives 30 seconds back and the next word follows right away, a hint costs 30 seconds. Score is the number of words solved.
  - In Flunker, Nur Zählen and Rückwärts a letter key can be pressed and held to cross the letter out.
- Letter tiles and the on-screen QWERTZ keyboard are colored: green = right place, ochre = in the word but elsewhere, gray = not in the word. A diagonally split key marks a letter that occurs more often than found so far. An ochre key with a diagonal stripe marks a letter that occurs more than once but has not been found in the right place yet.
- Guesses are checked against the German Wiktionary (noun category). Words from the built-in list of about 2,550 common nouns (singular only) are accepted without a lookup. If the dictionary cannot be reached, the guess is accepted and a hint is shown.
- Highscores are stored locally in the browser (`localStorage`), one list of 20 places per game type and word length (game type chips above the length buttons, as in Brücken). Ranking: fewer rounds first, then shorter time, then the older entry; Rückwärts by time (with a hints column), Zeitrennen by words solved, then fewer tries. Klassisch keeps the existing lists. Letters revealed by a hint are shown in red in the word column. Press and hold a word in the table to see the guess history.
- Hint key (light bulb, left of Y): reveals the correct letter in a random empty field of the current row (red), fills the other empty fields with "?" (letters already typed are scored as usual) and uses up the attempt. The letter is also marked red on the keyboard (split red/ochre if it occurs more often in the word). Each hint adds a 1 minute time penalty, shown as "+01:00" next to the clock.
- A running round is saved and restored after a reload. Going back to the start screen pauses the round (the clock stops); "Spiel fortsetzen" on the start screen resumes it, "Neues Spiel" discards it.
- Tap the clock in the top right to switch between the running time and a clock symbol. The timer keeps running and the choice is remembered.

## schiffe.html

Battleship Solitaire: find the hidden fleet from the ship counts at the row and column ends.

- **Start screen**: title, an animated example (a 7x4 puzzle of the chosen game type that solves itself), game type, game size, a summary row for fleet and field, givens, start and highscores. The example (also for Ringwelt with its edge strip, and a small duel with shots for Duell) grows into the free height (cells 12 to 23 px, kept small so the screen stays airy); the rest of the free height is spread evenly as extra space between the sections; on short screens the spacing steps down in up to three steps first, so the example keeps cells of at least about 15 px and nothing scrolls.
- **Fleet and field** are set in their own dialog, opened from the summary row ("8 Schiffe · 21 Felder", with a tag "angepasst" when the fleet or field differs from the game size preset). The dialog holds the ship counters, the field size (automatic or fixed) and "Fertig".
- **Continue a game:** the running game (board, undo history, variants, elapsed time) is saved in `localStorage` (`sv-game`) after every change. The start screen then shows "Spiel fortsetzen" with game type, size, field and time above "Neues Spiel". The clock pauses while the start screen is shown or the app is closed; a solved game removes the save.

- **Game types (Spielart):** chosen on the start screen in a field that opens a list with a small solved preview per type, as in Brücken and Sudoku. The start screen example shows the selected type.
  - Klassisch: straight ships, as before.
  - Riffe: about 7.5 % of the cells are rocks, fixed from the start. A rock is never part of a ship; ships may touch rocks. Rocks cannot be edited.
  - Tetris-Schiffe: ships are polyominoes; from length 3 on they are always bent (random shapes, different shapes per length where possible, rotated or mirrored freely). The palette is the same as in the other types: a cell without a ship neighbor is a single, one with exactly one neighbor an end piece, and every cell with two or more neighbors (also at a bend) the square middle piece. The legend under the board shows the exact shapes in pieces, in one or two columns (whichever shows them larger), and turns a shape gold as soon as it stands on the board on its own with the right pieces. Puzzles come from their own solver (`solveT`, cells decided in reading order: water or the first cell of a new ship; given pieces are checked against each placed ship) and are uniquely solvable; if the search budget runs out, extra givens are added.
  - Verdeckte Zahlen: about a third of the row and column counts are hidden ("?"), so more givens are needed.
  - Sonar: about 7 % of the cells are sonar cells, fixed water cells with the number of ship cells among their eight neighbors.
  - Ringwelt: the board is a torus; left/right and top/bottom edges meet. Ships may run across an edge, and ships never touch, also across the edge. A strip around the board shows the opposite edge; tapping there sets the real cell.
  - Duell 3 Schüsse: like Duell (same fleet editor), but every turn has three shots and the answer only gives the sum ("1 Treffer, 2× Wasser · 3er versenkt"); which cells were the targets of the shots and how many hits they made is all you know. Tools with icons below the enemy board: Zielen (three numbered aims), Wasser and Schiff (your notes on shot or free cells, shown faded and dashed), Löschen, Karte (heat map) and Feuer!. All-water and all-hit volleys become facts at once; once a volley's hits (or its water cells) are all marked, the rest of the volley is filled in; contradictions get a red frame. The assistance (switch in the menu, `cfg.asst`) samples fleets that agree with every answer (`solveV`: per volley as many ship cells as hits, a ship sunk exactly in the volley that hits its last cell, no touching) and shows a green tick on cells that are proven: a candidate only gets its tick if a search for a counterexample finishes without finding one. Tapping a tick with Zielen takes it over (a proven ship cell that was not shot becomes an aim). The log at the bottom lists every volley (newest first, the computer's with a coral edge, cells as coordinates A1...); tapping one highlights its three cells in blue and shows the answer on top. The board where something happens is large, the other half as large, both with coordinates and the fleet beside them. The computer also shoots three times and only knows its sums (Leicht random, Mittel and Schwer sample fleets that fit). Highscores `sv-hs-duel3-<size>` count the fewest turns, record per level `sv-duel3-<level>`.
  - Verdeckte Zahlen, Sonar, Ringwelt and Tetris-Schiffe use one generic solver (`solveT`: hidden counts, sonar constraints, wrap-around, given pieces) and generator (`makeGen`). Uniqueness was cross-checked on 7x7 boards with an independent brute-force solver.
  - Tagesrätsel: one puzzle per day (seeded random numbers, size Mittel, givens Mittel). The game type changes daily (Klassisch, Riffe, Tetris, Verdeckt, Sonar, Ringwelt in turn). Only the first solution of a day counts; a streak counts days in a row (`sv-daily`). Own highscore list `sv-hs-daily`. The start screen shows a card with today's type, status and streak instead of size, fleet and givens.
  - Duell: a game against the computer with its own screen. You set up your own fleet in an editor on an empty board: swipe over cells in a straight line to draw a ship, tap a ship to remove it (or use the eraser tool). A ship is only accepted if its length is still missing and it touches no other ship (the preview turns red otherwise, with a short reason). Below the board the fleet fills in gold and a line says what is still missing. "Zufällig" places the whole fleet, "Leeren" clears the board; "Los geht’s" works once the fleet is complete. The computer’s fleet is placed at random. During the game both boards have the same size, the enemy board above your fleet. Each board has its fleet as a column on the right (one row per ship, largest first: enemy ships grey until sunk, then red; your own ships beige with hit cells in red, sunk ships dark red); the fleet column takes about a fifth of the width, its segments shrink for large fleets. The editor shows its board over the full width with the fleet as a row of chips below it (placed ships in gold), the tools and the start button at the bottom. The side whose turn it is has the focus (bright, framed in gold for you and coral for the computer), the other board steps back (smaller, faded); the focus glides over with short pauses so every shot can be followed. The focus frame is a separate layer over the board that only fades in and out (no animated shadow), so all four sides appear at the same moment. You shoot by tapping the enemy board; a hit lets the same side shoot again; a sunk ship is shown and its surrounding cells become water. Computer Leicht (mostly random), Mittel (checkerboard hunting, then follows hits, never shoots diagonal to a hit) and Schwer (counts all possible positions of the remaining ships). The "Vorgaben" row becomes "Gegner". Highscores per size (`sv-hs-duel-<size>`) are ranked by fewest shots, then time; win/loss record per level (`sv-duel-<level>`). A running duel can be continued like a puzzle.
  - The instructions (Anleitung) show only the game type being played: on top a highlighted card with its example and its rules as icon rows (Tagesrätsel also explains today's type), then the basic rules, the pieces and the tools, each with an icon. In a duel they explain shooting, hits, sunk ships, the computer levels and the highscores instead.
  - Highscores are kept per game type and size. The classic lists keep their old storage keys (`sv-hs-klein` ...), the other types use `sv-hs-<type>-<size>` (riff, tetris, hidden, sonar, ring, duel) and `sv-hs-daily`. The highscore dialog has a row of game types (chips that scroll sideways, as in Brücken and Sudoku) above the sizes.
- **Game size** (top of the start screen): Small, Medium (default), Large and Mega. Each is a fleet preset and always uses the automatic field size.
  - Small: 1x4, 1x3, 2x2, 2x1 (7x7)
  - Medium: 1x5, 1x4, 2x3, 2x2, 2x1 (8x8)
  - Large: 1x6, 2x5, 2x4, 2x3, 1x2 (10x10)
  - Mega: 2x6, 3x5, 3x4, 3x3, 3x2 (13x13)
- The fleet can be adjusted afterwards in the fleet dialog (ships of length 1 to 6, 0 to 4 each). The field size is automatic by default (a switch) or fixed from 5x5 to 14x14 in a select.
- **Givens** ("Vorgaben"): Minimal (only as many given pieces as needed for a unique puzzle), Medium (about 15 % of the ship cells) or Many (about 30 %). At least one cell of every ship stays open and single ships are never given.
- Puzzles are generated with a solution counter so that they are uniquely solvable; if the solver budget runs out, a few extra givens are added.
- **Pieces:** water, "any ship" (shape still undecided), single ship (circle, only available if the fleet contains 1-ships), middle piece, four end pieces and erase. Tapping a filled cell cycles from the selected piece to the right through all pieces; the first tap always sets the selected piece. Drag paints the selected piece.
- A puzzle counts as solved only when all counts match, the fleet is exact and no "any ship" cell is left. Check does not flag an "any ship" cell that lies on a real ship.
- The legend under the board shows the fleet and fills in gold for every ship that is completely and correctly entered. It scales dynamically so that nothing overlaps.
- Undo, hint and check are available. A hint costs 30 seconds on the clock, shown with an animated "+30" badge.
- **Variants:** the "Variante" button saves the current board so an assumption can be tried out. Everything entered afterwards is drawn in the variant color (hatched cells, gradient pieces) and the board gets a glowing frame; a branch strip under the board shows the levels (Basis → 1 → 2 → 3). Up to three nested levels, each with its own color (amethyst, aqua, rose). Tapping the button ("Ebene n") or the strip opens a menu: discard (back to the saved board, the pieces dissolve), adopt (the pieces flash and become normal or join the outer level) or open a further variant. Undo stops at the start of the current variant. Solving the puzzle inside a variant counts as solved.
- After solving, fireworks play over the finished board and the result dialog follows after a short pause.
- **Highscores** are stored locally in the browser (`localStorage`): one independent list of 20 places per game size, ranked by time. Columns: place, fleet (ship length, superscript = number of ships), field size, time, date. Tapping the field size shows the solved board in small. A list can be reset (with confirmation) from the start screen only. The single list of earlier versions is migrated once into the Large list.
- Tap the clock in the top bar to switch between the running time and a clock symbol. The timer keeps running and the choice is remembered.

## bruecken.html

Brücken: a Hashi (bridges) puzzle game. Connect all islands with horizontal or vertical bridges (at most two between two islands, no crossings) so that every island carries as many bridges as its number and all islands form one network.

- **Game size:** Klein 7x7, Mittel 9x9 (default), Groß 10x13 and Mega 12x17 (cells; the larger ones in portrait format to fill the phone screen).
- **Game types (Spielart):** chosen on the start screen in a field that opens a list with a small solved preview per type, as in Sudoku: Klassisch, Felsen (rocks block bridges), Drei Brücken (up to three bridges), Fragezeichen (some islands show "?" and need at least one bridge), Ohne Kreis (no closed loop), Kreuzungen (bridges may cross), Zwei Netze (gold and violet islands form separate networks), Diagonalen (bridges also at 45°, diagonal grid lines, swiping in eight directions) and Ringwelt (bridges may leave at one edge and come back at the opposite one). The start screen example shows the selected type. Every puzzle has exactly one solution in every game type: classic puzzles come from `hashi-core.js`, the other types from `bruecken-src/js/varianten.js`, which has its own logic solver for the extra rules (rocks, up to three bridges, hidden numbers, one network per color, no loops, crossings, diagonals, wrap-around) and repairs a planned solution until the puzzle can be solved without guessing at the chosen level. Highscores are kept per game type and size.
- **Difficulty:** Leicht, Mittel, Schwer, marked with the diamonds of the printed booklet. Puzzles come from the same generator as the Brücken Generator (`hashi-src/js/hashi-core.js`): every puzzle has exactly one solution that can be found without guessing; the level is graded by the techniques needed.
- **Controls:** swipe from an island towards a neighbor to add a bridge (none, single, double, none again); tapping the water between two islands does the same. Crossing bridges are refused (the blocking bridge flashes red). Complete islands turn gold, islands with too many bridges red.
- **Show group:** pressing and holding an island colors all islands and bridges already connected to it in blue and shows the group size; the highlight disappears when the finger is lifted.
- The line under the title shows level, game type (if not classic), size and the count of finished numbers (islands that carry exactly as many bridges as their number) out of all islands.
- Undo, hint and check. A hint corrects a wrong bridge or adds a missing one and costs 30 seconds ("+30" badge). Check marks wrong bridges red.
- After solving, fireworks play and the result dialog follows. **Highscores** are stored locally: one list of 20 places per game type and size, ranked by time, with level, hints and date.
- A running game is saved and can be continued from the start screen. Tap the clock to hide or show the time.
- Installable: web app manifest `bruecken.webmanifest` with static icons (`bruecken-icon-192.png`, `bruecken-icon-512.png`); iOS uses the icon drawn at runtime (a solved mini Hashi, the former Hashi Generator logo).
- Source: `bruecken-src/src/bruecken.html`. Build with `bruecken-src/build.sh <version>`, which embeds `hashi-src/js/hashi-core.js` and `bruecken-src/js/varianten.js` and writes `bruecken.html`.

## sudoku.html

Sudoku in four sizes (6×6, 9×9, 12×12, 16×16) and three levels graded by solving techniques, with notes, Auto Notizen, variants as in Schiffe versenken, hints (+30 s), check, highscores per size, saved game and an own icon. The source, the generator and a full feature description live in the separate repository [Jo2806/Sudoku](https://github.com/Jo2806/Sudoku); `sudoku.html` here is its built `index.html` (with the link preview pointing to this repository), so it is served by the same GitHub Pages site as the other games. Manifest `sudoku.webmanifest`, icons `sudoku-icon-192.png` and `sudoku-icon-512.png`, link preview image `sudoku-og.png`.

## iPad

`wordle.html` scales its whole phone layout up on wide and tall screens (iPad portrait: at least 700×900): the body is drawn with `transform: scale(--z)`, where `--z` = min(width/520, height/820). The iPhone and landscape screens keep scale 1 and are unchanged.

## Versioning and diagnostics

- The version (`vYYYY-MM-DD.N`) is shown at the bottom right of each start screen and is defined by the `APP_VER` constant in the script.
- Tap the title (start screen) or, in Schiffe versenken, the empty area of the top bar five times quickly to toggle a hidden diagnostics overlay with viewport and safe-area values. It was added to debug layout differences of iOS home screen web apps.

## Installing on Android

`wordle.html` and `schiffe.html` each link a web app manifest (`wordle.webmanifest`, `schiffe.webmanifest`) with static PNG icons (192 and 512 px, same design as the runtime icon). This lets Chrome on Android offer "Install" and open the game as a standalone app. iOS keeps using the `apple-touch-icon` drawn at runtime.

## Deployment

GitHub Pages serves the repository root from the `main` branch. All data stays on the device; there is no backend.

## hashi.html (Brücken Generator)

The Brücken Generator (formerly Hashi Generator; the file name stays `hashi.html` so existing links and home screen icons keep working). Its icon is the Brücken logo with a small gold gear at the bottom right. Generator for Hashi (bridge) puzzles as a printable PDF: A4 landscape, two A5 pages side by side.

- Grid sizes as in the print templates (in cells: small 6x6, medium 11x11, mixed 8x8 + 13x13, large 15x21). All puzzles use the same grid spacing, chosen as large as possible so that every layout still fits with some air.
- Page layouts as in the print templates: 6 small puzzles, 2 medium puzzles staggered, 2 mixed puzzles (a small one at the top and a large one below, staggered diagonally) or 1 large puzzle. Each puzzle has a frame, a dotted helper grid through the island centers and its number with a difficulty diamond below (empty = easy, half filled = medium, filled = hard). The page number sits large at the outer bottom corner.
- The number of pages is chosen per layout and difficulty. Optional solution pages are appended in the same layout, each with a note at the bottom center naming its puzzle page ("Lösungen zu Seite X"), and an optional dashed cut line between the two A5 halves.
- Every puzzle has exactly one solution: the generator only accepts a puzzle once a solver that draws only forced conclusions has fully solved it. Ambiguous spots are repaired by changing the planned bridges there. Difficulty is graded by the techniques needed: easy puzzles are solvable by counting and crossing rules alone, medium ones additionally need subnet reasoning (no isolated groups, e.g. never join two 1s) and are not solvable by counting alone, hard ones additionally need one-step lookahead. Medium and hard puzzles must leave a noticeable part open for the simpler technique level.
- The PDF is written directly in the browser (standard PDF fonts, no library, works offline once loaded). On the iPhone it is shared via the share sheet (print, save to Files).
- Optional cover and back page (option "Cover und Rückseite") in an own puzzle-magazine design: light gray background with faded islands, a slightly tilted white puzzle sheet with half drawn bridges, a wide stripe on the right in the volume color (presets or any custom color) with the volume number ("Bandnummer") set vertically, and a round "Mit Lösungen" seal. The back page has a short description, the rules with a solved example and bands in the volume color.
- Print modes: single sheets (printed on the front only: every page is a right-hand page with the page number bottom right and the binding/perforation on the left; pages are placed for a cut stack: cut the printed pile in the middle and put the right A5 pile under the left one; the back cover is turned over and its binding edge is on the right; if the page count would be odd, a "Lösungstipps" page with solving tips is added before the back cover so there is never a blank page), booklet for duplex printing (short edge, fold and staple; pages padded to a multiple of 4, page numbers are the booklet page numbers, the cover counts as page 1) and booklet without duplex (all front sides first, then all back sides).
- Optional perforation strip with adjustable width (3 to 30 mm, default 10 mm) at the binding edge of each page (left in single sheet mode, at the sheet middle in booklets) with a dotted cut line; the puzzles are centered on the rest of the page.
- With a cover, the inside of the cover is an info page (volume, creation date, puzzle count, difficulty mix, page of the first puzzle and of the solutions) and the inside of the back cover stays blank.
- First page number and first puzzle number are picked in spin fields (a wheel on the iPhone) and always start at 01 (the first page number only in single sheet mode).
- Source: `hashi-src/` (generator `js/hashi-core.js`, PDF layout `src/pdf-layout.js`, page `src/template.html`). Build with `hashi-src/build.sh <version>`, which writes `hashi.html`.
