<p align="center"><img src="assets/arcade.svg" width="920" alt="RoboMaze Gesture Arcade, with a mint pixel robot and a pink portal"></p>

<p align="center">
  <a href="#run-locally"><img alt="Run RoboMaze locally" src="https://img.shields.io/badge/RUN-LOCALLY-7ef5b3?style=for-the-badge&labelColor=251439"></a>
  <a href="#controls"><img alt="Read the controls" src="https://img.shields.io/badge/CONTROL-GUIDE-f674ca?style=for-the-badge&labelColor=251439"></a>
  <a href="#how-it-works"><img alt="Explore the model" src="https://img.shields.io/badge/COMPUTER-VISION-ffe776?style=for-the-badge&labelColor=251439"></a>
</p>

## Play

Start the game using the [local setup](#run-locally).

1. Press **Enter Maze** to open the control setup.
2. Press **Enter Maze** and allow webcam access. Choose **Enter with keyboard or touch** for manual play.
3. Follow the dotted yellow maze drawn over your mirrored camera feed. Guide the robot to the pink portal in **Neon Depot**, **Circuit Garden**, **Midnight Relay**, **Quantum Junction**, **Phantom Circuit**, and **Final Singularity**.

## Controls

| Input | Action |
| :--- | :--- |
| Slide your open hand ↑ ↓ ← → | Move in that direction on the mirrored preview |
| **Gesture movement** menu | Adaptive steering (default) varies speed with hand displacement and slows at turns. Fixed-speed hold and one-step modes are also available. |
| Return your hand to center | Stop gesture movement |
| Arrow keys, WASD, or on-screen arrows | Move one tile per input |
| Restart level | Return to the starting tile and reset the counters |

<details>
<summary><strong>✦ Webcam tips</strong></summary>

Show one hand in good light with the full palm visible. Start with your open hand near the middle of the feed. Five yellow strings connect your fingertips to the robot. Slide your whole hand to steer. Use Recenter hand to set a new resting position. Use **Disable camera** to stop the feed. If permission is blocked, you can still play and retry from the hand tracker panel.

</details>

## How it works

The pretrained [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) estimates 21 landmarks per hand. RoboMaze tracks the center of the five finger bases relative to a neutral position, mirrors horizontal movement, and maps a stable displacement to a grid move. The maze engine checks each move for wall collisions and generates six reproducible layouts using seeded depth-first search.

<details>
<summary><strong>✦ Trace a gesture from camera to maze</strong></summary>

| Stage | Implementation |
| :--- | :--- |
| Webcam frame → landmarks | MediaPipe’s pretrained model runs in the browser using WebAssembly |
| Landmarks → direction | Smoothed displacement of the five finger bases from their neutral position |
| Direction → movement | 12 ms stability threshold (at least two distinct observations), 70–150 ms adaptive repeat interval (150 ms at turn opportunities), optional 100 ms fixed repeat interval, and collision checks. Step mode also requires 65 ms of neutral input before the next shift. Maze-specific adaptive filtering and raw/filtered directional agreement enable faster recognition while preserving a calibrated dead zone. Wall-bound commands do not consume repeats. These are controller settings, not measured camera-to-action latency. |

Maze tracking uses animation-frame polling with a fresh-video-time gate, including on browsers that expose but fail to deliver live video-frame callbacks. Optional performance metrics cannot interrupt the hand tracker. The Tracking performance panel reports local processed FPS, p95 inference time and p95 processing time from sampling to an accepted move; it does not measure physical onset or display latency.

The browser downloads model and runtime files when you enable the camera. Webcam frames are processed locally. The game has no backend or API key.

</details>

## Run locally

Clone the repository, open its root, and run:

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Camera permission requires HTTPS or localhost. Gesture mode needs internet access to download MediaPipe and the model.


For GitHub Pages hosting, set the publishing source to the root of `main` in the repository’s Pages settings.

## Robot Arms

Open **Robot Arms · Dance Stage** from the arcade title screen. Pick **Arm wave**, **Side shuffle**, or **Power bounce** and start or pause the choreography. Enable the camera to link your five fingertips to the robot with yellow strings. Moving your hand changes the robot’s pose, and curling different fingers bends its arms or legs or shifts its chest light.

Choose **Direct hand control** for a pose driven by hand position and finger curl. Both modes use motion-adaptive landmark smoothing to reduce jitter while responding to larger movements quickly.

## Robo Punch

Open **Robo Punch** and enable the camera. Touch your thumb to your index or middle fingertip, then snap that finger outward. The robot launches in the mirrored flick direction and rebounds off the fixed arena walls. Faster flicks impart more speed. **Demo flick** works without a camera.

Choose Rose Prism, Obsidian, Crimson Reactor, or Tidal Glass to change the arena artwork and impact patterns. Cube artwork stays visible over the mirrored feed in camera mode.

## Robo Punch Pro

Open **Robo Punch Pro** for a perspective-projected cube with six collision faces. Drag the stage or use its arrow-key controls to orbit. Camera flicks use the tracked finger's relative horizontal, vertical, and depth movement, and the demo cycles through six directions without a camera. Pick from four original procedural cube materials.

Both Punch modes share a **Choose your robot** picker with twelve illustrated characters. The selected outfit carries between the two modes in the same browser.

The Pro power tower climbs through green and yellow toward the red bell. Hits at 94% ring the bell, and hits of at least 99% trigger an animated neon maze across the cube. The demo cycles through four strengths, including an overdrive hit. Four additional designs include Gilded Deco, Jade Lotus, Ultraviolet Pixel, and Porcelain Storm.

## Robo Wars · Thumb Attack

Two players pick robots, tile arenas, and a move style. Clasp hands with both thumbs up to calibrate the two-hand MediaPipe tracker. A geometric pin estimate must hold for 1.2 seconds to win. Tracking loss resets the pin timer, and referee buttons resolve physical pins the webcam cannot see. The pin rule is adapted from the [World Thumb Wrestling Championships](https://www.thumbwrestling.co.uk/thumb-wrestling-rules).

To play without a camera, hold **A** (Player 1) or **L** (Player 2), or use the on-screen attack buttons. Holding an uncontested attack for 1.2 seconds wins the round. Simultaneous attacks reset the pin hold. Select **New round** to continue a best-of-three or best-of-five match, or **New match** to reset the match score. Referee awards are excluded from progression eligibility.

## Progression and performance

Player statistics and achievement-based color themes are stored in localStorage on this browser and origin. No account or API key is required. Maze progress counts completed levels; Dance records active tracked session seconds; Punch modes record camera-hit peak power; Wars records eligible completed match scores. Demo hits do not establish camera accuracy. Sequential cross-tab saves are reconciled, but simultaneous writes are not guaranteed atomic. Clearing site data removes saved progress.

The animated modes display measured animation-frame cadence, rolling p95 frame interval and the fraction of intervals exceeding 33.33 ms. Graphics quality adapts to sustained low frame rates and reduced-motion preferences. These measurements exclude long interruptions and do not establish physical-device performance or camera-to-action latency.

## Validation

Use Node.js 22 and Python 3 from the repository root:

```sh
node --test tests/*.test.mjs
npm install --no-save --package-lock=false @playwright/test@1.51.1
npx playwright install chromium firefox webkit
npx playwright test
```

On supported Linux systems, install browser dependencies with `npx playwright install --with-deps chromium firefox webkit`. The browser CI uses Ubuntu 24.04. Tests start their own local HTTP server; stop any existing server on port 8000 first.

### Steering performance acceptance

Run `node tools/steering-comparison.mjs` to compare the current controller against the previous 24 ms controller using the same deterministic synthetic landmarks (not recorded video). The test gate requires all 576 intentional shifts to be recognized without extras, zero false movements in 40 neutral/single-frame spike trials, at least a 15% reduction in median onset-to-command delay, and no increase in p95 or maximum delay. Initial result: median 100 → 80 ms; p95 150 → 150 ms; maximum 200 → 150 ms. The synthetic controller replay excludes camera acquisition, MediaPipe inference, and display latency.

Browser automation covers camera-free startup, desktop and narrow viewports, manual/demo interactions, persistence, fullscreen fallback, and simulated live-camera landmarks driving the maze and drawing the yellow tether overlay. It does not substitute for physical webcams, real mobile devices, assistive technology or held-out gesture evaluation.

See [dataset protocol](tests/DATASET.md) and [release checklist](RELEASE.md). Accuracy, latency and frame-rate targets are not claimed as achieved until measured. Webcam frames are processed locally; enabling camera downloads external model/runtime resources. The optional landmark recorder exports local files; obtain consent before collecting them.

## Browser support

The automated matrix targets Playwright Chromium, Firefox and WebKit on Linux at desktop and narrow viewport sizes. Use a modern browser with JavaScript and Canvas enabled. Camera mode additionally requires getUserMedia, WebAssembly, HTTPS or localhost, permission and network access to the model CDN. WebKit automation is not a guarantee of Safari or iOS camera compatibility. Physical browser/device support remains provisional until recorded in the release checklist.

To collect a local gesture dataset, open [the recorder](tools/record.html) from the local server and follow the [capture and annotation protocol](tests/DATASET.md). No recordings are included with this release candidate.
