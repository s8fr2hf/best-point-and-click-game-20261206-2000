// The Keeper's Last Light — entry point. Boots the canvas, the loop and
// the input, and stages a ?shot= scene for screenshots when one is asked.
import { VIEW_H, VIEW_W } from './config.js';
import { newGame, say } from './state.js';
import { tickWorld } from './world.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const state = newGame(seed);
state.mouse = { x: VIEW_W / 2, y: VIEW_H / 2 };

if (shot) {
  stageShot(shot, state);
}

attachInput(canvas, state, {
  begin() {
    state.screen = 'play';
    state.startedAt = state.time;
    say(state, 'Mara', 'The lamp is out. Oil, a flame, and the crank that turns it — and dawn is coming.');
  },
  restart() {
    const fresh = newGame(seed);
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    state.mouse = { x: VIEW_W / 2, y: VIEW_H / 2 };
    state.screen = 'play';
    state.startedAt = state.time;
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  state.time += dt;
  tickWorld(state, dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-testing: the state, and the actions a player can take.
window.__keeper = { state, stageShot };
