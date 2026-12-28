# Physical verification record

Date: 2026-12-03
Release candidate reference: b6c566e6045dd6670514931061329bde1e7d22dd (last verified CI head; physical test checkout not independently confirmed).

## User-reported results

| Check | Result |
|---|---|
| RoboMaze | Passed |
| Robo Dance | Passed |
| Robo Punch | Passed |
| Robo Punch Pro | Passed |
| Robo Wars | Passed |
| Camera lifecycle | Passed |
| Performance | Passed (qualitative) |

These results were supplied by the user. Device, browser, exact checkout, FPS, latency, trial counts and raw observations were not supplied. This record is not an independent hardware audit or quantitative benchmark.

## Automated evidence
- [Gesture validation: 80 passed](https://github.com/srivastavaprisha29-ops/Robomaze/actions/runs/47097861362)
- [Browser validation: 54 passed](https://github.com/srivastavaprisha29-ops/Robomaze/actions/runs/47097861261)

## Outstanding
Held-out annotated gesture dataset, quantitative performance measurements, final-head CI, production deployment and release decision.


## Maze steering candidate — physical verification still pending

Synthetic controller replay: `node tools/steering-comparison.mjs` (576 intentional shifts, 40 neutral/spike cases). Compare the previous and responsive controllers on identical generated landmarks. Median 100 → 80 ms; p95 150 → 150 ms; max 200 → 150 ms. All synthetic intentional shifts recognized; no neutral/spike false activations. This is not webcam performance.

For a physical verification on the deployed build:

1. Record exact deployed commit, browser version, camera/device, room lighting, and resolution. Open the hand tracker and expand **Tracking performance**. Calibrate with a relaxed open hand.
2. Test 20 shifts in each cardinal direction with both small and large displacement, 20 seconds of neutral hand jitter, 20 turns, 20 center returns, and five tracking interruptions. Record missed/wrong/extra moves, unintentional moves, and processed FPS/inference p95. Repeat on the previous build under comparable conditions if possible.
3. Record motion onset and on-screen robot movement together using an external 60 FPS or faster camera, review the frames and calculate onset-to-presentation latency (quantized to video frame interval). Log p50/p95 and misses separately; do not use the internal sample-to-move metric as a substitute.
4. Acceptance target: at least 95% correct intentional gestures, no extra moves after neutral or hand loss in the tested set, and p95 physical latency under 100 ms (or documented improvement if 100 ms is not achieved). No physical result is claimed until these observations are available.

### Camera recovery regression

The browser suite simulates a live camera with non-delivering video-frame callbacks. On each browser engine it requires visible yellow tether pixels, calibration, a legal maze move, clearing on lost or stalled frames, recovery when frames resume, and continued tracking even if optional diagnostic elements are absent. This verifies wiring and rendering with synthetic landmarks, not real camera permission, actual model detection, physical latency, or Safari device compatibility.
