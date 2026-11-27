// Keyboard and mouse input for Gobble Dash.
// Arrow keys / WASD steer, Space or W or Up jumps, Down or S slides under a
// high knife, Shift dashes, H hides in a haystack, P pauses, M mutes, R restarts
// on an end screen. A mouse click jumps (or confirms on a menu screen).
export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_SLIDE = 4;
export const ACTION_DASH = 8;
export const ACTION_HIDE = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;
export const ACTION_RESTART = 128;

const KEY_ACTIONS = {
  Space: ACTION_JUMP | ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyH: ACTION_HIDE,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  const held = new Set();
  const queued = [];
  let clickQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      queued.push(action);
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    event.preventDefault();
    clickQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('touchstart', onMouseDown, { passive: false });

  return {
    /** -1, 0 or 1: which way the turkey leans (Left/Right or A/D). */
    steer() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    sliding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    dashing() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    /** Actions pressed since the last call, as one bitmask; a click counts as jump + confirm. */
    takeActions() {
      let actions = 0;
      for (let index = 0; index < queued.length; index += 1) actions |= queued[index];
      queued.length = 0;
      if (clickQueued) {
        clickQueued = false;
        actions |= ACTION_JUMP | ACTION_CONFIRM;
      }
      return actions;
    },
  };
}
