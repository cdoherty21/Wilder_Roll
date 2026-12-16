# Wilder Roll: vision roadmap

This roadmap maps the "living miniature world" redesign onto the code. It records what has shipped and what is left. The pitch covers three worlds that play differently, inhabitants and contraptions, and a start menu that begins the adventure. That is several months of art and design work, so it is split into phases. Each phase leaves the game playable.

## Shipped in this pass

| Area | What exists now | Where |
|---|---|---|
| Risky shortcuts | 12 in total, 4 per world, on levels 3, 5, 7 and 9. Hold a lift past its lit band to the gold ring and let go there to leap over the next station. Releasing between the band and the ring falls, and so does holding too long. | `campaign-data.mjs` (`SHORTCUT_LEVELS`), `drive.mjs` (`jump`, `land`, `leapPath`) |
| Shared clutch | The clutch is also a flywheel. Holding while the marble rolls makes it 45% faster and fills a strain gauge. At full strain the clutch slips: the boost stops and arches stay shut until it cools. | `drive.mjs` (`CLUTCH`), the gauge in the HUD |
| Hidden marbles | Redwood: **Amber Acorn**, spotted by looking around on Woodpecker Ledge. Mountain: **Glacier Glass**, on the leap of the Glacier Tongue shortcut. Reef: **Moon Pearl**, which needs both: spot the sleeping clam on Ray Current, then take that level's shortcut. | `secrets.mjs`, `campaign.mjs` (`watchSecret`) |
| Marble Collection | 8 marbles: Ember Glow, Heartwood, the 3 hidden marbles and 3 world-clear marbles. Each has its own 3D finish. Locked marbles show how to earn them, and new ones are flagged. | `marbles.mjs`, collection panel |
| Ghost runner | Your best clean clear replays as a translucent marble, in step with your clock. On by default. Settings → *Ghost of your best run*. | `campaign.mjs` (`startGhost`, `stepGhost`) |
| Title screen | Illustrated logo with a rolling marble for the O and a squirrel that scampers across. Menu: Continue (with world and level), Explore Worlds, Marble Collection, Achievements, Sound. Behind it the authored player rolls a golden marble up the world, starting at a level picked by the time of day. Continue fades the menu and the camera carries on into the level. | `index.html`, `storybook.css`, `campaign.mjs` (`showTitle`, `startDemo`, `continueGame`) |
| World selection | Swipeable world cards: *The Squirrel Kingdom*, *Village Above the Clouds*, *The Pearl Kingdom*, each with progress. Choosing a world selects its first unfinished level. On the map, cleared sections glow gold, the chosen level pulses and unexplored sections sit under mist. | `campaign-scene.mjs` (`progress`) |
| Identity | Palette: forest `#123D32`, ivory `#FFF3D6`, gold `#D9A441`, redwood `#743E28`, amber `#FFCA58`. Fraunces and Nunito Sans are bundled for offline apps (OFL). Wooden and brass buttons press down, and every button plays a note from the world's scale. | `storybook.css`, `fonts/` |
| Soundtrack | Procedural: a slow pad, music-box notes, and birdsong, mountain wind and bells, or bubbles. Quieter while playing. | `music.mjs` |
| Living world (slice) | Squirrel homes in the bark, chalets with chimney smoke on the ledges and shell houses on the reef. Their windows light and residents pop out as the marble passes. Homes on cleared levels stay lit, so the world fills with light as you progress. | `living.mjs` |
| Achievements | 13, worked out from your saves: world clears, stars, shortcuts, hidden marbles, beating your ghost, the hollow and a Full Biome Run. | `campaign.mjs` (`achievements`) |

## Phase 2: make the worlds play differently

The core idea is that each world has its own movement model. Today all three share the timing-gate machine (`drive.mjs`).

* **Redwood (chain reactions):** a cause-and-effect gate type, where a station's release triggers the next station. Uses the existing `Machine` with linked `axes`. First contraptions: Acorn Counterweight, Laundry Line (release before the end), Spiderweb Trampoline (charge and release), and Woodpecker Staircase (platforms knocked out in sequence).
* **Mountain (momentum):** a segment type with speed state. Speed carries into jumps, so a ski jump's distance depends on built-up speed. Moving vehicles (train, gondola) are a moving carrier you land on. First contraptions: Mountain Railway, Ski Jump, Avalanche Escape (the track collapses behind you, so the flywheel boost matters).
* **Coral (buoyancy):** replace most rails with a 2.5D current field. The marble drifts, and the press adds buoyancy. `currents.mjs` already animates currents and can become the force field. First contraptions: Bubble Elevator (the reef-3 showcase already does this), Whale Express, Whirlpool (pick an exit current).

Every new contraption should follow the showcase pattern: pure logic in a module plus a scene builder, tests with the authored player (`autoplay.mjs`), and a browser scenario.

## Phase 3: inhabitants and stories

* Replace the slice's simple residents with rigged low-poly characters: squirrels, villagers, fish, plus a whale crossing the far background.
* Add one small wordless story per level, resolved by clearing an obstacle. Examples: a squirrel with an oversized acorn, a villager chasing a runaway hat, a little fish searching for its family. Data could live next to each level in `campaign-data.mjs`, as `story: {actors, before, after}`.
* Chain-reaction set pieces that run whether or not you play: windmill → flour mill → sacks → counterweight.

## Phase 4: art direction and the journey

* Rename levels to the journeys in the pitch once their contraptions exist, so names never promise content that isn't there. For example: Lakeside Village, The Flour Mill, Rooftop Run… The Summit Observatory, and The Tide Pools… The Pearl Palace.
* Time of day through each climb. `light.mjs` already has a lighting palette per level; retune it to morning, golden afternoon and firefly evening (Redwood), valley, snow, sunset and stars (Mountain), and shallows, reef, dark and glow (Coral).
* New finales: the clock tower with fireflies, the observatory with the marble as the last planet, and the pearl palace bioluminescence wave. Extend `finale.mjs`.
* Three floating dioramas visible together in Explore Worlds. This needs lighter LOD versions of each biome. Today one world is built at a time for mobile performance.
* A logo pass by an illustrator: carved wood edges and app-icon and merchandise versions. The SVG logo in `index.html` is a placeholder in that style.
* A recorded orchestral score to replace or sit on top of `music.mjs`.

## Known limits of this pass

* The ghost only plays in single levels, not in the Full Biome Run, and only after a clean clear recorded with this version. Older recordings are ignored: the replay format moved to v2 because the clutch changed how held inputs play out.
* Hidden marbles and shortcuts are taken in single-level play. A shortcut in a Full Biome Run still works but does not count toward achievements.
* The living-world homes are decoration only, and there are only a few per level.
