import {createCameraDiagnostics, acquireCamera, assessLighting, createHandednessStabilizer, createAdaptiveCadence, createFrameGate, createControlMetrics} from './camera-quality.mjs?v=tracking-recovery-1';
import { createMazeGesturePipeline, createLandmarkFilter } from './mechanics.mjs?v=tracking-recovery-1';

export function validHand(points) {
  return Array.isArray(points) && points.length === 21 && points.every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.z === undefined || Number.isFinite(p.z)));
}

// Conservative geometry gate: never invent missing landmarks.
export function usableHand(points, aspect = 1) {
  if (!validHand(points) || !Number.isFinite(aspect) || aspect <= 0) return false;
  const inside = points.filter(p => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1).length;
  const palm = Math.hypot((points[0].x-points[9].x)*aspect, points[0].y-points[9].y);
  return inside >= 19 && [0,5,9,13,17].every(i => {
    const p=points[i]; return p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1;
  }) && palm >= .015;
}

const version = '0.10.22-rc.20250304';
const packageUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + version;
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
export function handCamera({ video, status, direction, state, mode, hand, rawHand = false, hands, atJunction, steeringState, canMove, onMetrics, createTracker }) {
  const maze = createMazeGesturePipeline();
  const {gesture, steering} = maze;
  const filter = direction ? maze.filter : createLandmarkFilter();
  const handedness = createHandednessStabilizer();
  let lighting = null, handLabel = null;

  function resetGesture() {
    gesture.reset();
    handedness.reset(); handLabel = null;
    steering.reset();
    steeringState?.(null);
    filter(null, 0);
    if (hands) hands([], performance.now());
    else hand(null);
  }

  let session = null;
  let diagnostics = createCameraDiagnostics();
  let metrics = createControlMetrics();
  let detectorPromise;
  let metricsCallbackHealthy = true;
  // Optional instrumentation must never interrupt tracking or cleanup.
  function publishMetrics(data) {
    if (!onMetrics || !metricsCallbackHealthy) return;
    try { onMetrics(data); }
    catch (error) {
      metricsCallbackHealthy = false;
      console.warn('Tracking diagnostics unavailable', error);
    }
  }
  function detector() {
    detectorPromise ??= (createTracker ? Promise.resolve().then(createTracker) : import(packageUrl + '/vision_bundle.mjs').then(async ({ FilesetResolver, HandLandmarker }) => {
      const files = await FilesetResolver.forVisionTasks(packageUrl + '/wasm');
      return HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: modelUrl },
        runningMode: 'VIDEO', numHands: hands ? 2 : 1,
      });
    })).catch(error => { detectorPromise = null; throw error; });
    return detectorPromise;
  }
  function stop(message = 'Camera off') {
    if (session) {
      session.cancelFrame?.();
      clearInterval(session.watchdog);
      session.events.abort();
      session.stream?.getTracks().forEach(track => track.stop());
      session = null;
    }
    resetGesture();
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    publishMetrics(null);
    state('off');
    status(message);
  }
  async function start() {
    if (session) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      stop('Camera needs HTTPS or localhost. Manual controls are available.');
      return;
    }
    const run = { frame: 0, stream: null, events: new AbortController() };
    session = run;
    diagnostics = createCameraDiagnostics(); metrics = createControlMetrics(); lighting = null; metricsCallbackHealthy = true;
    state('loading');
    status('Allow camera access to continue.');
    try {
      const stream = await acquireCamera(navigator.mediaDevices);
      if (session !== run) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      run.stream = stream;
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (session === run) stop('Camera disconnected. Manual controls are available.');
      });
      // Keep the preview inline and visible while mobile Safari starts playback.
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (session !== run) return;
      status('Loading hand-tracking model…');
      const tracker = await detector();
      if (session !== run) return;
      function stopInBackground() {
        if (document.hidden && session === run) {
          stop('Camera paused while away. Enable it again to resume.');
        }
      }
      document.addEventListener('visibilitychange', stopInBackground, { signal: run.events.signal });
      stopInBackground();
      if (session !== run) return;
      state('live');
      const preview = document.createElement('canvas');
      preview.width = 32; preview.height = 24;
      const ctx = preview.getContext('2d', {willReadFrequently:true});
      let lastLight = -Infinity;
      let lastSample = -Infinity;
      const cadence = createAdaptiveCadence();
      const gate = createFrameGate({toleranceMs:direction ? 5 : 0});
      let lastSeenFrame = performance.now();
      let lastMetrics = -Infinity;
      // Use the previously working animation-frame scheduler even when a
      // browser exposes requestVideoFrameCallback. A supported API does not
      // guarantee callbacks are delivered for a live MediaStream.
      // Gate on currentTime so display refreshes never reprocess one frame.
      function schedule() {
        if (session !== run) return;
        run.frame = requestAnimationFrame(tick);
        run.cancelFrame = () => cancelAnimationFrame(run.frame);
      }
      function checkStall(now) {
        if (session !== run) return;
        if (lastSeenFrame !== -Infinity && now-lastSeenFrame > 350) {
          resetGesture();
          lastSeenFrame = -Infinity;
          metrics.reset();
          publishMetrics(null);
          status('Camera frames paused. Move into view or use manual controls.');
        }
      }
      run.watchdog = setInterval(() => checkStall(performance.now()), 50);
      function tick() {
        if (session !== run) return;
        // Use a single monotonic clock for sampling, calibration and the
        // watchdog. Animation timestamps can lag the actual callback time.
        const now = performance.now();
        const sampleStarted = now;
        const frameTime = video.currentTime;
        if (video.readyState >= 2 && gate.accept(now, frameTime, cadence.interval)) {
          if (now - lastSample > 350) resetGesture();
          lastSeenFrame = now;
          diagnostics.sample(now);
          lastSample = now;
          if (ctx && now-lastLight>=500) {
            lastLight=now;
            try {ctx.drawImage(video,0,0,32,24);lighting=assessLighting(ctx.getImageData(0,0,32,24).data);} catch {lighting=null;}
          }
          const inferenceStart=performance.now();
          let detected, result;
          try { result = tracker.detectForVideo(video, now); detected = Array.isArray(result?.landmarks) ? result.landmarks : []; }
          catch { stop('Hand tracking stopped. Try enabling the camera again.'); return; }
          const inferenceMs = performance.now()-inferenceStart;
          cadence.sample(inferenceMs);
          metrics.inference(inferenceMs);
          if (onMetrics && now-lastMetrics>=500) {
            lastMetrics=now;
            publishMetrics({...diagnostics.snapshot(now),...metrics.snapshot()});
          }
          if (hands) {
            // Preserve MediaPipe's ordering here; Robo Wars already assigns player identity.
            // Filtering is only safe after identity association, so pass raw hands unchanged.
            hands(detected.filter(p => usableHand(p, video.videoWidth / video.videoHeight)), now);
            schedule();
            return;
          }
          let [points] = detected;
          if (!usableHand(points, video.videoWidth / video.videoHeight)) points = null;
          if (points) {
            const previous=handLabel;
            handLabel=handedness.update(result.handedness?.[0]?.[0]);
            if(previous!==null && handLabel!==previous){
              gesture.reset(); steering.reset(); filter(null,0); hand(null,now);
            }
          }
          else {handedness.reset();handLabel=null;}
          const rawPoints = points;
          points = rawHand ? points ?? null : filter(points ?? null, now);
          hand(points, now);
          if (!direction) status(points ? "Hand linked · move your fingers" : lighting?.quality==='low-light' ? 'Low light · improve lighting' : lighting?.quality==='overexposed' ? 'Bright light · reduce glare' : "Show one open hand to link the robot");
          else if (!points) {
            resetGesture();
            status(lighting?.quality==='low-light' ? 'Low light · improve lighting' : lighting?.quality==='overexposed' ? 'Bright light · reduce glare' : 'Show one open hand to set your center');
          } else {
            const command = steering.update(points, video.videoWidth / video.videoHeight, now, rawPoints);
            if (!steering.calibrated) {
              gesture.reset();
              steeringState?.({tracked:true,calibrated:false});
              status('Hold your hand still to calibrate steering');
              schedule();
              return;
            }
            steeringState?.({tracked:true, calibrated:true, command, x:steering.offset.x, y:steering.offset.y});
            const controlMode=mode();
            const junction=controlMode==='adaptive' && command!==null && !!atJunction?.(command);
            const blocked = command !== null && canMove?.(command) === false;
            const { phase, move } = gesture.update(command, now, controlMode, {strength:steering.strength,junction,blocked});
            const labels = {
              ready: 'Ready · slide your hand to steer',
              aim: 'Moving hand ' + command,
              tracking: 'Steering ' + command + (junction ? ' · turn available' : ''),
              blocked: 'Wall ahead · shift in another direction',
              release: 'Return your hand to center',
            };
            status(labels[phase]);
            if (move && direction(move) !== false) metrics.move(performance.now()-sampleStarted);
          }
        }
        checkStall(now);
        schedule();
      }
      schedule();
    } catch (error) {
      if (session !== run) return;
      const message = error.name === 'NotAllowedError' ? 'Camera access blocked. Manual controls are available.'
        : !run.stream ? 'Camera unavailable. Manual controls are available.'
        : 'Could not start hand tracking. Try again or use manual controls.';
      stop(message);
    }
  }
  return { start, stop, resetGesture, get active() { return session !== null; }, get diagnostics() { return {...diagnostics.snapshot(performance.now()), ...metrics.snapshot(), width:video.videoWidth, height:video.videoHeight, lighting, handedness:handLabel, active:session!==null}; } };
}
