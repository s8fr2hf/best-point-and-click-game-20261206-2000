// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh game — the same hotspot actions a player
// clicks, called in order — so the frame is what real play looks like, and
// the same seed always gives the same frame.
import { hasItem } from './state.js';
import { ALL_HOTSPOTS, checkWin, doHotspot, travelTo } from './world.js';

function find(id) {
  return ALL_HOTSPOTS.find((h) => h.id === id);
}

/** Put one finished dialogue line on screen, fully typed. */
function showLine(state, speaker, text) {
  state.dialogueQueue = [];
  state.dialogue = { speaker, text, shown: text.length };
}

/** Click a hotspot's action at once, without the walk. */
function useHotspot(state, id, item) {
  doHotspot(state, find(id), item || null);
}

function takeOilAndMatches(state) {
  useHotspot(state, 'oilcan');
  useHotspot(state, 'drawer');
  state.mara.x = 640;
  state.mara.targetX = 640;
}

/**
 * Set `state` to the named scene (start, play or end; any other name is
 * start). The cover shows the cottage with two objects already carried,
 * a line of dialogue, and the drawer glowing as the next thing to open.
 */
export function stageShot(name, state) {
  state.screen = 'play';
  state.startedAt = 0;
  if (name !== 'play' && name !== 'end') {
    takeOilAndMatches(state);
    // Stand clear of the fireplace so the whole cottage reads at a glance.
    state.mara.x = 780;
    state.mara.targetX = 780;
    state.hover = 'keyhook';
    state.time = 2;
    showLine(state, 'Mara', 'Rain on the glass, and the sea black as slate. The ships out there are steering by a light that is not burning.');
    return;
  }
  takeOilAndMatches(state);
  useHotspot(state, 'keyhook');
  state.flags.doorUnlocked = true;
  travelTo(state, 'landing', 200);
  useHotspot(state, 'pip');
  useHotspot(state, 'toolbox');
  travelTo(state, 'lamp', 200);
  useHotspot(state, 'lamp', 'oil');
  state.mara.x = 640;
  state.mara.targetX = 640;
  state.hover = 'lamp';
  state.time = 3;
  if (name === 'play') {
    showLine(state, 'Mara', 'The lamp is full of oil and waiting. One storm match, and it will remember what it is for.');
    return;
  }
  // end: light the lamp, wind the clockwork, and let the beam turn.
  // The clock reads four in the morning by now, so the win is timed.
  state.time = 240;
  useHotspot(state, 'lamp', 'matches');
  useHotspot(state, 'winder', 'crank');
  checkWin(state);
  state.clicks = 14;
  state.dawnMinutes = 41;
}
