// Keyboard and mouse input, with no game rules in it: it queues what the player did (keys
// pressed, clicks in logical playfield coordinates) and the caller drains the queue each frame.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BACKSPACE = 4;
export const ACTION_SERVE = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas) {
  const actions = { bits: 0 };
  const keys = [];
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions.bits |= ACTION_CONFIRM;
      if (key === 'Enter') actions.bits |= ACTION_SERVE;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') actions.bits |= ACTION_PAUSE;
    else if (key === 'Backspace') {
      actions.bits |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (key === 'r' || key === 'R') actions.bits |= ACTION_RESTART;
    else if (/^[1-9]$/.test(key)) keys.push(Number.parseInt(key, 10) - 1);
  }

  function onClick(event) {
    clicks.push(toLogical(event));
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);

  return {
    /** Drain this frame's action bits (each bit is reported once). */
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
    /** Drain this frame's tray-number keys (0-based tile indices). */
    takeKeys() {
      return keys.splice(0, keys.length);
    },
    /** Drain this frame's clicks, in logical playfield coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
