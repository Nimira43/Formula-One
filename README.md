# Formula One

A faithful(ish) recreation of CRL's _Formula One_ (1985, ZX Spectrum) by G.B. Munday and B.P. Wheelhouse, updated to the 2027 season.

## Run

```
npm install
npm run dev
```

## Controls

- Title: `1` or `2` starts a new game for one or two players, `C` continues your saved season, `E` opens the editor
- Editor: arrow keys and `ENTER`; `ESC` goes back. Text fields: `ENTER`, type, `ENTER`. Colours: `Left`/`Right`. Numbers: `Left`/`Right` (hold `SHIFT` for 10) or `ENTER` and type. Changes are saved straight away and apply to new games
- Team selection: type a name, `ENTER`, then `Up`/`Down` and `ENTER`
- Sponsors: `Up`/`Down`, `ENTER` to sign, `DELETE` to undo (two each)
- Driver selection: arrow keys, `ENTER` to sign
- Weather report: `Up`/`Down` and `ENTER`, or `S` `M` `H` `I` `W`, to choose Soft, Medium, Hard, Intermediate or Wet tyres
- Car set-up: `Up`/`Down` to pick a row, `ENTER`, then `B` to buy a new component or `I` to try to improve the current one, then type an amount in £'000 and `ENTER` (`ESC` cancels). £200,000 buys a new 100% component; anything over that is wasted. `ENTER` on an empty Driver row hires a free driver. `R` goes to the race
- Race: player 1 calls cars in with `1` / `2`, player 2 with `9` / `0` (press again to cancel). `F` fast forward, `S` sound on/off
- Pit stop: arrow keys move the tyre gun, hammer `SPACE` on each wheel - and on the rear wing when there's a repair. `S` `M` `H` `I` `W` choose the tyres to fit (the right ones for the weather are picked for you)
- Results: `T` saves the screen as a PNG (the ZX Printer, reborn)

## How it plays

- Your cars start the season barely race-worthy (20% across the board); the computer teams start well prepared
- Each race: the grid lines up, the top lights glow red, the bottom pair turn green and the cars pull away. Quiet laps just tick over; when something happens the whole field streams past while the ticker scrolls in the news ("Spun and lost time - no damage", "Engine sick - Coming into pits", "Puncture - Pit stop required"...). On the last lap the marshal waves the chequered flag
- Pace comes mostly from what you've spent: Power and Car. The driver rating is his form and counts for less; Crew sets how fast your pit stops are
- Weather: a forecast before each race, and conditions can change mid-race - the ticker warns you two laps ahead. Soft tyres are fast but wear quickly, Medium is the dry compromise, Hard lasts longest; Intermediates for light rain, Wets for heavy rain. On the wrong tyres your drivers lose time, spin more, and come in to change
- Worn parts fail more often - expect around five retirements a race. Engine, gearbox, chassis and brake problems are either terminal or need a pit stop repair
- Drivers come into the pits themselves for damage or worn-out tyres, or when you call them
- Points 25-18-15-12-10-8-6-4-2-1; prize money by position, sponsors pay per race and per point
- Good results raise a driver's rating; spinning off lowers it; crashes can injure drivers for a few races
- Your cars wear after every race - keep spending to keep them race-worthy
- After round 24 the champions are crowned and the next season begins

## Project layout

- `src/screen.js` – palette, Spectrum screen, text drawing
- `src/font.js` – 8×8 glyphs, £ sign, tiny car-number digits
- `src/sprites.js` – side-on car sprite
- `src/rules.js` – season constants, points, laps per race
- `src/store.js` – default data plus edits saved to localStorage
- `src/sim.js` – the race simulation, lap by lap
- `src/championship.js` – points, money, ratings, injuries, wear
- `src/scenery.js` – race backdrop, blimp and start lights
- `src/audio.js` – square-wave beeper sounds
- `src/scenes/` – one file per screen

## Saving

The season saves itself automatically - after the driver draft, every time you reach the car set-up screen, and after every purchase or signing. Choose `C - Continue` on the title screen to pick up at the set-up for the current round. There's one save slot, kept in your browser; starting a new game replaces it.

## Modern touches

- 40 columns instead of 32, and a lighter font
- Papaya orange for McLaren and a grey track, both outside the Spectrum palette
- Pit stops you play yourself, with a tyre gun
- The 2027 grid, 2026 F2 drivers in the pool, and a fully editable team and driver list
