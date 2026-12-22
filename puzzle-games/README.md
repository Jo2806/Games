# Denkart Games (prototype)

One start page for Sudoku, Brücken, Wordle and Schiffe versenken, plus two shared settings: appearance and whether the clock is shown. All other settings stay in the games. The four games in the parent folder are not changed; this page only links to them.

Status: visual prototype. The settings are not passed on to the games yet, and the page after a selection is a placeholder.

- `index.html` holds everything (no build step). Colors are the ones from `../anleitungen/darstellung.md`.
- **Selecting a game** (`pick()`): the tile gives way under the finger, gives a short vibration, grows and settles, the others fade, and the example of the game plays once (`.play` rules, about 1.6 s) before the next page opens.
- **Vibration:** Android uses `navigator.vibrate`. Safari on the iPhone has no such call, so a transparent `<label>` over each tile forwards the real tap to a hidden `<input type="checkbox" switch>`, whose toggle gives the native tick. It must be a real tap: calls from script no longer work since iOS 26.5. Only one tick per tap is possible, and iPads have no vibration motor.
- **Wordmark** (`.logo`): plain text in Geist, scales as one. "Games" sits under "art"; the line with the ring is an island and a bridge from Brücken.
- `prefers-reduced-motion` switches the movement off.
- Continuing a running game stays in the games themselves. The version at the bottom right is `APP_VER` in the script; the copyright line carries the company name "Denkart Games" (trademark check still open).
