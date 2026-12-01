import test from 'node:test';
import assert from 'node:assert/strict';
import { createGestureControl, createLandmarkFilter, createHandSteering, makeMaze, levels } from '../mechanics.mjs';
import { createFlickDetector } from '../flick.mjs';
import { createThumbWar } from '../thumb-war.mjs';

const hand = (x = .5, y = .5, scale = .1) => Array.from({length:21}, (_,i) => ({x,y:y+(i===0?scale:0),z:0}));

test('landmark smoothing returns fresh input after tracking loss', () => {
  const smooth = createLandmarkFilter();
  smooth(hand(.2), 100);
  smooth(hand(.3), 116);
  assert.equal(smooth(null, 150), null);
  assert.equal(smooth(hand(.8), 166)[0].x, .8);
});

test('landmark smoothing keeps depth coordinates for punch pro', () => {
  const smooth = createLandmarkFilter();
  const sample = hand();
  sample[8].z = -.25;
  smooth(sample, 100);
  const next = hand();
  next[8].z = -.5;
  const filtered = smooth(next, 116);
  assert.equal(typeof filtered[8].z, 'number');
  assert.ok(Number.isFinite(filtered[8].z));
});

test('step gesture requires stable direction and a neutral release', () => {
  const control = createGestureControl();
  assert.equal(control.update('right', 0, 'step').move, undefined);
  assert.equal(control.update('right', 49, 'step').move, 'right');
  assert.equal(control.update('right', 250, 'step').move, undefined);
  control.update(null, 260, 'step');
  control.update(null, 356, 'step');
  assert.equal(control.update('right', 357, 'step').move, undefined);
  assert.equal(control.update('right', 406, 'step').move, 'right');
});

test('hand steering resets neutral after missing landmarks', () => {
  const steering = createHandSteering();
  steering.update(hand(.5), 1);
  assert.equal(steering.update(hand(.5), 1), null);
  assert.equal(steering.update(null, 1), null);
  assert.equal(steering.update(hand(.8), 1), null);
});

test('flick detector does not fire without arming and resets on loss', () => {
  const detect = createFlickDetector();
  assert.equal(detect(hand(), 100, 1).hit, undefined);
  assert.equal(detect(null, 110, 1).armed, false);
  assert.equal(detect(hand(), 120, 1).hit, undefined);
});

test('thumb war pauses scoring when only one hand is visible', () => {
  const tracker = createThumbWar();
  assert.equal(tracker.update([hand()], 100, 1).phase, 'missing');
  assert.equal(tracker.update([], 200, 1).winner, undefined);
});

test('seeded mazes are reproducible and have open start', () => {
  for (const level of levels) {
    const a = makeMaze(level);
    assert.deepEqual(a, makeMaze(level));
    assert.equal(a[1][1], 0);
  }
});

test('steering normalizes movement across palm sizes', () => {
  for (const scale of [.05,.1,.2]) {
    const steering = createHandSteering();
    assert.equal(steering.update(hand(.5,.5,scale),1),null);
    assert.equal(steering.update(hand(.5-scale*.2,.5,scale),1),null);
    assert.equal(steering.update(hand(.5-scale*.6,.5,scale),1),'right');
  }
});
test('invalid camera landmarks are rejected', async () => {
  const {validHand} = await import('../camera.mjs');
  assert.equal(validHand(hand()),true);
  assert.equal(validHand(hand().slice(0,20)),false);
  const bad = hand(); bad[4].x = NaN;
  assert.equal(validHand(bad),false);
});
test('camera reset does not require an active camera', async () => {
  const {handCamera} = await import('../camera.mjs');
  let cleared = false;
  const camera = handCamera({hand: p => {cleared = p === null;}});
  camera.resetGesture();
  assert.equal(cleared,true);
});

test('One Euro filter attenuates small jitter and follows fast motion', () => {
  const slow = createLandmarkFilter(), fast = createLandmarkFilter();
  slow(hand(.5),0); fast(hand(.5),0);
  const a = slow(hand(.501),16)[8].x;
  const b = fast(hand(.7),16)[8].x;
  assert.ok(a > .5 && a < .501);
  assert.ok((b-.5)/.2 > (a-.5)/.001);
});
test('filter resets after a long sampling gap', () => {
  const smooth = createLandmarkFilter();
  smooth(hand(.2),0);
  assert.equal(smooth(hand(.8),300)[0].x,.8);
});
test('a stale direction sample cannot complete a gesture', () => {
  const control = createGestureControl();
  control.update('right',0,'hold');
  assert.equal(control.update('right',300,'hold').move,undefined);
  assert.equal(control.update('right',350,'hold').move,'right');
});
test('invalid directions cannot trigger movement', () => {
  const control = createGestureControl();
  control.update('invalid',0,'hold');
  assert.equal(control.update('invalid',100,'hold').move,undefined);
});

test('timed steering waits for a stable neutral pose and recalibrates after loss', () => {
  const s = createHandSteering();
  for (const t of [0,60,120,180]) assert.equal(s.update(hand(),1,t),null);
  assert.equal(s.calibrated,true);
  assert.equal(s.update(hand(.43),1,200),'right');
  s.update(null,1,220);
  assert.equal(s.calibrated,false);
  assert.equal(s.update(hand(.43),1,240),null);
});
test('moving hand cannot finish neutral calibration', () => {
  const s = createHandSteering();
  for (let i=0;i<8;i++) assert.equal(s.update(hand(.3+i*.03),1,i*40),null);
  assert.equal(s.calibrated,false);
});
