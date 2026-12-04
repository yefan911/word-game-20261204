// Drawing only: the kitchen's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// rectangles and circles, canvas text for the HUD and the panels. The tray, pot and serve button
// are laid out from the state, so hitTest answers clicks with the same geometry it draws.
import { ATTEMPTS_PER_ROUND, FIELD, FONT, PALETTE, ROUNDS_PER_GAME, ROUND_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TILE = { width: 150, height: 96, gap: 18 };
const POT_TILE = { width: 132, height: 84, gap: 14 };
const SERVE = { width: 300, height: 64 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, size, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size, y + size * 0.1, x - size * 0.55, y - size * 0.7, x, y - size * 0.15);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 0.7, x + size, y + size * 0.1, x, y + size * 0.9);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** The tray tiles' rectangles, centred in a row. */
export function trayRects(state) {
  const n = state.tray.length;
  const total = n * TILE.width + (n - 1) * TILE.gap;
  const left = (FIELD.width - total) / 2;
  return state.tray.map((tile, i) => ({
    x: left + i * (TILE.width + TILE.gap),
    y: 408,
    width: TILE.width,
    height: TILE.height,
    index: i,
    tile,
  }));
}

/** The pot tiles' rectangles: the picked syllables, centred in the pot. */
export function potRects(state) {
  const n = Math.max(state.pot.length, 1);
  const total = n * POT_TILE.width + (n - 1) * POT_TILE.gap;
  const left = (FIELD.width - total) / 2;
  return state.pot.map((trayIndex, i) => ({
    x: left + i * (POT_TILE.width + POT_TILE.gap),
    y: 258,
    width: POT_TILE.width,
    height: POT_TILE.height,
    index: trayIndex,
  }));
}

export function serveRect() {
  return {
    x: (FIELD.width - SERVE.width) / 2,
    y: 548,
    width: SERVE.width,
    height: SERVE.height,
  };
}

/** Which clickable thing, if any, sits under a logical point: tray tile, pot tile or serve. */
export function hitTest(state, x, y) {
  for (const rect of trayRects(state)) {
    if (!rect.tile.used && x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      return { kind: 'tray', index: rect.index };
    }
  }
  for (const rect of potRects(state)) {
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      return { kind: 'pot', index: rect.index };
    }
  }
  const serve = serveRect();
  if (x >= serve.x && x <= serve.x + serve.width && y >= serve.y && y <= serve.y + serve.height) {
    return { kind: 'serve', index: -1 };
  }
  return null;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  function text(str, x, y, size, color, align = 'center', weight = '700') {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawTile(rect, label, opts) {
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 14);
    ctx.fillStyle = opts.used ? PALETTE.tileUsed : PALETTE.tile;
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = opts.hot ? PALETTE.tomato : PALETTE.tileEdge;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 14);
    ctx.stroke();
    text(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 2, opts.size ?? 34, opts.used ? PALETTE.muted : PALETTE.ink);
    if (opts.badge !== undefined) {
      ctx.font = `700 15px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(opts.badge), rect.x + 10, rect.y + 8);
    }
  }

  function drawHud(state, best) {
    text('WORD KITCHEN', 32, 34, 26, PALETTE.tomato, 'left', '800');
    text(`ROUND ${state.round} / ${ROUNDS_PER_GAME}`, FIELD.width / 2, 34, 24, PALETTE.ink);
    text(`SCORE ${state.score}`, FIELD.width - 32, 34, 24, PALETTE.ink, 'right');
    // Tries: hearts, one per attempt left.
    for (let i = 0; i < ATTEMPTS_PER_ROUND; i += 1) {
      heart(ctx, FIELD.width - 180 - i * 34, 62, 11, i < state.attemptsLeft ? PALETTE.tomato : '#d8c9ae');
    }
    text('TRIES', FIELD.width - 292, 62, 14, PALETTE.muted, 'right');
    // Round clock.
    const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
    ctx.fillStyle = '#e3d5b8';
    roundRect(ctx, 32, 82, FIELD.width - 64, 12, 6);
    ctx.fill();
    ctx.fillStyle = frac < 0.25 ? PALETTE.tomato : PALETTE.basil;
    if (frac > 0) {
      roundRect(ctx, 32, 82, (FIELD.width - 64) * frac, 12, 6);
      ctx.fill();
    }
    text(`${Math.ceil(state.timeLeft)}s`, FIELD.width - 32, 62, 20, frac < 0.25 ? PALETTE.tomato : PALETTE.ink, 'right');
    if (best > 0) text(`BEST ${best}`, 32, 62, 15, PALETTE.muted, 'left');
  }

  function drawRecipe(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 140, 116, FIELD.width - 280, 104, 18);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.tileEdge;
    ctx.stroke();
    text(`RECIPE ${state.round} — cook a ${state.word.parts.length}-syllable word`, FIELD.width / 2, 146, 18, PALETTE.tomato, 'center', '800');
    text(`“${state.word.clue}”`, FIELD.width / 2, 184, 30, PALETTE.ink);
  }

  function drawPot(state) {
    text('THE POT — click a tile to take it back', FIELD.width / 2, 238, 16, PALETTE.muted);
    ctx.fillStyle = PALETTE.pot;
    roundRect(ctx, 140, 248, FIELD.width - 280, 104, 18);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.tileEdge;
    ctx.stroke();
    if (state.pot.length === 0) {
      text('pick syllables from the tray below', FIELD.width / 2, 300, 20, PALETTE.muted, 'center', '400');
    } else {
      for (const rect of potRects(state)) {
        drawTile(rect, state.tray[rect.index].text, { size: 32 });
      }
    }
  }

  function drawTray(state) {
    text('THE TRAY — click a tile, or press its number', FIELD.width / 2, 388, 16, PALETTE.muted);
    for (const rect of trayRects(state)) {
      drawTile(rect, rect.tile.text, { used: rect.tile.used, badge: rect.index + 1, size: 34 });
    }
  }

  function drawServe(state) {
    const rect = serveRect();
    const enabled = state.pot.length > 0;
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 32);
    ctx.fillStyle = enabled ? PALETTE.tomato : '#cbb693';
    ctx.fill();
    ctx.restore();
    text('SERVE', rect.x + rect.width / 2, rect.y + rect.height / 2, 28, '#fff8e7');
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const good = state.banner.kind === 'good';
    ctx.font = `800 30px ${FONT}`;
    const width = ctx.measureText(state.banner.text).width + 56;
    const x = (FIELD.width - width) / 2;
    ctx.fillStyle = good ? PALETTE.basil : PALETTE.tomatoDark;
    roundRect(ctx, x, 330, width, 56, 28);
    ctx.fill();
    text(state.banner.text, FIELD.width / 2, 359, 30, '#fff8e7');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('WORD KITCHEN', FIELD.width / 2, 92, 64, PALETTE.tomato, 'center', '800');
    text('SYLLABLE CHEF', FIELD.width / 2, 146, 30, PALETTE.ink, 'center', '800');
    // How-to-play panel: the rules, the controls and the twist, all on screen.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 190, 186, FIELD.width - 380, 330, 20);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.tileEdge;
    ctx.stroke();
    text('HOW TO PLAY', FIELD.width / 2, 222, 22, PALETTE.tomato, 'center', '800');
    const lines = [
      ['THE TWIST — no letters here. You cook with SYLLABLES.', PALETTE.tomato, '800'],
      ['Read the recipe clue, then snap syllable tiles into the pot', PALETTE.ink, '400'],
      ['in the right order to cook the word it describes.', PALETTE.ink, '400'],
      ['Decoy syllables sizzle: a wrong serve burns one of 3 tries.', PALETTE.ink, '400'],
      ['Cook all 8 recipes. Fast serves and spare tries earn more.', PALETTE.ink, '400'],
      ['Click tiles or press 1–6 · Enter serves · Backspace takes back', PALETTE.muted, '700'],
      ['P pauses · R restarts a round', PALETTE.muted, '700'],
    ];
    lines.forEach(([line, color, weight], i) => {
      text(line, FIELD.width / 2, 262 + i * 32, i === 0 ? 21 : 19, color, 'center', weight);
    });
    text('Press SPACE or click to start cooking', FIELD.width / 2, 566, 26, PALETTE.basil, 'center', '800');
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, 612, 20, PALETTE.muted);
    // A sample tray, so the title already shows the wordplay.
    const sample = ['SUN', 'FLOW', 'ER'];
    sample.forEach((label, i) => {
      drawTile({ x: 490 + i * 164, y: 636, width: 150, height: 66 }, label, { size: 28 });
    });
  }

  function drawPlay(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawHud(state, best);
    drawRecipe(state);
    drawPot(state);
    drawTray(state);
    drawServe(state);
    drawBanner(state);
    text('P pause · R restart · Backspace takes back', FIELD.width / 2, 668, 15, PALETTE.muted, 'center', '400');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(59, 42, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 330, 56, '#fff8e7', 'center', '800');
    text('Press P or click to keep cooking', FIELD.width / 2, 396, 24, '#fff8e7');
  }

  function drawOver(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('SERVICE OVER!', FIELD.width / 2, 110, 56, PALETTE.tomato, 'center', '800');
    text(`You cooked ${state.cooked} of ${ROUNDS_PER_GAME} recipes`, FIELD.width / 2, 168, 26, PALETTE.ink);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 390, 206, FIELD.width - 780, 150, 20);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.tileEdge;
    ctx.stroke();
    text('FINAL SCORE', FIELD.width / 2, 244, 20, PALETTE.muted, 'center', '800');
    text(String(state.score), FIELD.width / 2, 306, 56, PALETTE.ink, 'center', '800');
    if (state.score >= best && state.score > 0) text('★ New best! ★', FIELD.width / 2, 392, 24, PALETTE.basil, 'center', '800');
    else if (best > 0) text(`Best: ${best}`, FIELD.width / 2, 392, 22, PALETTE.muted);
    if (state.servedWords.length > 0) {
      text('On the menu tonight:', FIELD.width / 2, 446, 20, PALETTE.muted, 'center', '800');
      text(state.servedWords.join('  ·  '), FIELD.width / 2, 482, 24, PALETTE.ink);
    }
    text('Press SPACE or click to cook again', FIELD.width / 2, 566, 26, PALETTE.basil, 'center', '800');
  }

  return {
    draw(state, screen, best) {
      ctx.save();
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      ctx.scale(scale, scale);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PLAY) drawPlay(state, best);
      else if (screen === SCREEN_PAUSED) {
        drawPlay(state, best);
        drawPaused();
      } else drawOver(state, best);
      ctx.restore();
    },
  };
}
