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

export function createHandSteering({ calibrationMs = 180 } = {}) {
  let neutral = null;
  let previous = null;
  let neutralScale = null;
  let samples = [], noise = 0, calibrated = false, lastTime = null;

  function reset() {
    neutral = null;
    previous = null;
    neutralScale = null;
    samples = []; noise = 0; calibrated = false; lastTime = null;
  }

  function update(points, aspect, now) {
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
    const activation = Math.min(.75, .45 + 3*noise);
    const release = activation * (.24/.45);
    if (previous) {
      const [sx, sy] = directions[previous];
      const along = dx * sx + dy * sy;
      const across = Math.abs(dx * sy - dy * sx);
      if (along >= release && across < along * 1.2) return previous;
    }
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const command = horizontal ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    previous = Math.max(Math.abs(dx), Math.abs(dy)) >= activation ? command : null;
    return previous;
  }

  return { update, reset, get calibrated() { return calibrated; } };
}

export function cameraPoint(point, videoWidth, videoHeight, boardWidth, boardHeight) {
  const scale = Math.max(boardWidth / videoWidth, boardHeight / videoHeight);
  return {
    x: (1 - point.x - .5) * videoWidth * scale + boardWidth / 2,
    y: (point.y - .5) * videoHeight * scale + boardHeight / 2,
  };
}

export function createGestureControl() {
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
  function update(command, now, mode) {
    if (!Number.isFinite(now)) { reset(); previousSample = null; return {phase:'ready'}; }
    if (previousSample !== null && (now < previousSample || now - previousSample > 200)) reset();
    previousSample = now;
    if (command !== null && !Object.hasOwn(directions, command)) command = null;
    if (candidateSince === null || command !== candidate) {
      candidate = command;
      candidateSince = now;
    }
    if (command === null) {
      if (now - candidateSince >= 95) needsRelease = false;
      return { phase: needsRelease ? 'release' : 'ready' };
    }
    if (mode === 'step' && needsRelease) return { phase: 'release' };
    if (now - candidateSince < 48) return { phase: 'aim' };
    if (command === lastCommand && now - lastMove < 175) return { phase: 'tracking' };
    lastMove = now;
    lastCommand = command;
    needsRelease = mode === 'step';
    return { phase: needsRelease ? 'release' : 'tracking', move: command };
  }

  return { update, reset };
}
