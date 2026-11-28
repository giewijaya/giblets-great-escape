// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a simple
// autopilot — jump the ground obstacles, stay low under the flying knives,
// dash when the farmer closes in, hide when a haystack is near — so each frame
// is what a real game looks like, and the same seed always gives the same frame.

import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;

/** How far ahead, in seconds, the autopilot looks for trouble. */
const LOOKAHEAD = 0.55;

function controlsFor(state) {
  const turkey = state.turkey;
  const controls = { jumpPressed: false, jumpHeld: false, dashPressed: false, hideHeld: false };
  // The nearest ground obstacle ahead of the turkey.
  let threat = null;
  for (const item of state.obstacles) {
    if (!item.active || item.kind === 'knife' || item.kind === 'puddle') continue;
    if (item.x + item.width < turkey.x) continue;
    if (threat === null || item.x < threat.x) threat = item;
  }
  const gap = threat === null ? Infinity : threat.x - (turkey.x + turkey.width);
  // A flying knife near the turkey means hold the jump: landing into one hurts
  // more than the fence does, unless the fence is already underfoot.
  let knifeNear = false;
  for (const item of state.obstacles) {
    if (!item.active || item.kind !== 'knife') continue;
    if (item.x + item.width > turkey.x - 40 && item.x < turkey.x + 320) knifeNear = true;
  }
  // Jump late, not early: with a ~0.95 s hang time the turkey must still be
  // rising when the obstacle slides under it, so it jumps at about 75 px.
  if (threat !== null && turkey.onGround && gap < 75 && gap > -20 && (!knifeNear || gap < 60)) {
    controls.jumpPressed = true;
  }
  // Flap again mid-air when the next obstacle is already underfoot.
  if (threat !== null && !turkey.onGround && turkey.airJumps > 0 && gap < 110 && gap > -20) {
    controls.jumpPressed = true;
  }
  // Hold the jump through the whole arc: letting go early cuts the rise short.
  // (Held from the very step the jump starts, or the first step cuts it.)
  if (!turkey.onGround || controls.jumpPressed) controls.jumpHeld = true;
  // Dash when the farmer is breathing down the turkey's neck.
  if (state.farmerGap < 90 && state.dashReady >= 1) controls.dashPressed = true;
  // Hide when a haystack is right there and the farmer is close.
  for (const hay of state.haystacks) {
    if (!hay.active) continue;
    const centre = hay.x + hay.width / 2;
    if (Math.abs(centre - (turkey.x + turkey.width / 2)) < 60 && state.farmerGap < 150) {
      controls.hideHeld = true;
    }
  }
  return controls;
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = world.step(STEP, pilot ? controlsFor(world.state) : { jumpPressed: false, jumpHeld: false, dashPressed: false, hideHeld: false }, false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Any unknown name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    // Play until the kitchen stage, then a little further in.
    let guard = 0;
    while (world.state.stage < 2 && guard < 40000) {
      const events = world.step(STEP, controlsFor(world.state), false);
      guard += 1;
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    }
    runFor(world, 6, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'end') {
    // A full winning run: the escaped screen.
    const events = runFor(world, END_LIMIT_SECONDS, true);
    void events;
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { jumpPressed: false, jumpHeld: false, dashPressed: false, hideHeld: false }, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
