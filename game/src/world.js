// The game's rules and state, with no drawing and no browser in it: the turkey
// that runs itself right, the farmer closing in from behind, the fences, ovens
// and flying knives to dodge, the corn to grab, the haystacks to hide in, and
// the three stages from farmyard to kitchen. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld.

import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, HAYSTACK, LIVES, OBSTACLE,
  PX_PER_METRE, SPAWN, STAGES, TURKEY,
} from './config.js';
import { randomPick } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_PUDDLE = 'puddle';
export const KIND_CRATE = 'crate';
export const KIND_PITCHFORK = 'pitchfork';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_POT = 'pot';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDE = 32;
export const EVENT_CAUGHT = 64;
export const EVENT_DODGE = 128;

/** Obstacles each stage can throw at the turkey. */
const STAGE_OBSTACLES = [
  [KIND_FENCE, KIND_BALE, KIND_PUDDLE],
  [KIND_CRATE, KIND_PITCHFORK, KIND_BALE, KIND_FENCE],
  [KIND_OVEN, KIND_KNIFE, KIND_POT, KIND_CRATE],
];

const POOL_OBSTACLES = 24;
const POOL_CORN = 32;
const POOL_HAY = 4;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind) {
  const spec = OBSTACLE[kind];
  return { width: spec.width, height: spec.height };
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, width: TURKEY.width, height: TURKEY.height,
    vy: 0, onGround: true, airJumps: 1, dashTimer: 0, dashCooldown: 0, invulnerable: 0,
    stumbleTimer: 0, hiding: false, hideTimer: 0, runCycle: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL_OBSTACLES; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, scored: false });
  }
  const corns = [];
  for (let i = 0; i < POOL_CORN; i += 1) {
    corns.push({ active: false, golden: false, x: 0, y: 0, size: CORN.size, bob: 0 });
  }
  const haystacks = [];
  for (let i = 0; i < POOL_HAY; i += 1) {
    haystacks.push({ active: false, x: 0, y: FIELD.groundY - HAYSTACK.height, width: HAYSTACK.width, height: HAYSTACK.height });
  }
  const state = {
    turkey, obstacles, corns, haystacks,
    score: 0, lives: LIVES, distance: 0, stage: 0, elapsed: 0,
    farmerGap: FARMER.startGap, farmerNear: false, speed: STAGES[0].speed,
    obstacleTimer: 1.2, cornTimer: 1.0, haystackTimer: 18, dashReady: 1,
    stageBanner: 0, escaped: false, caught: false, lastDodgeAt: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY - turkey.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.airJumps = 1;
    turkey.dashTimer = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.stumbleTimer = 0;
    turkey.hiding = false;
    turkey.hideTimer = 0;
    turkey.runCycle = 0;
    for (const item of obstacles) item.active = false;
    for (const corn of corns) corn.active = false;
    for (const hay of haystacks) hay.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.stage = 0;
    state.elapsed = 0;
    state.farmerGap = FARMER.startGap;
    state.farmerNear = false;
    state.speed = STAGES[0].speed;
    state.obstacleTimer = 1.2;
    state.cornTimer = 1.0;
    state.haystackTimer = 18;
    state.dashReady = 1;
    state.stageBanner = 0;
    state.escaped = false;
    state.caught = false;
    state.lastDodgeAt = 0;
  }

  function stageFor(distance) {
    for (let i = STAGES.length - 1; i >= 0; i -= 1) {
      if (distance >= STAGES[i].from) return i;
    }
    return 0;
  }

  function freeObstacle() {
    for (const item of obstacles) if (!item.active) return item;
    return null;
  }

  function freeCorn() {
    for (const corn of corns) if (!corn.active) return corn;
    return null;
  }

  function freeHay() {
    for (const hay of haystacks) if (!hay.active) return hay;
    return null;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const kind = randomPick(random, STAGE_OBSTACLES[state.stage]);
    const size = obstacleSize(kind);
    item.active = true;
    item.kind = kind;
    item.width = size.width;
    item.height = size.height;
    item.x = FIELD.width + 60 + random() * 120;
    item.speed = kind === KIND_KNIFE ? state.speed * 1.9 : 0;
    // Flying knives come in at head height; everything else sits on the ground.
    item.y = kind === KIND_KNIFE
      ? FIELD.groundY - TURKEY.height - 58
      : FIELD.groundY - size.height;
    item.scored = false;
  }

  function spawnCorn() {
    // Corn comes in a little arc of three, or a ground row of four.
    const arc = random() < 0.55;
    const baseX = FIELD.width + 60;
    const count = arc ? 3 : 4;
    for (let i = 0; i < count; i += 1) {
      const corn = freeCorn();
      if (corn === null) return;
      corn.active = true;
      corn.golden = random() < 0.08;
      corn.x = baseX + i * 52;
      corn.y = arc
        ? FIELD.groundY - 150 + Math.abs(i - 1) * 44
        : FIELD.groundY - CORN.size - 6;
      corn.bob = random() * Math.PI * 2;
    }
  }

  function spawnHaystack() {
    const hay = freeHay();
    if (hay === null) return;
    hay.active = true;
    hay.x = FIELD.width + 80;
  }

  function obstacleInterval() {
    const t = Math.min(1, state.elapsed / 90);
    return Math.max(SPAWN.obstacleMin, SPAWN.obstacleBase - t * 0.5);
  }

  function stumble(events) {
    if (turkey.invulnerable > 0 || turkey.hiding) return events;
    turkey.stumbleTimer = 0.7;
    turkey.invulnerable = TURKEY.invulnerable;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.stumbleCost);
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `controls` carries jumpPressed, jumpHeld, dashPressed and
   * hideHeld. With `harmless` set (the title screen's backdrop) things scroll
   * but nothing touches the turkey and nothing scores.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    const nextStage = stageFor(state.distance);
    if (nextStage !== state.stage) {
      state.stage = nextStage;
      state.stageBanner = 2.2;
      events |= EVENT_STAGE;
    }
    if (state.stageBanner > 0) state.stageBanner -= dt;

    const stageSpeed = STAGES[state.stage].speed;
    const dashing = turkey.dashTimer > 0;
    let speed = stageSpeed * (dashing ? TURKEY.dashMultiplier : 1);
    if (turkey.stumbleTimer > 0) speed *= TURKEY.stumbleSlow;
    if (turkey.hiding) speed = 0;
    state.speed = speed;

    // Dash: a short burst, then a cooldown shown on the HUD.
    if (turkey.dashTimer > 0) turkey.dashTimer -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    state.dashReady = turkey.dashCooldown <= 0 ? 1 : 1 - turkey.dashCooldown / TURKEY.dashCooldown;
    if (!harmless && controls.dashPressed && turkey.dashCooldown <= 0 && !turkey.hiding) {
      turkey.dashTimer = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      state.dashReady = 0;
    }

    // Jump with variable height: letting go early cuts the rise short. One
    // extra jump in the air (a flap) clears a second obstacle close behind.
    if (!harmless && controls.jumpPressed && !turkey.hiding) {
      if (turkey.onGround) {
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.onGround = false;
      } else if (turkey.airJumps > 0) {
        turkey.airJumps -= 1;
        turkey.vy = -TURKEY.jumpVelocity * 0.88;
      }
    }
    if (!controls.jumpHeld && turkey.vy < -260) turkey.vy = -260;
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.airJumps = 1;
    }
    turkey.runCycle += (speed / 60) * dt * (turkey.onGround ? 1 : 0.2);

    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= dt;

    // Hiding: duck into a haystack while the farmer runs past.
    let nearHay = null;
    for (const hay of haystacks) {
      if (hay.active && Math.abs(hay.x + hay.width / 2 - (turkey.x + turkey.width / 2)) < hay.width / 2 + 30) nearHay = hay;
    }
    if (!harmless && nearHay !== null && controls.hideHeld && turkey.onGround && !turkey.hiding) {
      turkey.hiding = true;
      turkey.hideTimer = 1.1;
      events |= EVENT_HIDE;
    }
    if (turkey.hiding) {
      turkey.hideTimer -= dt;
      if (turkey.hideTimer <= 0) {
        turkey.hiding = false;
        turkey.invulnerable = Math.max(turkey.invulnerable, 0.8);
        state.farmerGap = FARMER.hideReset;
      }
    }

    // Distance and score tick with the run; the farmer gains on every stumble
    // and loses ground on every clean dodge and corn.
    if (!turkey.hiding) {
      const metres = (speed * dt) / PX_PER_METRE;
      state.distance += metres;
      if (!harmless) state.score += metres;
    }

    // The farmer: always closing unless the turkey earns ground.
    if (!harmless && !turkey.hiding) {
      state.farmerGap -= 2.2 * dt;
      if (state.farmerGap < 120 && !state.farmerNear) state.farmerNear = true;
      if (state.farmerGap >= 150) state.farmerNear = false;
    }
    if (!harmless && state.farmerGap <= FARMER.catchGap) {
      state.lives -= 1;
      state.farmerGap = FARMER.caughtReset;
      turkey.invulnerable = TURKEY.invulnerable;
      events |= EVENT_CAUGHT;
      if (state.lives <= 0) {
        state.caught = true;
        return events | EVENT_OVER;
      }
    }

    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      return events | EVENT_ESCAPED;
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer = obstacleInterval() * (0.8 + random() * 0.5);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer = SPAWN.cornBase + random() * SPAWN.cornJitter;
    }
    state.haystackTimer -= dt;
    if (state.haystackTimer <= 0) {
      spawnHaystack();
      state.haystackTimer = SPAWN.haystackEvery + random() * 8;
    }

    // Everything scrolls left at the run speed; knives fly faster.
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= (speed + item.speed) * dt;
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      if (harmless || turkey.hiding) continue;
      if (!item.scored && item.x + item.width < turkey.x) {
        item.scored = true;
        state.score += 5;
        state.farmerGap = Math.min(FARMER.startGap + 40, state.farmerGap + FARMER.dodgeReward);
        events |= EVENT_DODGE;
      }
      if (item.kind === KIND_PUDDLE) {
        if (overlaps(item, turkey) && turkey.onGround) {
          state.farmerGap = Math.max(0, state.farmerGap - 26 * dt);
        }
        continue;
      }
      if (overlaps(item, turkey)) {
        if (turkey.invulnerable > 0) {
          // Brushed while flashing: the obstacle is spent, no penalty.
          item.active = false;
        } else {
          const before = events;
          events = stumble(events);
          if (events !== before) item.active = false;
        }
      }
    }

    for (const corn of corns) {
      if (!corn.active) continue;
      corn.x -= speed * dt;
      corn.bob += dt * 4;
      if (corn.x + corn.size < -40) {
        corn.active = false;
        continue;
      }
      if (harmless || turkey.hiding) continue;
      const box = { x: corn.x - 6, y: corn.y - 6, width: corn.size + 12, height: corn.size + 12 };
      if (overlaps(box, turkey)) {
        corn.active = false;
        state.score += corn.golden ? CORN.goldenPoints : CORN.points;
        state.farmerGap = Math.min(FARMER.startGap + 40, state.farmerGap + FARMER.cornReward);
        events |= EVENT_CORN;
      }
    }

    for (const hay of haystacks) {
      if (!hay.active) continue;
      hay.x -= speed * dt;
      if (hay.x + hay.width < -80) hay.active = false;
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
