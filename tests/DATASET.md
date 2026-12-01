# Gesture validation dataset
Use consented recordings of landmarks, not video. Keep raw recordings local and avoid committing identifying metadata.
Version 1 JSON: {"version":1,"trials":[{"id":"anonymous-trial-1","expected":"right","onset":300,"aspect":1.333,"frames":[{"time":0,"points":null}]}]}.
Each frame has increasing milliseconds and either null or 21 MediaPipe normalized x,y,z landmarks. Include at least 180 ms of stationary calibration before the labeled onset. Label onset independently of detector output. Neutral trials use expected:null. Collect all four directions, neutral motion, different lighting, camera distances, frame rates and clipped hands. Separate tuning and held-out participants/sessions; never tune against the final test set.
Run node tools/benchmark.mjs dataset.json --gate.
The gate requires 100 positive and 100 neutral trials, all directions, 95% trial accuracy, under 2% neutral trial false activation and under 100 ms p95 onset-to-command latency. These are initial minimums, not statistical guarantees. Replay excludes camera acquisition and inference latency. Measure full end-to-end latency separately. This benchmark covers maze step mode only.
