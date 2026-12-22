# Mute the Sky

I put my homework on airplane mode. My group chat followed.

[Play at flyonmute.live](https://flyonmute.live/) · [Watch the 81-second demo](https://www.youtube.com/watch?v=jqUntKmPmMA) · [Read the LARPATHON entry](https://devpost.com/software/mute-the-sky)

[![A paper plane heads straight for Cat video #847 in the red ring. The gold ring on the left is open.](art/flight.jpg)](https://flyonmute.live/)

One ping and I'm reading the same paragraph for the third time. Here, the assignment is a paper plane. Get it to campus before the notifications tear it up.

## Try the same flight twice

1. Pick **Fly today's route** and hold **D**. Watch the right ring turn red at the second crossing.
2. Press **R** and hold **A**. Same route. Now the flock is waiting on the left.
3. Switch sides or hold **Space** through the red ring. That's the trick behind **flyonmute.live**. The pings go quiet and the flight stays live.

Steer with **A / D**, **← / →** or a drag. On touchscreens, hold **Mute** with a second finger. **Esc** pauses.

## Get to campus

- **Today's route** takes 15 crossings through First Light, Violet Pass and Midnight Campus. The route changes at midnight UTC. **Endless** counts clears as you speed up and get less warning.
- Each safe crossing adds one to your streak. Miss both rings or hit the flock unmuted and you lose a life and your streak. Three losses end the flight. Your best streak stays on this device.
- Holding mute drains 37% of a full meter per second. Blocking a ping costs up to 21 more percentage points. Fly through gold with mute off to earn 21 back.

## How the flock learns

The [opponent](src/flight.js) has one question to answer before each ambush. Which ring will you pick? A variable-order Markov model counts left and right choices following sequences of up to three turns. Each longer sequence borrows 1.6 observations of weight from the shorter one. Even alternating left and right gives you away.

The flock commits before you arrive. Its prediction controls both the visible swarm and the collision check. Hits count as choices. Misses teach it nothing. It starts fresh each flight and runs in the browser without an LLM, API key or server. The messages are fictional.

## Can you always dodge?

The [tests](tests/flight.test.mjs) fly 1,000 seeded routes at 90 simulation steps per second. A simulated pilot waits 300 ms after each warning and then steers away. It cleared all 15 gates on every route without mute. Real device and reaction times vary.

Another test pilot held right and tapped mute at every gate. It finished perfectly. That's why each block now costs charge. Since the recording, I also added the daily route, new messages and feedback on repeated hits. The demo strategy still works. Start left, block at gates 2, 9 and 15, and dodge the other eleven attacks.

## Run locally

Serve this directory with `python3 -m http.server 4186 --bind 127.0.0.1` and open [localhost](http://localhost:4186/). Run `node --test tests/flight.test.mjs` with Node.js 22 or newer.

## Tools and limits

The game requires WebGL 2. Three.js draws the glider, ribbons, islands, windmills and flock. Canvas draws the wind and particles. Web Audio synthesizes the sounds.

I used Codex for development and OpenAI ImageGen for the three painted skies. I recorded the game with scripted keyboard inputs and used a local Qwen3-TTS 0.6B Base clone of my own voice for the narration. [Third-party licenses](vendor/) cover Three.js, Fraunces and DM Sans.
