export const directions = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] };
export const levels = [
  { name: 'Neon Depot', width: 15, height: 11, seed: 27 },
  { name: 'Circuit Garden', width: 19, height: 13, seed: 92 },
  { name: 'Midnight Relay', width: 23, height: 17, seed: 147 },
  { name: 'Quantum Junction', width: 27, height: 19, seed: 241 },
  { name: 'Phantom Circuit', width: 31, height: 23, seed: 389 },
  { name: 'Final Singularity', width: 35, height: 25, seed: 617 },
];

export function makeMaze({ width, height, seed }) {
  const tiles = Array.from({ length: height }, () => Array(width).fill(1));
  const stack = [[1, 1]];
  tiles[1][1] = 0;
  while (stack.length) {
    const [x, y] = stack.at(-1);
    const options = Object.values(directions).filter(([dx, dy]) => tiles[y + dy * 2]?.[x + dx * 2] === 1);
    if (!options.length) {
      stack.pop();
      continue;
    }
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const [dx, dy] = options[Math.floor(seed / 2 ** 32 * options.length)];
    tiles[y + dy][x + dx] = 0;
    tiles[y + dy * 2][x + dx * 2] = 0;
    stack.push([x + dx * 2, y + dy * 2]);
  }
  return tiles;
}

export const fingertipIndices = [4, 8, 12, 16, 20];
const fingerBases = [1, 5, 9, 13, 17];

// One Euro filter: low cutoff at rest, higher cutoff during motion.
export function createLandmarkFilter({ minCutoff = 2, beta = 8, derivativeCutoff = 1 } = {}) {
  let last = null, raw = null, derivatives = null, previousTime = null;
  const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (points, now) => {
    if (!points || !Number.isFinite(now)) {
      last = raw = derivatives = previousTime = null;
      return null;
    }
    if (!last || points.length !== last.length || now <= previousTime || now - previousTime > 200) {
      raw = points.map(p => ({...p}));
      last = points.map(p => ({...p}));
      derivatives = points.map(() => ({x:0,y:0,z:0}));
      previousTime = now;
      return last;
    }
    const dt = (now - previousTime) / 1000;
    const da = alpha(derivativeCutoff, dt);
    last = points.map((point,i) => {
      const next = {...point};
      for (const axis of ['x','y','z']) {
        if (!Number.isFinite(point[axis]) || !Number.isFinite(raw[i][axis]) || !Number.isFinite(last[i][axis])) {
          derivatives[i][axis] = 0;
          continue;
        }
        const speed = (point[axis] - raw[i][axis]) / dt;
        derivatives[i][axis] += da * (speed - derivatives[i][axis]);
        const a = alpha(minCutoff + beta * Math.abs(derivatives[i][axis]), dt);
        next[axis] = last[i][axis] + a * (point[axis] - last[i][axis]);
      }
      return next;
    });
    raw = points.map(p => ({...p}));
    previousTime = now;
    return last;
  };
}

export function createHandSteering({ calibrationMs = 180, activationBase = .45, releaseRatio = .24/.45, turnRatio = 1.2, responsive = false } = {}) {
  let neutral = null;
  let previous = null;
  let neutralScale = null, fastCandidate = null, fastAt = null;
  let samples = [], noise = 0, calibrated = false, lastTime = null, strength = 0, offset = {x:0,y:0};

  function reset() {
    neutral = null;
    previous = null;
    neutralScale = null;
    fastCandidate = fastAt = null;
    samples = []; noise = 0; calibrated = false; lastTime = null; strength = 0; offset = {x:0,y:0};
  }

  function update(points, aspect, now, rawPoints) {
    strength = 0;
    if (!points || points.length !== 21 || !Number.isFinite(aspect) || aspect <= 0) {
      reset();
      return null;
    }
    const center = { x: 0, y: 0 };
    for (const index of fingerBases) {
      center.x += (1 - points[index].x) * aspect / fingerBases.length;
      center.y += points[index].y / fingerBases.length;
    }
    const palm = Math.hypot((points[0].x - points[9].x) * aspect, points[0].y - points[9].y);
    if (!Number.isFinite(palm) || palm < .015) { reset(); return null; }
    if (Number.isFinite(now)) {
      if (lastTime !== null && (now < lastTime || now - lastTime > 200)) reset();
      lastTime = now;
      if (!calibrated) {
        const first = samples[0];
        if (first && (Math.hypot(center.x-first.x,center.y-first.y) > palm*.12 || Math.abs(palm-first.palm)>first.palm*.2)) samples = [];
        samples.push({...center,palm,now});
        if (samples.length < 3 || now-samples[0].now < calibrationMs) return null;
        neutral = {x:samples.reduce((s,p)=>s+p.x,0)/samples.length,y:samples.reduce((s,p)=>s+p.y,0)/samples.length};
        neutralScale = samples.reduce((s,p)=>s+p.palm,0)/samples.length;
        noise = Math.max(...samples.map(p=>Math.hypot(p.x-neutral.x,p.y-neutral.y)/neutralScale));
        samples = []; calibrated = true;
        return null;
      }
    }
    neutral ??= center;
    neutralScale ??= palm;
    // Normalize displacement to the calibrated palm size, with bounded distance adaptation.
    const scale = Math.max(neutralScale * .5, Math.min(neutralScale * 2, palm));
    const dx = (center.x - neutral.x) / scale;
    const dy = (center.y - neutral.y) / scale;
    offset = {x:dx,y:dy};
    const activation = Math.min(.75, activationBase + 3*noise);
    const release = activation * releaseRatio;
    // The filtered direction may linger after a real return to center.
    // Raw agreement vetoes stale filtered moves, including after a return to center.
    let rawOffset = null;
    if (rawPoints) {
      let rx=0, ry=0;
      for (const index of fingerBases) {
        rx += (1-rawPoints[index].x)*aspect/fingerBases.length;
        ry += rawPoints[index].y/fingerBases.length;
      }
      rawOffset = [(rx-neutral.x)/scale, (ry-neutral.y)/scale];
    }
    function agrees(command, minimum = release) {
      if (!rawOffset) return true;
      const [sx,sy]=directions[command];
      const along=rawOffset[0]*sx+rawOffset[1]*sy;
      const across=Math.abs(rawOffset[0]*sy-rawOffset[1]*sx);
      return along>=minimum && across<=along*turnRatio;
    }
    function measure(command) {
      const [sx,sy] = directions[command];
      const filtered = dx*sx+dy*sy;
      const raw = rawOffset ? rawOffset[0]*sx+rawOffset[1]*sy : filtered;
      strength = Math.max(0,Math.min(filtered,raw));
    }
    // For decisive motion, the raw hand may nominate a direction earlier than
    // the filtered landmarks reach activation. The filtered center must
    // corroborate that direction; the gesture controller still requires a
    // second, distinct observation before moving. Small and diagonal shifts
    // retain the normal filtered threshold/hysteresis.
    if (responsive && rawOffset) {
      const [rx,ry] = rawOffset;
      const horizontal = Math.abs(rx) >= Math.abs(ry);
      const candidate = horizontal ? (rx < 0 ? 'left' : 'right') : (ry < 0 ? 'up' : 'down');
      const [sx,sy] = directions[candidate];
      const along = rx*sx + ry*sy;
      const across = Math.abs(rx*sy - ry*sx);
      const corroboration = dx*sx + dy*sy;
      if (along >= Math.max(.36, activation) && across <= along*.7 && corroboration >= release*.75 && agrees(candidate)) {
        // Do not latch the speculative direction on a single strong sample.
        if (corroboration >= activation || (fastCandidate === candidate && Number.isFinite(now) && now > fastAt)) previous = candidate;
        fastCandidate = candidate;
        fastAt = now;
        measure(candidate);
        return candidate;
      }
    }
    fastCandidate = fastAt = null;
    if (previous) {
      const [sx, sy] = directions[previous];
      const along = dx * sx + dy * sy;
      const across = Math.abs(dx * sy - dy * sx);
      if (along >= release && across < along * turnRatio && agrees(previous)) { measure(previous); return previous; }
    }
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const command = horizontal ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    previous = Math.max(Math.abs(dx), Math.abs(dy)) >= activation && agrees(command, responsive ? activation : release) ? command : null;
    if (previous) measure(previous);
    return previous;
  }

  return { update, reset, get calibrated() { return calibrated; }, get strength() { return strength; }, get offset() { return offset; } };
}

export function cameraPoint(point, videoWidth, videoHeight, boardWidth, boardHeight) {
  const scale = Math.max(boardWidth / videoWidth, boardHeight / videoHeight);
  return {
    x: (1 - point.x - .5) * videoWidth * scale + boardWidth / 2,
    y: (point.y - .5) * videoHeight * scale + boardHeight / 2,
  };
}

export function createGestureControl({ stabilityMs = 48, repeatMs = 175, releaseMs = 95 } = {}) {
  let candidate = null;
  let candidateSince = null;
  let lastMove = -Infinity;
  let lastCommand = null;
  let needsRelease = false;

  function reset() {
    candidate = null;
    candidateSince = null;
    lastMove = -Infinity;
    lastCommand = null;
    needsRelease = false;
    previousSample = null;
  }

  let previousSample = null;
  function update(command, now, mode, context = {}) {
    if (!Number.isFinite(now)) { reset(); previousSample = null; return {phase:'ready'}; }
    if (previousSample !== null && (now < previousSample || now - previousSample > 200)) reset();
    previousSample = now;
    if (command !== null && !Object.hasOwn(directions, command)) command = null;
    if (candidateSince === null || command !== candidate) {
      candidate = command;
      candidateSince = now;
    }
    if (command === null) {
      if (now - candidateSince >= releaseMs) needsRelease = false;
      return { phase: needsRelease ? 'release' : 'ready' };
    }
    if (mode === 'step' && needsRelease) return { phase: 'release' };
    if (now - candidateSince < stabilityMs) return { phase: 'aim' };
    // Blocked requests never consume a repeat interval or a single-step release.
    // The user retains control: no automatic turn, teleport, or path selection.
    if (context.blocked) return {phase:'blocked'};
    const interval = mode === 'adaptive' ? mazeRepeatInterval(context.strength, context.junction) : repeatMs;
    if (command === lastCommand && now - lastMove < interval) return { phase: 'tracking' };
    lastMove = now;
    lastCommand = command;
    needsRelease = mode === 'step';
    return { phase: needsRelease ? 'release' : 'tracking', move: command };
  }

  return { update, reset };
}

// Small shifts give precise steps; a larger shift accelerates in a straight corridor.
export function mazeRepeatInterval(strength, junction = false) {
  if (!Number.isFinite(strength)) return junction ? 150 : 100;
  const speed = Math.max(0, Math.min(1, (strength-.32)/.58));
  const interval = Math.round(150-80*speed);
  return junction ? Math.max(150,interval) : interval;
}

// A perpendicular passage presents an opportunity to turn. Brake only held
// repeats at that tile; a newly confirmed direction is not subject to braking.
export function mazeTurnAvailable(tiles,x,y,command) {
  if (!Object.hasOwn(directions,command)) return false;
  const [dx,dy]=directions[command];
  return tiles?.[y+dx]?.[x-dy]===0 || tiles?.[y-dx]?.[x+dy]===0;
}

// Maze-only tuning: faster response without changing Dance/Punch filtering.
// Both live tracking and the offline replay benchmark use this factory.
export function createMazeGesturePipeline({responsive=true} = {}) {
  return {
    filter: createLandmarkFilter({minCutoff:4, beta:18, derivativeCutoff:2}),
    steering: createHandSteering({activationBase:.32, releaseRatio:.5, turnRatio:1.05, responsive}),
    gesture: createGestureControl({stabilityMs:responsive ? 12 : 24, repeatMs:100, releaseMs:65})
  };
}
