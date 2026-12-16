# Wilder Roll

A browser marble game about climbing nature's machinery. Pick any of 30 levels across three connected 3D biomes: Redwood, Alpine, and Ocean. Each finish leads into the next start.

## Run locally

From this checkout, use Python 3 to start a local static server:

```powershell
py -m http.server 8000 --directory dist
```

On macOS/Linux, replace `py` with `python3`. Then open [localhost:8000](http://localhost:8000). Use a browser with WebGL enabled. No API key, database, store account or build step is needed: the browser build is the full game (all 30 levels).

- **Action:** press Space or touch the scene with one finger. Hold and release to operate linked mechanisms. Every mechanism shares this one input.
- **Look around:** on the map, drag to orbit and scroll or pinch to zoom. While playing, use the arrow keys, right-drag (or Shift-drag), or a two-finger drag. Looking never triggers the action, and the camera eases back to follow the marble.
- **Pause:** Esc / P or the ❚❚ button. **Restart:** R or the ↻ button. Settings (⚙) has sound, haptics, reduced motion and the timer.
- Progress and best times are stored in the current browser.
- **Phones:** works in portrait and landscape. In the iOS and Android apps, the system back button steps back through the game and music pauses when the app goes to the background. After changing `dist/`, run `npm run cap:sync` (the Capacitor CLI needs Node 24 or newer).

### Title screen, shortcuts, hidden marbles and the ghost

- **Title screen:** the game opens on a living title over the world, where a golden marble climbs the biome on its own. **Continue** picks up at the next level; **Explore Worlds** opens the world cards and levels; **Marble Collection** swaps marbles; **Achievements** and **Sound** sit at the bottom. On the map, cleared sections glow gold, the chosen level pulses and unexplored sections are misted.
- **Shared clutch:** holding the action while the marble rolls spins the flywheel and speeds the marble up, filling the *Clutch* gauge. At full strain it slips: the boost stops and arches won't open until it cools. Let go to cool it.
- **Risky shortcuts (4 per world, levels 3, 5, 7 and 9):** on the lift with the gold ring, keep holding past the lit band and let go at the ring to leap over the next station. Let go between the band and the ring, or hold too long, and the marble falls.
- **Hidden marbles (one per world):** *Amber Acorn* (Redwood, look around), *Glacier Glass* (Mountain, take a bold shortcut) and *Moon Pearl* (Coral Reef, spot a sleeping clam, then take the shortcut). Clearing all 10 levels of a world also earns its marble. Marbles are equipped from the Marble Collection (Settings → Marble opens it too).
- **Ghost:** your best clean clear of a level races you as a translucent marble. Turn it off in Settings → *Ghost of your best run*.
- See [docs/VISION_ROADMAP.md](docs/VISION_ROADMAP.md) for what is planned next for the living-world redesign.

### Showcase levels and extra modes

Every section ends in a distinct mechanical puzzle. The 27 controllers in `dist/inventions.mjs` are drawn by `dist/sculptures.mjs`. The remaining three are described below. Supporting transfers share a clutch and use shaped cams. The lighting sequence is in `dist/light.mjs`.

- **Redwood level 3, Mushroom Steps:** hold to bend a fern, release to flick the marble into a pinecone basket. The basket's cord swings a root bridge up. Tip the marble across while the bridge still swings (faster, risky) or wait for it to settle (safe).
  - **Secret route:** orbit the camera to look at the back of the hollow bough and you'll find a carved spiral. A **Route** button (or `H`) then lets you choose the hollow before you flick; looking never selects it. It rejoins the same finish. The first hollow clear unlocks the **Heartwood** marble finish (Settings → Marble finish).
- **Coral Reef level 3, Jellyfish Gardens:** hold to grow a bubble and rise, release to pop it. Look for the low shelf, high shortcut and urchin spines.
- **Mountain level 1, Lakeside Village:** start across an ice bridge, then hold to brace it in gusts (watch the flags and snow) and let go in calm air so the brace's strain recovers. Letting go in a gust, or never resting, drops the marble.
- **Full Biome Run:** unlocks once all 10 levels of a biome are cleared (earlier clears count). It is one continuous climb on a single clock. After a fall, Space/tap retries the section (the run is then *assisted*), and R restarts from the bottom (clean). Clean and assisted records are kept separately from level times, and an assisted run never replaces a clean record. In the apps it needs the full game.
- **Watch the Climb:** offered after clearing all 10 levels, and on the map afterwards. It replays your own fastest clean clear of each level where one has been recorded (recordings start with this version). Other sections are clearly labelled as an authored showcase. Skip with Esc, Space or a tap. It never changes saves.
- **Signature finishes** play at the top of each biome. They are skippable and start only once the marble has finished.
- **Diorama worlds:** each biome is built as a lit diorama on a round base, after the reference art. The redwood has a bark trunk with glowing amber hollows, boughs under the tracks, rope-plank decks, mushrooms, ferns, a stream and fireflies. The mountain is one sculpted alpine massif (lake meadows, forest, granite, snowfields and a summit horn) with pines, tiered turquoise waterfalls, a water wheel and lantern arches. The reef is one sculpted coral pinnacle with spur-and-groove buttresses, coral gardens, swaying kelp, glass bubble tubes, a sand garden and a sea surface (`dist/relief.mjs`). Every level has a landmark (`dist/landmarks.mjs`) that wakes up once you clear it. Tracks are cream channels with brass collars, and the marble glows. It is all decoration in `dist/diorama.mjs` and `dist/artkit.mjs`, with no collision, and it is kept out of the camera's view of the marble.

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
- `dist/showcase.mjs` + `dist/showcase-scene.mjs`: the three showcase mechanisms (logic and 3D). `dist/climb.mjs`: Full Biome Run, records, input recording/replay and Watch the Climb. `dist/finale.mjs`: signature finishes. `dist/sound.mjs`: procedural sounds. `dist/autoplay.mjs`: the authored player.
- `dist/store.mjs`: full-game entitlement (free levels, store bridge). `dist/settings.mjs`: settings and haptics.
- `dist/marbles.mjs` (the collection), `dist/secrets.mjs` (hidden marbles), `dist/living.mjs` (inhabitants), `dist/music.mjs` (procedural soundtrack), `dist/storybook.css` (title screen and identity). Fonts in `dist/fonts` are under the SIL Open Font License.
- `android/app/src/main/java/.../WilderStorePlugin.java` and `ios/App/App/WilderStorePlugin.swift`: Google Play Billing / StoreKit 2.
- `dist/prototypes.html` and `dist/diner.html`: the original prototypes.

With Node.js installed, run `npm test`. Browser playtests (optional, need Playwright; they start from the title screen via Explore Worlds): `node test/browser/playthrough.cjs http://localhost:8000/ tree 0`, `node test/browser/paywall.cjs`, `node test/browser/showcase.cjs http://localhost:8000/ hollow .` (also `chain-safe`, `chain-risky`, `chain-miss`, `bubble-low`, `bubble-high`, `brace-ok`, `brace-fail`) and `node test/browser/climb.cjs http://localhost:8000/ run-tree .` (also `watch-<biome>`, `top-<biome>`). Third-party notices for the bundled renderer are in `dist/vendor`.

The private hosted game is deployed separately from this repository.
