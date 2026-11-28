// Keyboard and pointer input. Held keys give the turkey's posture (jump held,
// hide held); one-shot presses (jump, dash, start, pause, mute) are queued as
// bit flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice. Pointer: a tap jumps, a tap on the right-hand
// third dashes, and holding the lower third hides.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(target) {
  let jumpHeld = false;
  let hideHeld = false;
  let actions = 0;

  function press(action, event) {
    if (event && !event.repeat) actions |= action;
    else if (!event) actions |= action;
    if (event) event.preventDefault();
  }

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      jumpHeld = true;
      press(ACTION_JUMP, event);
    } else if (DASH_KEYS.has(event.code)) {
      press(ACTION_DASH, event);
    } else if (HIDE_KEYS.has(event.code)) {
      hideHeld = true;
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      press(ACTION_CONFIRM, event);
    } else if (PAUSE_KEYS.has(event.code)) {
      press(ACTION_PAUSE, event);
    } else if (MUTE_KEYS.has(event.code)) {
      press(ACTION_MUTE, event);
    } else {
      return;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP_KEYS.has(event.code)) jumpHeld = false;
    else if (HIDE_KEYS.has(event.code)) hideHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    jumpHeld = false;
    hideHeld = false;
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (y > 0.72) {
      hideHeld = true;
    } else if (x > 0.66) {
      actions |= ACTION_DASH;
    } else {
      jumpHeld = true;
      actions |= ACTION_JUMP;
    }
  });
  target.addEventListener('pointerup', () => {
    jumpHeld = false;
    hideHeld = false;
  });
  target.addEventListener('pointercancel', () => {
    jumpHeld = false;
    hideHeld = false;
  });

  return {
    /** True while a jump key or the pointer is held (for a higher jump). */
    jumpHeld() {
      return jumpHeld;
    },
    /** True while a hide key or the lower screen is held. */
    hideHeld() {
      return hideHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
