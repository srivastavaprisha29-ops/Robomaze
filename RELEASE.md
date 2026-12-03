# Release candidate checklist

Record the exact commit, workflow links, test date and environment for every result. Do not mark a target passed without evidence.

## Software gate
- [ ] Gesture validation and Browser validation pass on the same final PR head.
- [ ] Review remaining confirmed defects and verify fixes with regression tests.
- [ ] Verify all five modes without camera, login or API key.
- [ ] Verify keyboard/touch controls, fullscreen exit, persistence and reduced-motion behavior.
- [ ] Review keyboard focus, contrast and assistive-technology limitations.
- [ ] Verify public GitHub Pages deployment after merge.
- [ ] Publish version tag and release notes only after appropriate gates pass.

## Physical-device protocol
Record OS, browser version, device, camera resolution, observed inference FPS, display refresh rate, lighting, distance and mode. Test camera permission denied, granted, revoked, tracking loss and recovery. Include desktop and mobile devices where available. Exercise all four maze directions, neutral movement, dance poses, punch flicks and two-player tracking. Do not treat synthetic inputs as physical observations.

For each animated mode, run at least three 60-second sessions per device after warm-up. Record FPS, p95 interval, slow-frame rate and graphics quality; note interruptions separately. Target 60 FPS on a suitable 60 Hz device; report actual results and device limitations. The current monitor excludes intervals above 250 ms.

For maze gesture accuracy, use the held-out protocol in tests/DATASET.md. Target >=95% trial accuracy, <2% neutral false activation and <100 ms p95 replay latency. Measure camera-to-visible-action latency separately using independently timestamped physical movement and display response; replay excludes camera acquisition and inference. Do not claim these targets for Punch, Dance or Wars without mode-specific labeled evaluation.

## Known limitations
- Camera model downloads require internet access.
- Two-hand pin estimation is geometric, not proof of physical contact.
- Sequential storage reconciliation is not atomic across concurrent tabs.
- Automated browser tests are not accessibility certification.
- No held-out physical dataset or device benchmark is supplied by this checklist.
