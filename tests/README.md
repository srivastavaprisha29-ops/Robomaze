# Gesture reliability regression tests

Run the built-in test suite with Node.js 20 or later:

```sh
node --test tests/*.test.mjs
```

The suite covers landmark smoothing (including depth), gesture debounce and release behavior, steering reset, flick state reset, thumb-war missing-hand behavior, and seeded maze determinism.

The camera uses the animation frame timestamp for MediaPipe inference and clears stale gesture/pin state when frames stop for over 350 ms. This prevents a frozen stream from continuing to hold a movement or pin.

## Still to validate manually

- Camera permissions and reconnect behavior in Chrome, Firefox and Safari
- Single-hand and two-hand play under varied lighting, distance and FPS
- Real hardware latency and held-out gesture classification accuracy
- Thumb identity continuity through hand crossings and occlusion

These changes do not establish the proposed 95% accuracy or 100 ms latency targets. No camera hardware was available for end-to-end validation.
