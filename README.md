# Formula One

A faithful(ish) recreation of CRL's _Formula One_ (1985, ZX Spectrum) by G.B. Munday and B.P. Wheelhouse, updated to the 2027 season.

## Run

```
npm install
npm run dev
```

## Controls

- Title: `1` or `2` players
- Team selection: type a name, `ENTER`, then `Up`/`Down` and `ENTER`
- Sponsors: `Up`/`Down`, `ENTER` to sign, `DELETE` to undo (two each)
- Driver selection: arrow keys, `ENTER` to sign
- Car set-up: `Up`/`Down` to pick a row, `ENTER`, then `B` to buy a new component or `I` to try to improve the current one, then type an amount in £'000 and `ENTER` (`ESC` cancels). £200,000 buys a new 100% component; anything over that is wasted; `ENTER` on an empty Driver row hires a free driver; `R` goes to the race

## Built so far

- 320×192 (40-column) Spectrum-style screen with border, palette and 8×8 bitmap font (from the public-domain font8x8), scaled to fill the window
- Title, team selection, sponsorship, driver draft (30-driver pool) and line-up screens
- Car set-up screen: Driver / Power / Car / Crew bars per car, Overall Efficiency, race-worthiness, Buy new (B) / Improve (I) spending in £'000, hiring free drivers
- Race briefing with the computer-worked-out starting grid (non-race-worthy cars don't start)
- Data for 11 teams, 30 drivers, 12 sponsors and the 24-round 2027 calendar in `src/data/`

## Next

Race sim, race screen with lap chart and ticker, pit stops, results and championship tables, editor.

## Project layout

- `src/screen.js` – palette, Spectrum screen, text drawing
- `src/font.js` – 8×8 glyphs, £ sign, tiny car-number digits
- `src/sprites.js` – side-on car sprite
- `src/rules.js` – season constants, points, laps per race
- `src/store.js` – default data plus edits saved to localStorage
- `src/scenes/` – one file per screen
