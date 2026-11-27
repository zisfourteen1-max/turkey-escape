// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump when an obstacle or a low knife is close, slide under a high
// knife, dash when the farmer closes in, grab the nearest corn), so the frame is
// what a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 40;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** How far ahead, in seconds, the autopilot looks for danger. */
const HORIZON_PLAY = 0.55;
const HORIZON_KITCHEN = 0.6;
const HORIZON_END = 0.22;

/** The play scene's pilot keeps all its lives; the end scene's looks only a moment
 *  ahead, so it is caught out once the knives speed up, as a hurried player is.
 *  The pilot jumps late but not too late: a jump stays above a fence or hay bale
 *  for about 0.85 s while the world scrolls ~300 px/s, so it leaves when the
 *  obstacle is ~100 px out — early enough to clear it, late enough to still be
 *  up when its far edge passes. It rushes toward an obstacle instead of drifting
 *  back (drifting back stretches the jump until the turkey comes down on it),
 *  slides under head-height knives and jumps ground-skimming ones. */
function autopilot(state, horizon) {
  // A short horizon jumps late and gets caught; a long one leaves in time.
  const jumpReach = 100 * (horizon / HORIZON_PLAY);
  let actions = 0;
  let knifeHighNear = false;
  for (const knife of state.knives) {
    const closing = state.x - knife.x;
    if (closing < 0 || closing > jumpReach * 2.4) continue;
    if (knife.high) {
      knifeHighNear = true;
      if (state.grounded) actions |= 4; // slide under a head-height knife
    } else if (state.grounded) {
      actions |= 2; // jump a ground-skimming knife
    }
  }
  // The nearest solid obstacle ahead, and how far its front edge is.
  let nearGap = Infinity;
  for (const obstacle of state.obstacles) {
    if (obstacle.kind === 'puddle') continue;
    const gap = obstacle.x - (state.x + 78);
    if (gap < -20) continue; // already past the turkey
    if (gap < nearGap) nearGap = gap;
  }
  // A head-height knife beats a fence: sliding under it matters more than
  // jumping, and jumping into it grazes the turkey — so never jump while one
  // is close.
  if (!knifeHighNear && nearGap <= jumpReach && nearGap >= -20 && state.grounded) {
    actions |= 2; // jump
  }
  let nearestCorn = null;
  for (const pickup of state.pickups) {
    if (pickup.kind !== 'corn' || pickup.taken) continue;
    if (nearestCorn === null || pickup.x < nearestCorn.x) nearestCorn = pickup;
  }
  if (state.pursuit > 70 && state.stamina > 40) actions |= 8; // dash away
  // Rush toward an obstacle so the jump carries past it; only chase corn when
  // the way ahead is clear.
  const steer = nearGap < 350 ? 1
    : nearestCorn && !(actions & 2) && !(actions & 4)
      ? Math.sign(nearestCorn.x - state.x)
      : 0;
  return { steer, actions };
}

function runFor(world, seconds, horizon) {
  let events = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const { steer, actions } = autopilot(world.state, horizon);
    events = world.step(STEP, steer, actions, false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, HORIZON_PLAY);
    const over = world.state.caught || world.state.escaped;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    runFor(world, KITCHEN_SECONDS, HORIZON_KITCHEN);
    const over = world.state.caught || world.state.escaped;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  const events = runFor(world, END_LIMIT_SECONDS, HORIZON_END);
  const over = world.state.caught || world.state.escaped;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
