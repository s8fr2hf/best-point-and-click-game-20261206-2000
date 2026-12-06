// The game's state: where Mara is, what she carries, what she has done,
// and what is being said. Nothing here touches the canvas; render.js reads
// this, world.js changes it.
import { DAWN_START_MINUTES } from './config.js';

/** A fresh game. `seed` only steadies the painted brush strokes. */
export function newGame(seed = 1) {
  return {
    seed,
    screen: 'title', // 'title' | 'play' | 'end'
    scene: 'cottage',
    // Mara's walk: x is where she stands, targetX where she is headed, and
    // pendingAction runs the moment she arrives.
    mara: { x: 640, targetX: 640, walking: false, bob: 0 },
    pendingAction: null,
    inventory: [],
    selected: null, // the id of the inventory item held up to use, or null
    flags: {
      drawerOpen: false,
      doorUnlocked: false,
      lampOiled: false,
      lampLit: false,
      lanternLit: false,
      wound: false,
      metPip: false,
      readLogbook: false,
      won: false,
    },
    dialogue: null, // { speaker, text, shown } while a line is on screen
    dialogueQueue: [],
    hover: null, // id of the hotspot under the mouse, or null
    hoverItem: -1, // index of the inventory slot under the mouse, or -1
    dawnMinutes: DAWN_START_MINUTES,
    dawnAccum: 0,
    clicks: 0,
    startedAt: 0, // performance.now() of the first click past the title
    finishedAt: 0,
    elapsedMs: 0,
    muted: false,
    help: false,
    // A one-line toast above the inventory strip ("The drawer is locked.").
    toast: '',
    toastUntil: 0,
    time: 0, // seconds since the page loaded; drives pulsing and the beam
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function takeItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function dropItem(state, id) {
  state.inventory = state.inventory.filter((held) => held !== id);
  if (state.selected === id) state.selected = null;
}

/** Show a line of dialogue, spoken by `speaker`. */
export function say(state, speaker, text) {
  state.dialogueQueue.push({ speaker, text });
  if (!state.dialogue) nextDialogueLine(state);
}

export function nextDialogueLine(state) {
  const line = state.dialogueQueue.shift();
  state.dialogue = line ? { speaker: line.speaker, text: line.text, shown: 0 } : null;
}

/** Advance the typewriter; returns true once the line is fully shown. */
export function advanceDialogue(state, dt) {
  const line = state.dialogue;
  if (!line) return true;
  line.shown = Math.min(line.text.length, line.shown + dt * 46);
  return line.shown >= line.text.length;
}

export function dialogueDone(state) {
  return !state.dialogue;
}

/** A short note above the inventory strip, fading after a few seconds. */
export function toast(state, text, now) {
  state.toast = text;
  state.toastUntil = now + 3.5;
}
