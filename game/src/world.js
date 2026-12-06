// The world of The Keeper's Last Light: its three scenes, every hotspot,
// what each one says, and the little chain of puzzles that relights the
// lamp. Mara walks to a hotspot first, then the action happens — walking
// and using answer at once, the way a point-and-click should feel.
import { FLOOR_Y, ITEMS, WALK_SPEED } from './config.js';
import { dropItem, hasItem, nextDialogueLine, say, takeItem, toast } from './state.js';
import { playSfx } from './audio.js';

// ---------------------------------------------------------------------------
// Hotspots
// ---------------------------------------------------------------------------
// A hotspot is { id, scene, x, y, r, standX, label, look, act, use }:
//  - label: the verb phrase the cursor shows ("Take the oil can").
//  - look: what Mara says when the player clicks it with empty hands and
//    it is only worth looking at (null when `act` covers the click).
//  - act: what happens on a plain click (take, talk, travel, open).
//  - use: what happens when an inventory item is held up to it; returns
//    true when the item applied, so the click is spent.
//  - available: when false the hotspot is gone (its item already taken).
// Mara walks to standX before act or use runs.

function hotspot(def) {
  return { available: () => true, look: null, act: null, use: null, ...def };
}

const COTTAGE = [
  hotspot({
    id: 'window', scene: 'cottage', x: 170, y: 205, r: 95, standX: 210,
    label: 'Look out of the window',
    look: (s) => say(s, 'Mara', 'Rain hammering the glass, and the sea black as slate. The ships out there are steering by a light that is not burning.'),
  }),
  hotspot({
    id: 'portrait', scene: 'cottage', x: 620, y: 150, r: 80, standX: 620,
    label: 'Look at the portrait',
    look: (s) => say(s, 'Mara', 'Grandfather, forty years a keeper. His painted hand rests on the key hook by the door, as if he is still pointing at it.'),
  }),
  hotspot({
    id: 'oilcan', scene: 'cottage', x: 965, y: 295, r: 70, standX: 940,
    label: 'Take the oil can',
    available: (s) => !hasItem(s, 'oil'),
    act: (s) => {
      takeItem(s, 'oil');
      playSfx('pickup');
      say(s, 'Mara', 'The oil can. Heavy, half full — enough for one good burn, if I am careful with it.');
    },
  }),
  hotspot({
    id: 'drawer', scene: 'cottage', x: 430, y: 465, r: 75, standX: 460,
    label: 'Open the desk drawer',
    available: (s) => !hasItem(s, 'matches'),
    act: (s) => {
      s.flags.drawerOpen = true;
      takeItem(s, 'matches');
      playSfx('pickup');
      say(s, 'Mara', 'The drawer sticks, then gives. A box of long storm matches — the kind that light even in this wind.');
    },
  }),
  hotspot({
    id: 'keyhook', scene: 'cottage', x: 1105, y: 300, r: 55, standX: 1060,
    label: 'Take the brass key',
    available: (s) => !hasItem(s, 'key'),
    act: (s) => {
      takeItem(s, 'key');
      playSfx('pickup');
      say(s, 'Mara', 'The brass key, warm from the hook. It opens the stair door — it has opened it every night for forty years.');
    },
  }),
  hotspot({
    id: 'fireplace', scene: 'cottage', x: 640, y: 505, r: 90, standX: 640,
    label: 'Look at the fireplace',
    look: (s) => say(s, 'Mara', 'Cold ashes. I let the fire die at noon — the lamp is the only fire that matters tonight.'),
  }),
  hotspot({
    id: 'door', scene: 'cottage', x: 1150, y: 430, r: 95, standX: 1080,
    label: 'The stair door',
    act: (s) => {
      if (!s.flags.doorUnlocked) {
        if (hasItem(s, 'key')) {
          s.flags.doorUnlocked = true;
          playSfx('unlock');
          say(s, 'Mara', 'The key turns like it remembers the way. Up the stairs, then — the lamp room.');
          setTimeout(() => travelTo(s, 'landing', 200), 900);
        } else {
          playSfx('deny');
          say(s, 'Mara', 'Locked. The stair door only ever opens for the brass key on the hook.');
        }
        return;
      }
      travelTo(s, 'landing', 200);
    },
    use: (s, item) => {
      if (item === 'key' && !s.flags.doorUnlocked) {
        s.flags.doorUnlocked = true;
        playSfx('unlock');
        say(s, 'Mara', 'The key turns like it remembers the way. Up the stairs, then — the lamp room.');
        setTimeout(() => travelTo(s, 'landing', 200), 900);
        return true;
      }
      return false;
    },
  }),
];

const LANDING = [
  hotspot({
    id: 'pip', scene: 'landing', x: 480, y: 465, r: 85, standX: 560,
    label: 'Talk to Pip the cat',
    act: (s) => {
      playSfx('meow');
      if (!s.flags.metPip) {
        s.flags.metPip = true;
        say(s, 'Pip', 'Mrrp. (Pip has kept this landing for nine winters, and she has opinions about the dark.)');
        say(s, 'Mara', 'Yes, I know, the light is out. I am going to fix it, you old tyrant.');
      } else if (s.flags.lampLit) {
        say(s, 'Pip', 'Mrrp! (Pip has already forgiven you. The light is back, and so is her warm spot by the lamp.)');
      } else if (hasItem(s, 'oil')) {
        say(s, 'Pip', 'Mrrp. (Pip sniffs the oil can, unimpressed. Oil is not dinner, and she would like that noted.)');
      } else {
        say(s, 'Pip', 'Mrrp. (Pip blinks slowly. Translation: hurry up, the mice can see in the dark and she cannot.)');
      }
    },
  }),
  hotspot({
    id: 'toolbox', scene: 'landing', x: 865, y: 505, r: 70, standX: 840,
    label: 'Open the toolbox',
    available: (s) => !hasItem(s, 'crank'),
    act: (s) => {
      takeItem(s, 'crank');
      playSfx('pickup');
      say(s, 'Mara', 'The crank handle for the clockwork winder — heavy iron, cold as the stairs. The lamp turns on clockwork, not on wishes.');
    },
  }),
  hotspot({
    id: 'lantern', scene: 'landing', x: 210, y: 300, r: 60, standX: 250,
    label: 'The landing lantern',
    act: (s) => {
      if (s.flags.lanternLit) {
        say(s, 'Mara', 'The little lantern burns steady. Pip is already asleep in its light.');
      } else {
        say(s, 'Mara', 'The landing lantern, dark. A match would wake it — and the stairs are treacherous in the dark.');
      }
    },
    use: (s, item) => {
      if (item === 'matches' && !s.flags.lanternLit) {
        s.flags.lanternLit = true;
        playSfx('strike');
        say(s, 'Mara', 'The match catches, and the little lantern wakes. The stairs look less like a cliff edge now.');
        return true;
      }
      return false;
    },
  }),
  hotspot({
    id: 'stairsUp', scene: 'landing', x: 1140, y: 420, r: 95, standX: 1080,
    label: 'Climb to the lamp room',
    act: (s) => travelTo(s, 'lamp', 200),
  }),
  hotspot({
    id: 'stairsDown', scene: 'landing', x: 130, y: 450, r: 85, standX: 180,
    label: 'Go back down to the cottage',
    act: (s) => travelTo(s, 'cottage', 1080),
  }),
];

const LAMP = [
  hotspot({
    id: 'lamp', scene: 'lamp', x: 640, y: 290, r: 135, standX: 640,
    label: 'The great lamp',
    act: (s) => {
      if (s.flags.lampLit) {
        say(s, 'Mara', 'The lamp burns, gold and steady. All it needs now is the clockwork, to turn its eye across the sea.');
      } else if (s.flags.lampOiled) {
        say(s, 'Mara', 'The lamp is full of oil and waiting. One storm match, and it will remember what it is for.');
      } else {
        say(s, 'Mara', 'The great lamp, dark and dry as a bone. It needs oil first — then a flame.');
      }
    },
    use: (s, item) => {
      if (item === 'oil' && !s.flags.lampOiled) {
        s.flags.lampOiled = true;
        dropItem(s, 'oil');
        playSfx('pickup');
        say(s, 'Mara', 'Oil glugs into the reservoir. The wick drinks it up, darkening. Now — a flame.');
        return true;
      }
      if (item === 'matches' && s.flags.lampOiled && !s.flags.lampLit) {
        s.flags.lampLit = true;
        dropItem(s, 'matches');
        playSfx('strike');
        say(s, 'Mara', 'The match flares — and the lamp catches with a soft whoomph. Light floods the glass. Oh, there you are.');
        checkWin(s);
        return true;
      }
      if (item === 'matches' && !s.flags.lampOiled) {
        say(s, 'Mara', 'No use striking a match for a dry lamp. Oil first, then flame — the logbook says so, and the logbook is right.');
        return true;
      }
      return false;
    },
  }),
  hotspot({
    id: 'winder', scene: 'lamp', x: 995, y: 465, r: 85, standX: 950,
    label: 'The clockwork winder',
    act: (s) => {
      if (s.flags.wound) {
        say(s, 'Mara', 'The clockwork hums, wound tight. The lamp turns on its own now, slow as a heartbeat.');
      } else {
        say(s, 'Mara', 'The winder — a brass socket waiting for its crank. Without it, the lamp would burn in one place and blind nobody at sea.');
      }
    },
    use: (s, item) => {
      if (item !== 'crank') return false;
      if (s.flags.wound) return false;
      s.flags.wound = true;
      playSfx('unlock');
      if (s.flags.lampLit) {
        say(s, 'Mara', 'The crank turns, the gears catch, and the whole lamp begins its slow turn. The beam sweeps out over the black water — there. There it is.');
      } else {
        say(s, 'Mara', 'The clockwork winds with a ratchet click. Now it only waits for the lamp itself to burn.');
      }
      checkWin(s);
      return true;
    },
  }),
  hotspot({
    id: 'logbook', scene: 'lamp', x: 300, y: 510, r: 70, standX: 330,
    label: 'Read the logbook',
    act: (s) => {
      s.flags.readLogbook = true;
      say(s, 'Mara', 'Grandfather’s hand, last entry: “Oil first, then flame, then wind. A dry lamp takes no match, and an unwound lamp lights no ship.”');
    },
  }),
  hotspot({
    id: 'lampWindow', scene: 'lamp', x: 150, y: 200, r: 80, standX: 190,
    label: 'Look out over the bay',
    look: (s) => say(s, 'Mara', 'The bay is black glass, and somewhere out there a ship is waiting for a light that only I can give it. Dawn is coming. So am I.'),
  }),
];

export const ALL_HOTSPOTS = [...COTTAGE, ...LANDING, ...LAMP];

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/** The hotspots of the current scene that are still there to be used. */
export function hotspotsFor(state) {
  return ALL_HOTSPOTS.filter((h) => h.scene === state.scene && h.available(state));
}

/** The hotspot under a canvas point, nearest first, or null. */
export function hotspotAt(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const h of hotspotsFor(state)) {
    const d = Math.hypot(x - h.x, y - h.y);
    if (d <= h.r && d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

/** The verb phrase the cursor shows for a hotspot, given the held item. */
export function hotspotLabel(state, h) {
  if (state.selected) {
    const item = ITEMS[state.selected];
    return `Use ${item.name} on ${h.label.replace(/^(Take|Open|Look at|Look out of|Read|Talk to|Climb to|Go back down to|The )/, '').trim() || h.id}`;
  }
  return h.label;
}

// ---------------------------------------------------------------------------
// Acting
// ---------------------------------------------------------------------------

/** Send Mara walking to a hotspot; the click's action runs on arrival. */
export function walkToHotspot(state, h) {
  state.mara.targetX = h.standX;
  state.mara.walking = true;
  state.pendingAction = () => doHotspot(state, h, state.selected);
}

/** Run a hotspot's action, with an item held up to it or empty-handed. */
export function doHotspot(state, h, itemId) {
  if (itemId) {
    const applied = h.use ? h.use(state, itemId) : false;
    if (!applied) {
      playSfx('deny');
      say(state, 'Mara', `That does nothing here. The ${ITEMS[itemId].name.toLowerCase()} belongs somewhere else.`);
    }
    state.selected = null;
    return;
  }
  if (h.act) h.act(state);
  else if (h.look) h.look(state);
}

/** Move Mara to another scene; she enters from the side she came from. */
export function travelTo(state, scene, enterX) {
  playSfx('door');
  state.scene = scene;
  state.mara.x = enterX;
  state.mara.targetX = enterX;
  state.mara.walking = false;
  state.pendingAction = null;
  state.hover = null;
  state.dialogue = null;
  state.dialogueQueue = [];
}

/** The win: a lit lamp, wound clockwork — the beam turns, dawn breaks. */
export function checkWin(state) {
  if (state.flags.lampLit && state.flags.wound && !state.flags.won) {
    state.flags.won = true;
    state.screen = 'end';
    state.finishedAt = state.time;
    state.elapsedMs = Math.round((state.time - state.startedAt) * 1000);
    // The win screen speaks for itself; clear any line still on screen.
    state.dialogue = null;
    state.dialogueQueue = [];
    playSfx('chime');
  }
}

// ---------------------------------------------------------------------------
// Per-frame update
// ---------------------------------------------------------------------------

/** Walk Mara, tick the dawn clock, and advance the typewriter. */
export function tickWorld(state, dt) {
  const mara = state.mara;
  if (mara.walking) {
    const dx = mara.targetX - mara.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      mara.x = mara.targetX;
      mara.walking = false;
      const action = state.pendingAction;
      state.pendingAction = null;
      if (action) action();
    } else {
      mara.x += Math.sign(dx) * step;
      mara.bob += dt * 10;
    }
  }
  if (state.screen === 'play' && state.dawnMinutes > 5) {
    state.dawnAccum += dt;
    if (state.dawnAccum >= 10) {
      state.dawnAccum -= 10;
      state.dawnMinutes -= 1;
    }
  }
  if (state.dialogue) {
    state.dialogue.shown = Math.min(
      state.dialogue.text.length,
      state.dialogue.shown + dt * 46,
    );
  }
  if (state.toast && state.time > state.toastUntil) state.toast = '';
}
