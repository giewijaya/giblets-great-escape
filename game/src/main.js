// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over (caught or escaped).
//
// ?seed=N fixes the run. ?shot=start|play|kitchen|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_DODGE, EVENT_ESCAPED,
  EVENT_HIDE, EVENT_HIT, EVENT_OVER, EVENT_STAGE,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let jumpPressed = false;
  let dashPressed = false;
  let warned = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    warned = false;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Playing. ${LIVES} lives. Run ${1500} metres to escape.`);
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (escaped) {
      audio.escape();
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_JUMP) jumpPressed = true;
    if (actions & ACTION_DASH) dashPressed = true;
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jumpPressed: false, jumpHeld: false, dashPressed: false, hideHeld: false }, true);
      return;
    }
    const controls = {
      jumpPressed,
      jumpHeld: input.jumpHeld(),
      dashPressed,
      hideHeld: input.hideHeld(),
    };
    jumpPressed = false;
    dashPressed = false;
    const events = world.step(STEP, controls, false);
    if (events & EVENT_STAGE) {
      audio.stage();
      announce(`${world.state.stage === 2 ? 'The kitchen!' : 'The barn!'} It gets faster.`);
    }
    if (events & EVENT_CORN) audio.corn(false);
    if (events & EVENT_DODGE) {
      // A clean dodge is quiet: the farmer's grumble says enough.
    }
    if (events & EVENT_HIDE) {
      audio.hide();
      announce('Hidden in the haystack. The farmer runs past…');
    }
    if (events & EVENT_HIT) {
      audio.stumble();
      announce(world.state.lives === 1 ? 'Stumble! 1 life left.' : `Stumble! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_CAUGHT) {
      audio.warning();
      announce('The farmer grabbed you — but you wriggled free!');
    }
    if (world.state.farmerNear && !warned) {
      warned = true;
      audio.warning();
    }
    if (!world.state.farmerNear) warned = false;
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, audio.muted);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce("Giblet's Great Escape. Press Space or click to start.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
