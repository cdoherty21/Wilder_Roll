# Wilder Roll

A browser marble game about climbing nature's machinery. Pick any of 30 levels across three connected 3D biomes: Redwood, Alpine, and Ocean. Each finish leads into the next start.

## Run locally

From this checkout, use Python 3 to start a local static server:

```powershell
py -m http.server 8000 --directory dist
```

On macOS/Linux, replace `py` with `python3`. Then open [localhost:8000](http://localhost:8000). Use a browser with WebGL enabled. No API key, database, or build step is needed.

- **Space / on-screen button:** tap or hold to operate the current mechanism.
- **Drag:** orbit the biome. **Scroll:** zoom.
- **Follow:** bring the camera back to the marble.
- Progress and best times are stored in the current browser.

## Project layout

- `dist/campaign-data.mjs`: biome progression, level routes, and mechanisms.
- `dist/campaign-scene.mjs`: 3D world, track, and visual cues.
- `dist/campaign.mjs`: menu, controls, camera, and save state.
- `dist/trail.mjs`: shared marble simulation.
- `dist/prototypes.html` and `dist/diner.html`: the original prototypes.

With Node.js installed, run `node --test test/*.test.mjs` (PowerShell: `node --test` also discovers the test directory). Third-party notices for the bundled renderer are in `dist/vendor`.

This repository is a source snapshot. It does not deploy or change the existing private hosted game.
