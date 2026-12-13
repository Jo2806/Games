# Games

Two small single-file web games for iPhone (plain HTML, CSS and JavaScript, no build step, no server).
They are meant to be installed as home screen web apps via Safari (Share, then "Add to Home Screen").

Live (GitHub Pages):

- Wordle: https://jo2806.github.io/Games/wordle.html
- Schiffe versenken (Battleship Solitaire): https://jo2806.github.io/Games/schiffe.html

The user interface is in German. Umlauts are typed as AE, OE, UE and the sharp s as SS.

## wordle.html

Guess a German noun.

- Word length 3 to 8 and 4 to 13 tries, chosen on the start screen (defaults: 4 letters, 8 tries).
- Letter tiles and the on-screen QWERTZ keyboard are colored: green = right place, ochre = in the word but elsewhere, gray = not in the word. A diagonally split key marks a letter that occurs more often than found so far.
- Guesses are checked against the German Wiktionary (noun category). Words from the built-in list of about 700 common nouns are accepted without a lookup. If the dictionary cannot be reached, the guess is accepted and a hint is shown.
- Highscores are stored locally in the browser (`localStorage`), one list of 20 places per word length. Ranking: fewer rounds first, then shorter time, then the older entry. Press and hold a word in the table to see the guess history.
- A running round is saved and restored after a reload.
- Tap the clock in the top right to switch between the running time and a clock symbol. The timer keeps running and the choice is remembered.

## schiffe.html

Battleship Solitaire: find the hidden fleet from the ship counts at the row and column ends.

- Configurable fleet (ships of length 1 to 6, 0 to 4 each) and field size (auto or 6 to 14). Default: 1x6, 2x5, 2x4, 2x3, 1x2, 0x1 on 10x10.
- Puzzles are generated with a solution counter so that they are uniquely solvable whenever possible. Three difficulty levels control the number of given pieces.
- Tap cycles a cell through water, single ship, middle piece, the four end pieces and empty. Drag paints the selected piece.
- Undo, hint and check are available.
- Highscores are stored locally in the browser (`localStorage`): a single list of 20 places, ranked by time. Columns: place, fleet (ship length, superscript = number of ships), field size, time, date. Tapping the field size shows the solved board in small.
- Tap the clock in the top bar to switch between the running time and a clock symbol. The timer keeps running and the choice is remembered.

## Versioning and diagnostics

- The version (`vYYYY-MM-DD.N`) is shown at the bottom right of each start screen and is defined by the `APP_VER` constant in the script.
- Tap the title (start screen) or, in Schiffe versenken, the empty area of the top bar five times quickly to toggle a hidden diagnostics overlay with viewport and safe-area values. It was added to debug layout differences of iOS home screen web apps.

## Deployment

GitHub Pages serves the repository root from the `main` branch. All data stays on the device; there is no backend.
