# Gesture validation dataset

## Capture
1. Run `python3 -m http.server 8000` from the repository root and open http://localhost:8000/tools/record.html.
2. Obtain participant consent, enable camera, select a direction or neutral and start recording. Hold still during the 800 ms preparation; follow the prompt during the 1500 ms capture.
3. Export the JSON locally. Repeat across sessions, lighting, camera distances, frame rates and clipped-hand conditions. Keep participant identifiers pseudonymous and separate from raw data. Do not commit recordings.
4. Separate tuning and held-out participants/sessions before tuning. Collect at least 25 trials per direction and 100 neutral trials for the held-out set. Record failures and exclusions with reasons before evaluating.

## Annotation
The recorder exports `onsetType: "prompt"`. Prompt time is not movement onset. Independently review the timestamped landmark sequence (or separately consented synchronized reference footage), label actual movement onset in milliseconds relative to trial start, and document the annotation rule and uncertainty. Do not use detector outputs to select onset. Only after independent annotation set `onsetType: "annotated"`. Neutral trials retain a finite reference timestamp. Keep the original export unchanged.

Version 1 schema example (illustrative, not a usable benchmark):
```json
{"version":1,"onsetType":"annotated","trials":[{"id":"anonymous-trial-1","expected":"right","onset":800,"aspect":1.333,"frames":[{"time":0,"points":null}]}]}
```
Each frame has strictly increasing milliseconds and either null or 21 MediaPipe normalized landmarks. Include at least 180 ms stationary calibration before movement. Use unique trial IDs and labels up/down/left/right or null for neutral.

## Run
Use Node.js 22 from the repository root:
```sh
node tools/benchmark.mjs held-out.json --gate > benchmark-report.json
```
Exit code 0 indicates all implemented gates passed; exit code 1 indicates a failed gate or execution error. Retain the report, exact commit, dataset checksum, split manifest, annotation method, device and model versions.

## Interpret
Accuracy is the fraction of trials with exactly one correct post-onset command and no extra commands (or zero commands for neutral trials). Precision and recall are event-based. False activation is the fraction of neutral trials containing any command. p95 latency is nearest-rank onset-to-first-matching-command time among matched positive trials, not including missed trials. Report misses and extra commands alongside latency.

The CLI gate requires 100 positive and 100 neutral trials, all four directions, annotated onset, accuracy >=95%, neutral false activation <2%, and p95 replay latency <100 ms. The recommended balanced collection above is stricter than the CLI coverage check. Annotation provenance and participant separation require manual review; the CLI cannot authenticate them. Replay covers maze step mode only, excludes acquisition/inference/display latency and does not establish physical-device performance.
