# Rapier pilot: rolling and braking

Open `physics-lab.html` through the Vite development or preview server. Start the marble, hold Brake or Space, and release to coast to the finish. Reset returns the marble to its start position. The page loads Rapier only when opened. Its renderer uses a simple scene so the test can isolate physics on mobile.

The lab uses Rapier WebAssembly, a dynamic sphere with continuous collision detection, one static tilted box collider, friction, and fixed 120 Hz simulation independent of the display refresh rate. Brake applies both rolling and linear damping. If WebAssembly or WebGL initialization fails, the lab shows an error and does not affect the main game.

Run `node --test test/rapier-lab.test.mjs` to check contact, finish, angular rotation, braking, and equivalence at 30 and 60 FPS input cadences. The test exercise is not a mobile FPS measurement. The lab does not yet verify ramp transitions, joints, heightfields, ropes, or custom puzzle gates; it never loads or mutates campaign saves, scores, or recordings.
