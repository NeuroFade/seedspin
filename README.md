# SEEDSPIN

Roguelite slot-machine autobattler. Spin a 3x3 slot to summon units, lock reels to bend RNG, fuse units to level up, and survive 15 waves. Battle is automatic.

## Web3 angle (no gambling)

Runs are fully deterministic from a seed. Every run produces a **run code** (seed + action log + digest) that anyone can paste into the verifier to replay the run and prove the score. Leaderboards per seed (daily seed = shared arena) — score claims are verified by re-simulation, so they can't be forged.

Built as a single self-contained HTML file. `bot_test.js` is the headless regression: determinism, tamper rejection, economy sanity, and bot win-rates (naive ~50%, optimal ~82%).

## Play

Open `index.html` in any browser. No dependencies, no accounts, no real money.
