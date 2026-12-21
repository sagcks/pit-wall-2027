# How the sim works

Rough notes so I remember why things are the way they are.

## Car pace

Each car has aero, chassis, reliability and a power unit rating (shared by every team using that engine). Overall pace at a track blends them by how power-sensitive the track is:

- aero weight: `0.55 - 0.25 * power`
- PU weight: `0.15 + 0.30 * power`
- chassis weight: `0.30 - 0.05 * power`

Every point below 95 overall costs about 0.09s a lap. On long tracks the gaps get scaled by `lap time / 90`, otherwise the Nordschleife would be weirdly close.

## Lap time

```
base + car + setup + driver pace + morale
     + wet penalty + tyre compound + tyre deg
     + driving mode + fuel + noise
```

Noise depends on consistency. Tyre deg is `1.4 * wear^2` plus a cliff once wear goes past 100%. Tyre life depends on the track, chassis, the driver's tyre skill, race setup and driving mode (push wears 40% faster, save 30% slower).

Wet: slicks fall off a cliff above ~20% wetness, inters are best between 25% and 75%, full wets above that. The radar warns about 3 laps before rain arrives.

## Tyres

Each compound has an optimal surface temperature window (soft 90-110C, medium 95-115C, hard 100-122C). Temperature moves toward a target every lap: the compound's mid-point, plus track temperature, plus push/save, plus dirty air, minus rain and safety car laps. Outside the window you lose about 0.025-0.03s per degree, and overheating also speeds up wear.

Cold softs and mediums early in a stint can grain (+0.45s for a few laps). Running well above the window can blister (+0.6s and faster wear until you stop). Lock-ups leave a flat spot.

Tyre data from practice tightens the laps-to-cliff estimate (shown as +/- laps) and gives a small tyre life bonus.

## Energy

Battery charge goes 0-100. Boost spends 25% a lap for about 0.25s, harvest gains 22% and costs 0.35s, balanced gains a little. Overtake mode (within a second of the car ahead at the start of the lap) gives an extra 0.22s without extra drain. At zero charge the car clips and loses 0.6s.

## Overtaking

If the car behind is quicker, or is attacking inside a second, it tries a pass. The base chance comes from the track's overtaking rating, the pace difference (including overtake mode and energy), and the racecraft difference. Then the options multiply it:

- late lunge x1.75, contact risk x3.2
- clean pass x1.15, contact risk x0.6
- defend hard x0.55 on the pass chance, contact risk x1.7, 6% penalty risk for moving under braking
- let him go: the pass happens

Contact can mean a penalty and wing damage for the attacker, a puncture for the defender, or a retirement.

## Components

Each driver has 4 ICE, 4 turbo, 4 exhaust, 3 MGU-K, 3 energy store, 3 control electronics and 4 gearboxes. Each unit wears by 1/life per weekend (more on sprint weekends, less if you run short programmes). Past 85% wear the failure chance per lap climbs. A failed or broken part is replaced at the next event. Over the allocation: 10 places the first time per element, 5 after, gearbox 5. More than 15 places in total means back of the grid. AI teams take tactical penalties at tracks where passing is easy.

## Cost cap

$215M total, $170M committed. The remaining $45M covers upgrade projects and crash damage (practice, qualifying and race crashes, front wings). Under 5% over: fine and 10% less wind tunnel time. More: constructors' points deducted and 20% less wind tunnel time.

## F2 and F3

Each round has a reversed-grid sprint (top 10 in F2, top 12 in F3) and a feature race, plus 2 points for pole. Performance is the driver's ratings, the team's strength and noise. At the end of the season the F2 champion and drivers out of age or time leave F2 and join the F1 market. The best F3 drivers fill the F2 seats. Generated rookies fill F3.

## Safety car

Crashes trigger an SC about 55% of the time, a VSC 30%. There's also random debris. Under the SC, gaps shrink by 65% a lap and a stop costs about half the normal pit loss.

## Development

Every team develops a little each race, split between this year's car and next year's by its focus. AI teams shift focus to next year as the season goes on, more so if they're out of the fight. Projects have a cost, a lead time and an expected gain with spread. The gain is multiplied by:

- ATR factor from last year's finish (0.80 for P1 up to 1.18 for P11)
- wind tunnel level for aero, factory level for everything else

Gains shrink as a rating gets close to 100. AI teams develop a bit every race. Over the winter the field converges a little toward the middle.

## Board

Board confidence moves every race based on points versus what your target position would normally score, plus a nudge for being above or below target in the table. At the end of the season it moves again on final position. You get sacked if confidence is low and you missed the target by more than one place.

## Staff

Each team has five key people. Their ratings feed straight into the sim:

- technical director and head of aerodynamics: aero development rate (`0.2 + 0.9 x average rating / 100`)
- technical director and head of engineering: chassis and reliability development, plus how quickly setups improve in practice
- head of strategy: how well and how fast the AI (and your engineer, on auto) reacts to rain, safety cars and tyre wear
- sporting director: pit stop times, slow stop chance, unsafe releases

Staff signed from another team serve gardening leave (6-12 races) before they start. Vacant roles get an interim rated in the 60s.

## Progress

Every team gains about 0.09 rating points a race per area before multipliers (facilities, staff, ATR, budget). A major package is worth about +0.9 with a wide spread, so a bad one can lose performance. Over a winter the field closes up by 8%. Without a rules reset a midfield team gains maybe one or two places a season if everything goes right.

## Regulation resets

At 2030, 2034 and so on, every car is rebuilt: `78 + TD and department skill + facilities + budget + banked next-year development + concept luck`. Power units reset at 2030 and every eight years after. New manufacturers start about 2.5 points down.

## Pressure

At rounds 8 and 16, a team two or more places below target with a nervous board gets an ultimatum: score a set number of points in the next four races or the team principal goes.
