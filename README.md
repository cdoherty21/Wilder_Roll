# Wilder Roll

A browser marble game about climbing nature's machinery. Pick any of 30 levels across three connected 3D biomes: Redwood, Alpine, and Ocean. Each finish leads into the next start.

## Run locally

From this checkout, use Python 3 to start a local static server:

```powershell
py -m http.server 5173 --directory dist
```

On macOS/Linux, replace `py` with `python3`. Then open [localhost:5173](http://localhost:5173). Use a browser with WebGL enabled. No API key, database, or build step is needed.

- Use Space on desktop or touch on mobile. Every station shares the same input.
- Drag or scroll on the map to explore the terrain. During play, the camera follows the marble.
- Progress and best times are stored in the current browser.

## Project layout

- `dist/campaign-data.mjs`: biome progression, level routes, and mechanisms.
- `dist/campaign-scene.mjs`: 3D world, track, and visual cues.
- `dist/campaign.mjs`: menu, controls, camera, and save state.
- `dist/drive.mjs` models the shared control and mechanism motion.
- `dist/horizon.mjs` and `dist/landscape.mjs` render the surrounding world.
- `dist/trail.mjs`: shared marble simulation.
- `dist/prototypes.html` and `dist/diner.html`: the original prototypes.

With Node.js installed, run `node --test test/*.test.mjs` (PowerShell: `node --test` also discovers the test directory). Third-party notices for the bundled renderer are in `dist/vendor`.

The private hosted game is deployed separately from this repository.
