# Mute the Sky

[Play in your browser](https://0xbonson.github.io/mute-the-sky/) · [Watch the 81-second demo](https://0xbonson.github.io/mute-the-sky/demo.html)

I sit down to finish an assignment, glance at one notification, and lose my train of thought. In Mute the Sky, my paper has to reach campus while a flock of pings learns where I fly.

The demo is a screen recording of the published game, narrated using a local Qwen3-TTS clone of my own voice.

## Flying

Hold **A / D**, use the **arrow keys**, or drag the plane to either gold ring. Three collisions or missed gates tear the paper. When a ring turns red, change course or hold **Space** or the **mute button** while crossing. The mute meter drains in real time. Passing a safe gate with mute off restores it.

- **Start flight** takes you from First Light through Violet Pass to Midnight Campus in 15 crossings.
- **Endless flight** gets faster and leaves less time to react. The best clean streak stays on the device.
- **Esc** pauses and **R** starts another flight.

## How the flock learns

Each flight starts with no history. A variable-order Markov model observes which ring the player actually passes, including a collision. It estimates the probability of turning right using counts after the last zero, one, two and three turns. Each longer context starts with 1.6 observations of weight from the shorter estimate. This allows the model to learn patterns like left-right-left even when overall counts are tied.

The flock commits to its predicted ring before the player crosses. The guess controls the collision zone, the swarm and the alert. A miss supplies no training label. Refreshing or restarting discards the model. Everything runs locally, with no account or remote inference.

## Run and test

Serve this directory with `python3 -m http.server 4186 --bind 127.0.0.1`, then open http://localhost:4186/ in a WebGL 2 browser. Run `node --test tests/flight.test.mjs` with Node.js 22 or newer.

Built during LARPATHON on December 22, 2026. JavaScript, Three.js, Web Audio and Canvas. The folded paper, streamers, mills, islands and flock use procedural geometry. Three background paintings were generated with OpenAI ImageGen for this game. Three.js, Fraunces and DM Sans are distributed with their licenses in `vendor/`.
