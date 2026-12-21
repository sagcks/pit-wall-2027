# Pit Wall 2027

A Formula 1 team boss game that runs in the browser. You pick a team on the 2027 grid and run every weekend yourself: practice programmes, qualifying, tyre sets, pit calls, energy deployment, wheel-to-wheel battles. Between races you spend the cost cap on upgrades, manage power unit allocations, follow F2 and F3, and fight over drivers in the market. It keeps going season after season.

There's also a **Legends** mode with classic championship cars (MP4/4, F2004, FW14B, Lotus 79...) and a draft of all-time greats on classic circuits.

No frameworks, no build step, no backend. Just HTML, CSS and plain JavaScript.

**Play it:** https://pit-wall-2027.onrender.com

![Live race](assets/screenshots/race.png)

## What's in it

**Race weekends**
- Three practice sessions (one on sprint weekends) with a run plan per car: quali setup, long runs, tyre programme, aero test, or a short programme to save mileage. Split the work between your drivers to learn more
- Timesheets plus long-run pace estimates for the whole field
- Rookie FP1 outings for your academy drivers (4 a season, or you get fined)
- Real tyre allocations: 13 sets on a normal weekend (2H/3M/8S), 12 on sprint weekends (2H/4M/6S), plus an extra Q3 soft. Every set you burn in practice and qualifying is one fewer new set for Sunday
- Q1/Q2/Q3 with push level and one or two runs per driver. Sprint quali on mediums then softs
- Grid penalties applied after qualifying

**The race**
- Live race on the real circuit layout with a timing tower (gap or interval)
- Tyre data for each car: life left, laps to the cliff (accuracy depends on your practice tyre data), surface temperature against the compound's window, deg per lap, graining, blistering, flat spots, and a lap-time trace for the stint
- 2026-style energy: battery charge, harvest / balanced / boost, and overtake mode when you're within a second of the car ahead
- Battle calls. When you're close to a car, the game stops and asks: late lunge, clean pass or stay behind. When you're defending: defend hard, defend normally or let him go. Each option shows the pass chance, contact risk and penalty risk
- Pit projection: where you'd rejoin if you boxed this lap
- Rain with a radar warning, safety cars, VSCs, red flags with a free tyre change, punctures, front wing damage, lock-ups, spins, track limits warnings, unsafe release and pit lane speeding, double stacking, penalties served at the stop
- AI strategy quality varies by team. Some react late to rain or miss the cheap safety car stop

**Between races**
- Cost cap of $215M: $170M committed, the rest is yours for development and crash repairs. Go over and you get a fine and less wind tunnel time, or lose points
- Wind tunnel hours scale with last season's finish (ATR)
- Upgrade projects for this year's car or next year's, plus a slider for how much ongoing development goes to next year
- New parts need validating in practice (aero test)
- Power unit and gearbox allocations: 4 ICE, 4 turbo, 4 exhaust, 3 MGU-K, 3 energy store, 3 control electronics, 4 gearboxes. Worn parts lose power and fail more often. Over the limit means 10 places the first time, 5 after that. You can take tactical penalties
- Facilities, sponsor targets, media questions, board confidence

**F2 and F3**
- The real 2026 F2 and F3 drivers, with 2027 grids projected from the final standings
- Both series race alongside F1 (feature race, reversed-grid sprint, pole points). View only
- Drivers develop toward their potential, the best move up, and new rookies enter F3 every year
- Sign up to 4 juniors to your academy, run them in FP1, and sign them for F1

**People**
- Real technical directors, aero chiefs, heads of engineering, strategists and sporting directors at every team (James Allison, Adrian Newey, Hannah Schmitz, Pierre Waché...), plus new staff coming through every year
- Staff drive development speed, setups, strategy calls and pit stops. Poach them from rivals, but they serve gardening leave first
- Real team principals. AI teams sack theirs when results go wrong, and if your reputation is good enough you get the call

**The long game**
- Slow, realistic progress: upgrades bring tenths, not seconds, and some of them don't work. A backmarker doesn't become a title contender in two years
- Facilities take seasons to build: a new wind tunnel is 36 races of construction
- Owners fund different development budgets: not everyone can spend up to the cap
- Rule tweaks every winter, FIA technical directives mid-season, and a full reset every four years. 2030 brings the new 2.1-litre turbo V8s and new chassis rules: banked next-year development, your people and your facilities decide who gets it right
- Engine supply deals with renewal risk, the 2030 two-teams-per-manufacturer limit, ADUO catch-up upgrades for engine makers who fall behind, Cadillac's own GM engine from 2030, and talks with manufacturers who aren't in F1 yet
- Rotating calendar: Spa and Barcelona alternate, Portimão and Istanbul have fixed-term deals, and other venues rotate in when they end. Six random sprint weekends a year

**Pressure**
- Board ultimatums when you fall behind target: hit the points or you're gone
- Rivals bidding for your staff, unhappy drivers demanding number one status, owners worried about money, sponsors threatening to walk, protests against radical upgrades

**Seasons**
- Driver market after the summer break. Buyouts, contract lengths, drivers turning you down
- Job offers from other teams, and sackings
- Ageing, retirements, records, achievements and a season history

## Screenshots

| Battle call | Practice |
| --- | --- |
| ![Battle](assets/screenshots/battle.png) | ![Practice](assets/screenshots/practice.png) |

| Paddock | F2 and F3 |
| --- | --- |
| ![Paddock](assets/screenshots/paddock.png) | ![Juniors](assets/screenshots/juniors.png) |

## Running it

Open `index.html` in a browser. That's it.

If you want a local server instead:

```
npm start
```

which runs `npx serve .`, or use any static server you like.

## Deploying

It's a static site, so anywhere that serves files works (Render, Netlify, GitHub Pages, Vercel).

On Render: **New > Static Site**, pick the repo, leave the build command empty and set the publish directory to `./`. There's a `render.yaml` in the repo too if you'd rather use a Blueprint.

## Project layout

```
index.html            page shell
css/style.css         all styles
js/data.js            teams, drivers, power units, circuits, F2 and F3 grids
js/tracks.js          circuit outlines (generated, see below)
js/engine.js          weekend sim, race engine, components, development, market, seasons
js/world.js           calendar rotation, regulations, engine supply, facilities, staff, team principals, pressure events
js/juniors.js         F2 and F3 seasons, promotions, new rookies
js/legends.js         Legends mode data and draft
js/ui.js              screens and input
tests/simulate.js     plays full seasons headless and checks the results
tools/build_tracks.py builds js/tracks.js from circuit GeoJSON
docs/                 notes on how the sim works
```

`engine.js` doesn't touch the DOM, so it can be run under node. `npm test` plays three seasons and a Legends season and fails if anything looks off.

### Circuit maps

The track outlines come from [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (MIT). To rebuild them:

```
curl -O https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson
python3 tools/build_tracks.py f1-circuits.geojson
```

## Saves

Progress is stored in `localStorage`, so it lives in the browser you play in. The Settings tab gives you a code you can paste into another browser to carry a career over. Saves from 0.3 carry over to 0.4. Saves from 0.2 and earlier don't load.

## Notes

Driver, staff and car ratings (and staff ages) are my own estimates, tuned so the game plays well. They aren't official numbers. The new manufacturers you can talk to (Toyota, Hyundai, Porsche, BMW, Cosworth) are a gameplay scenario, not real announcements. The 2027 F2 and F3 grids are a projection from 2026 results, not announced line-ups.

This is a fan project. It isn't affiliated with or endorsed by Formula 1, the FIA, Formula 2, Formula 3 or any team. Names are used for identification only.

## License

MIT, see [LICENSE](LICENSE).
