# Wilder Roll

A browser marble game about climbing nature's machinery. Pick any of 30 levels across three connected 3D biomes: Redwood, Alpine, and Ocean. Each finish leads into the next start.

## Run locally

Install Node.js 24, then run these commands in PowerShell from this checkout:

```powershell
npm ci
npm run dev
```

Open [localhost:8000](http://localhost:8000) in a browser with WebGL enabled. For a static build, run `npm run build`, then `npm run preview`. The generated `dist/` folder also works with `py -m http.server 8000 --directory dist`. The browser has all 30 levels and needs no credentials or store connection.

- **Action:** press Space or touch the scene with one finger. Hold and release to operate linked mechanisms. Every mechanism shares this one input.
- **Look around:** on the map, drag to orbit and scroll or pinch to zoom. While playing, use the arrow keys, right-drag (or Shift-drag), or a two-finger drag. Looking never triggers the action, and the camera eases back to follow the marble.
- **Pause:** Esc / P or the ❚❚ button. **Restart:** R or the ↻ button. Settings (⚙) has sound, haptics, reduced motion and the timer.
- Progress and best times are stored in the current browser.

### Showcase levels and extra modes

Every section ends in a distinct mechanical puzzle. The 27 controllers in `src/inventions.mjs` are drawn by `src/sculptures.mjs`. The remaining three are described below. Supporting transfers share a clutch and use shaped cams. The lighting sequence is in `src/light.mjs`.

- **Redwood level 3, Mushroom Steps:** hold to bend a fern, release to flick the marble into a pinecone basket. The basket's cord swings a root bridge up. Tip the marble across while the bridge still swings (faster, risky) or wait for it to settle (safe).
  - **Secret route:** orbit the camera to look at the back of the hollow bough and you'll find a carved spiral. A **Route** button (or `H`) then lets you choose the hollow before you flick; looking never selects it. It rejoins the same finish. The first hollow clear unlocks the **Heartwood** marble finish (Settings → Marble finish).
- **Ocean level 3, Reef Grotto:** hold to grow a bubble and rise, release to pop it. Look for the low shelf, high shortcut and urchin spines.
- **Alpine level 1, Creek Bed:** start across an ice bridge, then hold to brace it in gusts (watch the flags and snow) and let go in calm air so the brace's strain recovers. Letting go in a gust, or never resting, drops the marble.
- **Full Biome Run:** unlocks once all 10 levels of a biome are cleared (earlier clears count). It is one continuous climb on a single clock. After a fall, Space/tap retries the section (the run is then *assisted*), and R restarts from the bottom (clean). Clean and assisted records are kept separately from level times, and an assisted run never replaces a clean record. In the apps it needs the full game.
- **Watch the Climb:** offered after clearing all 10 levels, and on the map afterwards. It replays your own fastest clean clear of each level where one has been recorded (recordings start with this version). Other sections are clearly labelled as an authored showcase. Skip with Esc, Space or a tap. It never changes saves.
- **Signature finishes** play at the top of each biome. They are skippable and start only once the marble has finished.
- **Diorama worlds:** each biome is built as a lit diorama on a round base, after the reference art. The redwood has a bark trunk with glowing amber hollows, boughs under the tracks, rope-plank decks, mushrooms, ferns, a stream and fireflies. The mountain has granite cliff bands, snow and meadow caps, pines, tiered turquoise waterfalls, a water wheel and lantern arches. The reef has porous cream shelves, corals, swaying kelp, glass bubble tubes, a sand garden and a sea surface. Tracks are cream channels with brass collars, and the marble glows. It is all decoration in `src/diorama.mjs` and `src/artkit.mjs`, with no collision, and it is kept out of the camera's view of the marble.

## Mobile apps (iOS and Google Play)

The same generated `dist/` files are wrapped with [Capacitor](https://capacitorjs.com) 9 (`android/`, `ios/`) and bundled into the app, so the apps run offline and never load the hosted site. In the apps, levels 1–3 of each biome are free, and one non-consumable purchase (`full_game_unlock`) unlocks the other 21. The browser build has no store and stays fully playable.

```powershell
npm ci            # Node.js 24+
npm test
npm run cap:sync  # build, then sync the generated dist/ to both native projects
cd android; .\gradlew.bat assembleDebug
```

See [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) for Android signing, Play Console, the Mac/Xcode/TestFlight steps, and what is and isn't verified yet. iOS has **not** been built or tested yet: it needs a Mac.

## Project layout

- `src/campaign-data.mjs`: biome progression, level routes, and mechanisms.
- `src/campaign-scene.mjs`: 3D world, track, and visual cues.
- `src/campaign.mjs`: menu, controls, camera, and save state.
- `src/drive.mjs` models the shared control and mechanism motion.
- `src/horizon.mjs` and `src/landscape.mjs` render the surrounding world.
- `src/trail.mjs`: shared marble simulation.
- `src/showcase.mjs` + `src/showcase-scene.mjs`: the three showcase mechanisms (logic and 3D). `src/climb.mjs`: Full Biome Run, records, input recording/replay and Watch the Climb. `src/finale.mjs`: signature finishes. `src/sound.mjs`: procedural sounds. `src/autoplay.mjs`: the authored player.
- `src/store.ts`: full-game entitlement (free levels, store bridge). `src/settings.mjs`: settings and haptics.
- [`packages/capacitor-store/`](packages/capacitor-store/): Google Play Billing / StoreKit 2.
- `src/prototypes.html` and `src/diner.html`: the original prototypes.

Run `npm run typecheck` and `npm test`. Browser playtests (optional, need Playwright): `node test/browser/playthrough.cjs http://localhost:8000/ tree 0`, `node test/browser/paywall.cjs`, `node test/browser/showcase.cjs http://localhost:8000/ hollow .` (also `chain-safe`, `chain-risky`, `chain-miss`, `bubble-low`, `bubble-high`, `brace-ok`, `brace-fail`) and `node test/browser/climb.cjs http://localhost:8000/ run-tree .` (also `watch-<biome>`, `top-<biome>`). Third-party notices for the bundled renderer are in `src/public/notices/`.

The private hosted game is deployed separately from this repository.

## Architecture and authored assets

- Vite serves and bundles the shared `src/` tree. `dist/` is generated, not edited or committed. Three.js still uses r179 (now installed from npm), so this migration does not change renderer revisions.
- The terminal runs strict TypeScript checks on the converted terrain vectors, camera framing, fall trajectory, pump/bubble controllers, Rapier pilot and native store boundary. Existing campaign and scene JavaScript remains ESM and can be converted incrementally without rewriting all levels.
- [Rapier rolling lab](docs/rapier-physics-lab.md): after starting the local server, visit [localhost:8000/physics-lab.html](http://localhost:8000/physics-lab.html). The main campaign does not request the lab's WebAssembly or use Rapier for campaign collision. This keeps starts, finishes, controls and recordings unchanged from the playtest.
- The real stores remain optional for browser play. [Native store package](packages/capacitor-store/) owns the Swift and Android code and typed responses. It verifies purchases locally; no receipt server, app-store submission, or signing accounts are set up by this change.
- `npm run build` also prepares assets placed in `assets/raw/`. Local GLTF/GLB scenes become Meshopt-compressed GLB; standalone PNG/JPEG becomes lossless WebP. For standalone KTX2 color textures, name inputs `name.ktx2.png`; for explicitly linear inputs use `name.linear.ktx2.png`. These require [KTX-Software](https://github.com/KhronosGroup/KTX-Software)'s `toktx` on PATH (or `TOKTX_PATH`). Generated assets are listed in `dist/media/manifest.json`. There are no authored models in the current procedural campaign. `src/model-assets.ts` provides a Meshopt/KTX2-capable Three loader for future scenes.
