// The game's rules and state, with no drawing and no browser in it: the rounds, the tray of
// syllable tiles, the pot the player builds the word in, attempts, the round clock and the score.
// step() advances one fixed step and returns what happened as bit flags, so the caller can react
// without the kitchen knowing about screens or sound. Nothing here allocates after createKitchen
// returns, except the small arrays a new round builds.
import { ATTEMPTS_PER_ROUND, BANNER_SECONDS, DECOY_TILES, ROUNDS_PER_GAME, ROUND_SECONDS, SCORE } from './config.js';
import { WORD_BANK, decoyPool } from './words.js';
import { shuffle } from './random.js';

export const EVENT_SERVED = 1;
export const EVENT_BURNT = 2;
export const EVENT_ROUND_DONE = 4;
export const EVENT_GAME_OVER = 8;

/** A tile on the tray: its syllable text and whether it is already in the pot. */
function makeTile(text) {
  return { text, used: false };
}

export function createKitchen(random) {
  const state = {
    round: 0, // 1-based while a game runs; 0 before the first game
    score: 0,
    cooked: 0, // rounds served correctly
    attemptsLeft: ATTEMPTS_PER_ROUND,
    timeLeft: ROUND_SECONDS,
    word: null, // the current WORD_BANK entry
    tray: [], // tiles for this round, shuffled
    pot: [], // tray indices in the order the player picked them
    banner: null, // { text, kind: 'good' | 'bad', until }
    clock: 0, // seconds since the game started (drives banner expiry)
    deck: [], // shuffled word order for this game
    servedWords: [], // words cooked this game, in order
    lastPoints: 0, // points the last served word earned
    lastWord: null, // the word the last round ended on (shown at game over)
  };

  function startRound() {
    const entry = state.deck[state.round - 1];
    state.word = entry;
    const decoys = shuffle(random, decoyPool(entry.parts)).slice(0, DECOY_TILES);
    const texts = shuffle(random, entry.parts.concat(decoys));
    state.tray = texts.map(makeTile);
    state.pot = [];
    state.attemptsLeft = ATTEMPTS_PER_ROUND;
    state.timeLeft = ROUND_SECONDS;
    state.banner = null;
  }

  function reset() {
    state.deck = shuffle(random, WORD_BANK).slice(0, ROUNDS_PER_GAME);
    state.round = 1;
    state.score = 0;
    state.cooked = 0;
    state.servedWords = [];
    state.lastPoints = 0;
    state.lastWord = null;
    startRound();
  }

  function showBanner(text, kind) {
    state.banner = { text, kind, until: state.clock + BANNER_SECONDS };
  }

  /** The word the player has built so far, as one string. */
  function potWord() {
    return state.pot.map((index) => state.tray[index].text).join('');
  }

  function addTile(index) {
    const tile = state.tray[index];
    if (!tile || tile.used || state.pot.length >= state.word.parts.length + DECOY_TILES) return false;
    tile.used = true;
    state.pot.push(index);
    return true;
  }

  function removeLast() {
    const index = state.pot.pop();
    if (index === undefined) return false;
    state.tray[index].used = false;
    return true;
  }

  /** Take one tile back out of the pot by its tray index. */
  function removeTile(index) {
    const at = state.pot.indexOf(index);
    if (at === -1) return false;
    state.pot.splice(at, 1);
    state.tray[index].used = false;
    return true;
  }

  /** Advance to the next round; returns true when the game is over. */
  function nextRound() {
    state.lastWord = state.word.word;
    if (state.round >= ROUNDS_PER_GAME) return true;
    state.round += 1;
    startRound();
    return false;
  }

  function burn(reason) {
    state.attemptsLeft -= 1;
    state.pot.forEach((index) => {
      state.tray[index].used = false;
    });
    state.pot = [];
    if (state.attemptsLeft <= 0) {
      const revealed = state.word.word;
      const over = nextRound();
      showBanner(`Out of tries — it was ${revealed}!`, 'bad');
      return over ? EVENT_BURNT | EVENT_ROUND_DONE | EVENT_GAME_OVER : EVENT_BURNT | EVENT_ROUND_DONE;
    }
    showBanner(reason, 'bad');
    state.timeLeft = ROUND_SECONDS;
    return EVENT_BURNT;
  }

  /** Serve the word in the pot. Returns event flags. */
  function serve() {
    if (state.pot.length === 0) return 0;
    if (potWord() === state.word.word) {
      const points = SCORE.serve + SCORE.perAttemptLeft * state.attemptsLeft + Math.round(SCORE.perSecondLeft * state.timeLeft);
      state.score += points;
      state.lastPoints = points;
      state.cooked += 1;
      state.servedWords.push(state.word.word);
      const served = state.word.word;
      const over = nextRound();
      showBanner(`Served! ${served} — +${points} pts`, 'good');
      return over ? EVENT_SERVED | EVENT_ROUND_DONE | EVENT_GAME_OVER : EVENT_SERVED | EVENT_ROUND_DONE;
    }
    return burn(`Burnt! "${potWord()}" is not the recipe.`);
  }

  /** Advance the clock one fixed step; returns event flags (a timeout burns an attempt). */
  function step(dt) {
    state.clock += dt;
    if (state.banner && state.clock >= state.banner.until) state.banner = null;
    if (state.word === null) return 0;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return burn("Time's up — the dish burnt!");
    }
    return 0;
  }

  return { state, reset, startRound, addTile, removeLast, removeTile, serve, step, potWord };
}
