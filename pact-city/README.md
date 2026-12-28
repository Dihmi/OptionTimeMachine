# PACiTy

A habit tracker where the city is the interface. A PACT (from *Tiny Experiments* by Anne-Laure Le Cunff) is
a small, time-bound commitment: "I will [action] for [duration]". Each one becomes a building
in a city where Japanese temples meet modern towers.

Saved data and export files still use the original id, `pact-city`, so older cities keep loading.

No build step and no dependencies. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8020   # then http://localhost:8020
node --test test/*.test.js    # rules: dates, scoring, corrections, import
```

| File | Holds |
| --- | --- |
| `js/model.js` | Rules and data, no DOM. Dates are local calendar days. |
| `js/light.js` | Palettes by hour. Every colour passes through them. |
| `js/iso.js` | The isometric renderer: walls, glass, paper screens, curved tiled roofs, stone bases, gates, lanterns. |
| `js/buildings.js` | Six families of architecture, construction, ruins. |
| `js/scene.js` | Camera, sea and sky, streets, traffic, animation, gestures. |
| `js/ui.js` | Panels, check-ins, storage, export and import. |

## Building designs

Open `gallery.html` to see every design in each look and under construction, in any light.
`gallery.html#growth` explains scoring, with a live example.

Each design is a block in `FAMILY` in `js/buildings.js`, chosen by category, then `p.band` (0 for 7 days, 1 for 14
or 30, 2 for 60 or 90), then `p.seed` where a size has more than one. To add one, stack storeys with
`p.floors()` or `p.drum()`, add roofs with `p.skirt()`, `p.temple()` or `p.pyramid()`, put gardens and doors in `p.fin()`, and name it with `p.kind`.
It must stand on 2, 4 or 8 floors, the fewest for
each band. Construction, vines, graffiti, night windows and shadows then follow by themselves. Changing which seed picks which design also
changes buildings already standing in people's cities.

## Rules

- **Answers**: done +1, rest 0, missed −1. The score is their sum, so its best value is the number of days. The
  amount each time does not count. A past day with no answer becomes missed.
- **Rhythm** (`rhythm: { per, times }`): every day, 2 to 12 times a day, or 1 to 6 times a week. Times a day: the day is done with the
  last of them (`tally` holds the count until then). Times a week: weeks run from the first day, unanswered days are rest, a week that
  is over loses a point for each time it lacks, and extra days earn nothing. The best score is `goal(b)`.
- **Amount** (`each: { amount, unit }` or `null`): for the record only. Units are listed in `UNITS`.
- **Corrections**: any past day can be changed from the building's card until the term ends, and for one day after.
  Today's answer stays on show in the main bar and on the card, and can be changed all day, even when it was the last one.
- **Height**: a full score builds 3, 7, 11, 18 or 24 floors for 7, 14, 30, 60 or 90 days. A lower score builds that share
  of them, down to the fewest the design can stand on. While under way, the site follows the score up and down.
- **Look**, from score ÷ best score: landmark (90% and up), handsome (50%), modest (above 0), overgrown (0 and below), abandoned
  (−50% and below).
- Letting go ends the PACT at its current score. It can be reopened while its term is running; the pause counts as rest.
- Anything overgrown or abandoned can be renovated: day 1 again, same plot, with the first attempt kept in its history.
- Files from before scoring (version 1) are carried over: blank days count as rest in finished buildings, missed in ruins.
- Nothing is ever deleted, apart from the examples.

Data lives in `localStorage` under `pact-city.v1`. If a saved city cannot be read it is set aside under
`pact-city.v1.damaged` rather than overwritten.

## Haunted houses and full screen

- One abandoned building in three (`seed % 3 === 2`, see `mood` in `js/buildings.js`) is haunted; the others get graffiti, painted on the wall as each storey is drawn.
- The full screen button leaves only the city. Where the browser refuses real full screen, the page still clears.

## Settings

Every setting is one entry in `SETTINGS` in `js/model.js`: id, tab, type (`text`, `choice` or `person`), label, help, options and default. The panel,
saving, export and the check on import all follow from it. To make a value do something, add a function with the same id to `APPLY` in
`js/ui.js`. A new tab is one entry in `TABS` plus an empty `tab-<id>` panel in `index.html`; a new type is one function in `CONTROL`.

## Weather, your citizen and the visitors

The rules are in `js/world.js`, without any drawing, so they can be tested. The figures and their prints are in `js/art.js`, the places and
the finding in `cast`, `body` and `meet` in `js/scene.js`. All of it is shown at `gallery.html#visitors`, which spoils every secret.

- **Weather** is invented and never depends on the score. Every four local hours the next one is drawn from the `NEXT` table. The saved file
  keeps `sky`, so a city that was closed for a week catches up step by step. Lightning is a slow glow, never a flash.
- **Your citizen** (setting `citizen`) lives in a clearing among the trees on the far shore, another one each day, and waves at a double click.
  It smiles, unless a visitor that has not been found is out: then its mouth is flat. The app explains none of this.
- **Visitors**: each has its weather and its time of day. One that was never found has a chance to be out (`RARITY`), one at a time, muted
  and small. A double click finds it: it does a trick, and its print goes to the almanac (`found` in the saved file). From then on it is out
  whenever its weather and time are right. The light button counts as time.
- **Places** belong to the shore, the sea and the sky, never to a square. Only the tengu and the phoenix sit on buildings; the tengu takes
  the tallest cedar when there is none, the phoenix waits for a landmark.
- **Try it out** in Settings is for testing: any weather at once, and every visitor that suits it. Finds made there are not saved.

## Deleting a PACT

"Delete this PACT" is at the bottom of its panel, whatever its state. It asks once, removes the building and all its days, and can be undone
from the message that follows. "Let this one go" is different: it ends the PACT and keeps the building.
