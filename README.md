<div align="center">

<img src="icons/share.png" alt="Horn OK Please: the back of a painted Indian truck" width="720">

# Horn OK Please

**Clear the jam. Match the colours. Don't fill the bays.**

A one-tap traffic puzzle set in six Indian cities, painted like the back of a truck.

[**Play on itch.io**](https://priyadharsan-85.itch.io/horn-ok-please) · [How it works](#how-the-levels-are-made) · [Run it yourself](#run-it-yourself)

![JavaScript](https://img.shields.io/badge/JavaScript-no_framework-ffc21a)
![Canvas](https://img.shields.io/badge/Canvas-2D-e8332a)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-12a150)
![PWA](https://img.shields.io/badge/PWA-works_offline-1f6fe0)

</div>

## Screenshots

| | |
|---|---|
| ![A busy lot in Madurai](docs/screenshot-1.jpg) | ![Kochi in the rain](docs/screenshot-2.jpg) |
| ![Bengaluru with a cow on the road](docs/screenshot-3.jpg) | ![Goa by the sea](docs/screenshot-4.jpg) |

## How to play

1. Look at the **first passenger** in the queue and note their colour.
2. Tap a vehicle of that colour. It drives the way its arrow points, if nothing is in the way.
3. Matching passengers get in. A full vehicle leaves and frees its bay.
4. There are only **five bays**. Fill them with the wrong colours and the level is lost.

Autos carry 2 people, cars carry 4 and buses carry 6.

| | Pick a vehicle | Send it | Undo | Hint |
|---|---|---|---|---|
| **Phone or tablet** | Tap | Tap | Undo button | Hint button |
| **Laptop** | Click, or arrow keys | Click, or Enter | U | H |

## Six cities, 60 levels, then endless

Each city adds one new idea. Every tenth level is a **rush hour**, and the next city starts easier.

| City | Levels | What's new |
|---|---|---|
| Chennai | 1 to 10 | The basics |
| Madurai | 11 to 20 | Covered cars that hide their colour until they're free to go |
| Kochi | 21 to 30 | Rain. Umbrellas hide most of the queue |
| Bengaluru | 31 to 40 | Cows that block the road until enough cars have left |
| Goa | 41 to 50 | Two-way cars that turn around each time a car leaves |
| Mumbai | 51 to 60 | Everything mixed together |

## Features

- **Saves after every move.** Close the game in the middle of a level and it opens exactly there.
- **Optional accounts.** Log in to carry the same save to any phone or laptop, or play as a guest.
- **Plays offline** and installs like an app.
- **Sound made in code.** The street-drum beat speeds up as the lot empties.
- **Colour help.** Shapes can be added to cars and passengers for colour-blind players.
- **Small and private.** No ads, no trackers and no audio files.

## Tech stack

| Part | Built with |
|---|---|
| Game | JavaScript, HTML5 and CSS, with no framework or build step |
| Graphics | Canvas 2D, plus SVG for the title screen |
| Sound | Web Audio API |
| Accounts and saves | Supabase Auth and PostgreSQL, called with `fetch` |
| Offline play | Service worker and web manifest |

```mermaid
flowchart LR
  P([Player]) --> G["game.js<br>drawing, sound, input"]
  G -->|every tap| R["rules.js<br>puzzle logic"]
  R -->|new state| G
  G -->|after every move| B[("This device<br>localStorage")]
  G --> C["cloud.js<br>accounts and sync"]
  C -->|if logged in| S[("Supabase<br>PostgreSQL")]
```

`rules.js` knows nothing about the screen. That is why the same code can run in the browser and in Node, where it builds and grades levels.

## How the levels are made

### 1. Every level can be solved

Placing cars at random often gives a jam nobody can clear. So the level maker works **backwards**: each new car is placed only where it has a clear way out past the cars already there. Taking them out in the opposite order always works.

It then picks an order that clears the lot, writes the passenger queue to suit it, and plays that order through the real rules. If the level jams, it's thrown away.

### 2. Difficulty is measured, not guessed

A simple bot plays each candidate level many times, usually matching the front of the queue and sometimes choosing badly. The share of games it wins is the level's score. `tools/tune.js` then keeps the candidate closest to the target for that level.

| Bot win rate | 1st level | 5th level | 10th level (rush hour) |
|---|---|---|---|
| Chennai | 100% | 89% | 33% |
| Madurai | 78% | 59% | 11% |
| Kochi | 75% | 45% | 8% |
| Bengaluru | 75% | 30% | 11% |
| Goa | 59% | 31% | 5% |
| Mumbai | 51% | 39% | 3% |

### 3. Hints look ahead

The hint button plays quick random games forward from the current position until one of them wins, then shows the first move of that game.

**Ideas used:** dependency ordering, queues, greedy matching, Monte Carlo simulation and seeded random numbers.

## Run it yourself

You need [Node.js](https://nodejs.org) for the small web server.

```bash
git clone https://github.com/Priyadharsan-85/horn-ok-please.git
cd horn-ok-please
npx serve .
```

Open the address it prints. There is nothing to install or build.

To make a new set of levels, change `plan()` in `rules.js`, then run:

```bash
node tools/tune.js
```

## Accounts and database

`config.js` points at this game's own database. If you fork the project, please use your own, or empty both values to play without login.

<details>
<summary><b>Set up your own Supabase project</b></summary>

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste [`supabase/setup.sql`](supabase/setup.sql) and run it.
3. In the **Authentication** settings, set **Site URL** to your game's address. Turn off **Confirm email**, or connect an email service so that players receive the link.
4. Copy the project URL and the **publishable** key into `config.js`. Never put the secret key there.

</details>

**What is stored:** email, player name, the save, and one row for each finished attempt. Supabase Auth handles passwords, so the game's own tables never contain them.

**Who can see it:** Row Level Security lets each player reach only their own rows, and guests can reach nothing. The publishable key in `config.js` is meant to be public.

**Deleting it:** players can remove their account and all their data from inside the game.

[`supabase/reports.sql`](supabase/reports.sql) has ready-made questions, such as which levels are too hard and where players stop.

## Project structure

```text
horn-ok-please
├── index.html      page, styles and buttons
├── rules.js        puzzle logic, level maker, hints
├── game.js         drawing, animation, sound, screens, input
├── cloud.js        accounts and cloud saves
├── config.js       Supabase address and public key
├── sw.js           offline play
├── supabase/       database setup and reports
├── tools/tune.js   picks the 60 levels
├── docs/           screenshots
├── fonts/  icons/
└── manifest.webmanifest
```

## Known limits

- On very small phones, cars in the biggest levels are small to tap.
- Password reset emails need an email service connected in Supabase.
- Saves are trusted from the player's device, so a fair leaderboard would need checks on the server.

## Credits

Made by [G Priyadharsan](https://github.com/Priyadharsan-85).

The font is [Baloo 2](https://github.com/EkType/Baloo2) by Ek Type, under the SIL Open Font License (see [`fonts/`](fonts)).
