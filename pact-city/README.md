# PACT City

A habit tracker where the city is the interface. A PACT (from *Tiny Experiments* by Anne-Laure Le Cunff) is
a small, time-bound commitment: "I will [action] for [duration]". Each one becomes a building.

No build step and no dependencies. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8020   # then http://localhost:8020
node --test test/*.test.js    # rules: dates, completion, lapsing, import
```

| File | Holds |
| --- | --- |
| `js/model.js` | Rules and data, no DOM. Dates are local calendar days. |
| `js/light.js` | Palettes by hour. Every colour passes through them. |
| `js/iso.js` | The isometric renderer: walls, roofs, domes, windows. |
| `js/buildings.js` | Six families of architecture, construction, scaffolding, ruins. |
| `js/scene.js` | Camera, sea and sky, streets, traffic, animation, gestures. |
| `js/ui.js` | Panels, check-ins, storage, export and import. |

## Rules

- **Finished**: at least 70% of the days kept when the term ends. Construction stops short of the roof until then.
- **Ruin**: the term ends with fewer days kept, the PACT is let go, or nothing is recorded for a quarter of the
  term (4 to 10 days). Rest days count as recorded, so they never cause a lapse.
- After the last day there is one day of grace to fill in blanks. Past days can be corrected from the building's card.
- A lapsed or abandoned site can be reopened while its term is still running. Any ruin can be renovated: day 1 again,
  same plot, with the first attempt kept in its history.
- **Size** follows days × minutes a day, on a log scale from 50 minutes to 90 hours.
- Nothing is ever deleted, apart from the examples.

Data lives in `localStorage` under `pact-city.v1`. If a saved city cannot be read it is set aside under
`pact-city.v1.damaged` rather than overwritten.
