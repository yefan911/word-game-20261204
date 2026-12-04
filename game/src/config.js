// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Rounds in one game, and seconds on the clock for each round. */
export const ROUNDS_PER_GAME = 8;
export const ROUND_SECONDS = 40;

/** Attempts (burns) allowed on one word before the round is skipped. */
export const ATTEMPTS_PER_ROUND = 3;

/** Decoys: extra syllable tiles on the tray that belong to no word this round. */
export const DECOY_TILES = 3;

/** Scoring: a served word, a bonus per attempt still unused, and a bonus per second left. */
export const SCORE = { serve: 100, perAttemptLeft: 25, perSecondLeft: 2 };

/** How long a feedback banner (Served! / Burnt!) stays on screen, in seconds. */
export const BANNER_SECONDS = 1.6;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-kitchen.best';

export const PALETTE = {
  backdrop: '#f7ead3',
  cream: '#fff8e7',
  panel: '#fffdf6',
  ink: '#3b2a1a',
  muted: '#8a6f52',
  tomato: '#d94f30',
  tomatoDark: '#b23a20',
  basil: '#2e7d4f',
  basilLight: '#7bc96f',
  butter: '#f2b705',
  pot: '#e8d9bd',
  tile: '#ffffff',
  tileUsed: '#e3d5b8',
  tileEdge: '#c9a86a',
  shadow: 'rgba(59, 42, 26, 0.18)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
