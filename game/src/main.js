// Boot and the one loop: input is read every frame, the kitchen advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the dealt words and tray order. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createKitchen, EVENT_GAME_OVER } from './kitchen.js';
import { ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_SERVE, createInput } from './input.js';
import { createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const kitchen = createKitchen(createRandom(seed));
const renderer = createRenderer(canvas);

// Read-only handle for automated checks (the play-test clicks tiles by their tray position).
window.__wordKitchen = kitchen;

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
  const scene = stageShot(name, kitchen);
  let painted = 0;
  function paint() {
    renderer.draw(kitchen.state, scene.screen, scene.best);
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

  // Screen readers (and anyone watching the page's text) hear the screen changes and each serve.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    kitchen.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Recipe 1: ${kitchen.state.word.clue}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (kitchen.state.score > best) {
      best = kitchen.state.score;
      saveBest(best);
    }
    announce(`Service over. Score ${kitchen.state.score}. Cooked ${kitchen.state.cooked} of 8 recipes. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const clicks = input.takeClicks();
    if ((actions & ACTION_CONFIRM || clicks.length > 0) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM) || clicks.length > 0)) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_RESTART) {
      kitchen.reset();
      announce(`Round restarted. Recipe 1: ${kitchen.state.word.clue}.`);
      return;
    }
    if (actions & ACTION_BACKSPACE) kitchen.removeLast();
    if (actions & ACTION_SERVE) {
      const events = kitchen.serve();
      if (events & EVENT_GAME_OVER) endGame();
      else if (events) announce(kitchen.state.banner ? kitchen.state.banner.text : '');
    }
    for (const index of input.takeKeys()) {
      if (index < kitchen.state.tray.length) kitchen.addTile(index);
    }
    for (const click of clicks) {
      const hit = hitTest(kitchen.state, click.x, click.y);
      if (!hit) continue;
      if (hit.kind === 'tray') kitchen.addTile(hit.index);
      else if (hit.kind === 'pot') kitchen.removeTile(hit.index);
      else if (hit.kind === 'serve') {
        const events = kitchen.serve();
        if (events & EVENT_GAME_OVER) endGame();
        else if (events) announce(kitchen.state.banner ? kitchen.state.banner.text : '');
      }
    }
  }

  function step() {
    const events = kitchen.step(STEP);
    if (events & EVENT_GAME_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(kitchen.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Word Kitchen. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
