// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh kitchen with a fixed seed, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { EVENT_GAME_OVER } from './kitchen.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The tray indices of the current word's parts, in the order they must be served. */
function correctOrder(state) {
  const order = [];
  const used = new Set();
  for (const part of state.word.parts) {
    for (let i = 0; i < state.tray.length; i += 1) {
      if (!used.has(i) && state.tray[i].text === part) {
        used.add(i);
        order.push(i);
        break;
      }
    }
  }
  return order;
}

/** Serve the current round's word correctly, tile by tile. */
function serveCorrectly(kitchen) {
  for (const index of correctOrder(kitchen.state)) kitchen.addTile(index);
  return kitchen.serve();
}

/**
 * Set `kitchen` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, kitchen) {
  kitchen.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-round: the first syllable is already in the pot, the clock has run down a little.
    const order = correctOrder(kitchen.state);
    kitchen.addTile(order[0]);
    kitchen.state.timeLeft = 27;
    kitchen.state.clock = 13;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: cook every recipe correctly, so the final screen shows a full service.
  let events = 0;
  for (let guard = 0; guard < 16 && !(events & EVENT_GAME_OVER); guard += 1) {
    events = serveCorrectly(kitchen);
  }
  return { screen: SCREEN_OVER, best: kitchen.state.score };
}
