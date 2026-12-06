// Mouse and keyboard: the player's hands. Clicks walk Mara to a hotspot
// and use it there; Tab hops between hotspots; number keys hold up an
// inventory item to use on the world. Nothing here paints anything.
import { INV_SLOT_GAP, INV_SLOT_H, INV_SLOT_W, INV_X, INV_Y, VIEW_H, VIEW_W } from './config.js';
import { hotspotAt, hotspotsFor, walkToHotspot } from './world.js';
import { nextDialogueLine } from './state.js';
import { playSfx, setMuted, startAmbience } from './audio.js';

/** The inventory slot under a canvas point, or -1. */
export function inventorySlotAt(x, y) {
  if (y < INV_Y || y > INV_Y + INV_SLOT_H) return -1;
  for (let i = 0; i < 4; i += 1) {
    const sx = INV_X + i * INV_SLOT_GAP;
    if (x >= sx && x <= sx + INV_SLOT_W) return i;
  }
  return -1;
}

function toCanvas(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

/** Wire the canvas and the keyboard to a state object. `restart` rebuilds
 * the game after the win screen; `begin` is called on the first click. */
export function attachInput(canvas, state, hooks) {
  const mouse = { x: 0, y: 0 };

  function refreshHover() {
    if (state.screen !== 'play' || state.dialogue) {
      state.hover = null;
      state.hoverItem = -1;
      canvas.style.cursor = 'default';
      return;
    }
    state.hoverItem = inventorySlotAt(mouse.x, mouse.y);
    const spot = hotspotAt(state, mouse.x, mouse.y);
    state.hover = spot ? spot.id : null;
    canvas.style.cursor = spot || (state.hoverItem >= 0 && state.inventory[state.hoverItem])
      ? 'pointer'
      : 'default';
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(canvas, event);
    mouse.x = p.x;
    mouse.y = p.y;
    state.mouse = { x: p.x, y: p.y };
    refreshHover();
  });

  canvas.addEventListener('click', (event) => {
    const p = toCanvas(canvas, event);
    mouse.x = p.x;
    mouse.y = p.y;
    state.mouse = { x: p.x, y: p.y };
    startAmbience();
    if (state.screen === 'title') {
      hooks.begin();
      return;
    }
    if (state.screen === 'end') return;
    if (state.help) {
      state.help = false;
      return;
    }
    if (state.dialogue) {
      if (state.dialogue.shown < state.dialogue.text.length) {
        state.dialogue.shown = state.dialogue.text.length;
      } else {
        nextDialogueLine(state);
      }
      playSfx('click');
      return;
    }
    state.clicks += 1;
    const slot = inventorySlotAt(p.x, p.y);
    if (slot >= 0 && state.inventory[slot]) {
      const id = state.inventory[slot];
      state.selected = state.selected === id ? null : id;
      playSfx('click');
      refreshHover();
      return;
    }
    const spot = hotspotAt(state, p.x, p.y);
    if (spot) {
      playSfx('click');
      walkToHotspot(state, spot);
      return;
    }
    // Empty floor: walk there, and put the held item down.
    if (p.y < 660) {
      state.mara.targetX = Math.max(60, Math.min(VIEW_W - 60, p.x));
      state.mara.walking = true;
      state.pendingAction = null;
      state.selected = null;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      state.muted = !state.muted;
      setMuted(state.muted);
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      if (state.screen === 'play') state.help = !state.help;
      return;
    }
    if (state.screen === 'end' && (event.key === 'r' || event.key === 'R')) {
      hooks.restart();
      return;
    }
    if (state.screen !== 'play') return;
    startAmbience();
    if (event.key === 'Escape') {
      state.selected = null;
      state.help = false;
      return;
    }
    if (state.help) {
      state.help = false;
      return;
    }
    if (state.dialogue) {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (state.dialogue.shown < state.dialogue.text.length) {
          state.dialogue.shown = state.dialogue.text.length;
        } else {
          nextDialogueLine(state);
        }
      }
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const spots = hotspotsFor(state);
      if (spots.length === 0) return;
      const current = spots.findIndex((s) => s.id === state.hover);
      const next = spots[(current + 1) % spots.length];
      state.hover = next.id;
      mouse.x = next.x;
      mouse.y = next.y;
      state.mouse = { x: next.x, y: next.y };
      canvas.style.cursor = 'pointer';
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const spot = hotspotsFor(state).find((s) => s.id === state.hover);
      if (spot) {
        state.clicks += 1;
        walkToHotspot(state, spot);
      }
      return;
    }
    const digit = Number.parseInt(event.key, 10);
    if (digit >= 1 && digit <= 4) {
      const item = state.inventory[digit - 1];
      if (item) state.selected = state.selected === item ? null : item;
    }
  });
}
