# Wilder Roll

A browser marble game about climbing nature's machinery. Pick any of 30 levels across three connected 3D biomes: Redwood, Alpine, and Ocean. Each finish leads into the next start.

## Run locally

From this checkout, use Python 3 to start a local static server:

```powershell
py -m http.server 8000 --directory dist
```

On macOS/Linux, replace `py` with `python3`. Then open [localhost:8000](http://localhost:8000). Use a browser with WebGL enabled. No API key, database, store account or build step is needed: the browser build is the full game (all 30 levels).

- **Action:** hold Space, hold the left mouse button on the scene, or touch and hold with one finger. Every mechanism shares this one input.
- **Look around:** on the map, drag to orbit and scroll or pinch to zoom. While playing, use the arrow keys, right-drag (or Shift-drag), or a two-finger drag. Looking never triggers the action, and the camera eases back to follow the marble.
- **Pause:** Esc / P or the ❚❚ button. **Restart:** R or the ↻ button. Settings (⚙) has sound, haptics, reduced motion and the timer.
- Progress and best times are stored in the current browser.

## Mobile apps (iOS and Google Play)

The same `dist/` files are wrapped with [Capacitor](https://capacitorjs.com) 9 (`android/`, `ios/`) and bundled into the app, so the apps run offline and never load the hosted site. In the apps, levels 1–3 of each biome are free, and one non-consumable purchase (`full_game_unlock`) unlocks the other 21. The browser build has no store and stays fully playable.

```powershell
npm ci            # Node.js 24+
npm test
npx cap sync      # copy dist/ into the native projects after any change
cd android; .\gradlew.bat assembleDebug
```

See [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) for Android signing, Play Console, the Mac/Xcode/TestFlight steps, and what is and isn't verified yet. iOS has **not** been built or tested yet: it needs a Mac.

## Project layout

- `dist/campaign-data.mjs`: biome progression, level routes, and mechanisms.
- `dist/campaign-scene.mjs`: 3D world, track, and visual cues.
- `dist/campaign.mjs`: menu, controls, camera, and save state.
- `dist/drive.mjs` models the shared control and mechanism motion.
- `dist/horizon.mjs` and `dist/landscape.mjs` render the surrounding world.
- `dist/trail.mjs`: shared marble simulation.
- `dist/store.mjs`: full-game entitlement (free levels, store bridge). `dist/settings.mjs`: settings and haptics.
- `android/app/src/main/java/.../WilderStorePlugin.java` and `ios/App/App/WilderStorePlugin.swift`: Google Play Billing / StoreKit 2.
- `dist/prototypes.html` and `dist/diner.html`: the original prototypes.

With Node.js installed, run `npm test`. Browser playtests (optional, need Playwright): `node test/browser/playthrough.cjs http://localhost:8000/ tree 0` and `node test/browser/paywall.cjs`. Third-party notices for the bundled renderer are in `dist/vendor`.

The private hosted game is deployed separately from this repository.
