# Mute the Sky

[Play in your browser](https://0xbonson.github.io/mute-the-sky/) · [Watch the 81-second demo](https://0xbonson.github.io/mute-the-sky/demo.html)

One message can make me reread an entire paragraph. In Mute the Sky, my assignment is a paper plane and the notifications learn where to intercept it.

**Why flyonmute.live?** When I'm on a call, I can mute myself and stay in the room. Here I mute the notifications and stay in flight. The clock, the plane and the flock all keep moving.

## Fly and score

Hold **A / D** or an **arrow key**, or drag toward a gold ring. A red ring means the flock is waiting. Switch sides or hold **Space** or the on-screen mute button through the crossing. **Esc** pauses and **R** retries.

- **Today's flight** takes 15 crossings from First Light to Midnight Campus. Everyone gets the same layout until midnight UTC. Retry the route and change your turns to change where the flock waits. Reach campus with at least one of your three lives.
- **Endless** counts successful crossings as you fly faster and warning times shrink.
- Each safe crossing adds one to your streak. A miss or an unmuted hit costs a life and resets the streak. The best streak stays on the device.
- Holding mute uses 37% of a full meter per second. Each intercepted ping spends another 21 percentage points or the remaining charge, whichever is smaller. A clean unmuted crossing restores 21 points. Even perfectly timed taps eventually run out if you never dodge.

## The AI opponent

Try holding right on your first flight. Restart and hold left. Watch which ring turns red on the second crossing.

A variable-order Markov model estimates the next turn from the last zero to three choices. Each longer context borrows 1.6 observations of weight from the shorter one, so the flock can learn alternating routes as well as favorite sides. It commits before the crossing. The prediction determines both the visible swarm and which ring can hurt you. Collisions count as choices, missed rings supply no label, and each flight starts fresh.

## How routes are checked

A seeded generator places a pair of rings at each crossing. After the first pair the flock can block one side. The challenge is deciding when to dodge and when to spend mute.

The tests simulate 1,000 delivery routes, seeds 0–999. A pilot waits 300 ms after each visible warning, steers away from the flock and never uses mute. All 1,000 finished with 15 clears. Other tests cover pattern learning, UTC rollover, mute depletion and recovery, losses and both modes. The simulation checks route feasibility at 90 steps per second. Device input delays and player reaction times vary.

The recording shows the original build. After recording, I added the daily route, feedback on repeated hits and the charge cost per block. The same flight in the demo still works. Start left, mute at crossings 2, 9 and 15, and dodge the remaining eleven attacks.

## Run locally

Serve this directory with `python3 -m http.server 4186 --bind 127.0.0.1` and open [localhost](http://localhost:4186/). Run `node --test tests/flight.test.mjs` with Node.js 22 or newer.

## Tools and limits

The game requires WebGL 2. It uses Three.js, Canvas and Web Audio. The in-browser model runs for free without keys or network inference. All notifications are fictional. No personal messages are read.

I used Codex for development, OpenAI ImageGen for the three painted skies and Qwen3-TTS 0.6B Base locally for the demo voice, cloned from my own recording. The glider, streamers, windmills, islands and flock use procedural geometry. Three.js, Fraunces and DM Sans licenses are in `vendor/`.
