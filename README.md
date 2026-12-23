# Horn OK Please

A one-tap traffic jam puzzle, painted like the back of an Indian truck. Send cars out of a packed lot, pick up passengers of the same colour, and don't let the five parking bays fill up.

- 60 levels across Chennai, Madurai, Kochi, Bengaluru, Goa and Mumbai, then endless mode
- Works on phones, tablets and laptops, with touch, mouse or keyboard
- Installs as an app and plays offline
- Plain HTML, CSS and JavaScript. No framework, no build step, no ads

## Run it

    npx serve .

Then open the address it prints. Progress is saved after every move, so a half-finished level opens where you left it. Players who log in get the same save on every device.

## Files

| File | What it does |
|---|---|
| `index.html` | Page, styles and buttons |
| `rules.js` | The puzzle: level maker, moves, win and lose checks, hint search. No drawing |
| `game.js` | Drawing, animation, sound, screens and input |
| `cloud.js` | Accounts and cloud saves |
| `config.js` | Your Supabase address and public key |
| `supabase/` | Database setup and ready-made reports |
| `sw.js` | Offline play |
| `tools/tune.js` | Picks the 60 levels |

## How the levels work

1. **Always solvable.** The level maker places cars in reverse. Each new car must have a clear way out past the cars already placed, so taking them out newest first always works. It then writes the passenger queue to suit one valid order and plays that order through the real rules. If it jams, the level is thrown away.
2. **Measured difficulty.** A simple bot plays each candidate level many times. Its win rate is the difficulty score. `tools/tune.js` picks the level closest to a target curve that climbs through a city, peaks at the 10th level, then eases off.
3. **Hints.** The hint button plays random games forward from the current position until one wins, then shows its first move.

To pick new levels, change `plan()` in `rules.js` and run `node tools/tune.js`.

## Accounts and cloud saves

The game works without this. To turn on login:

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste `supabase/setup.sql` and run it.
3. Open **Authentication > URL Configuration** and set **Site URL** to your game's address.
4. Copy the project URL and the **publishable** key into `config.js`.

The publishable key is meant to be public. Row Level Security lets each player reach only their own rows. Never commit the secret key.

What is stored: email, player name, the save (levels, stars, settings, totals, unfinished level) and one row per finished attempt. Supabase stores passwords hashed. Players can delete their account and all of it from inside the game.

## Credits

Font: Baloo 2 by Ek Type, under the SIL Open Font License (see `fonts/`).
