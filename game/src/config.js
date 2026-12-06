// The Keeper's Last Light — shared constants and the inventory catalogue.
// A point-and-click adventure in a lighthouse keeper's cottage: Mara must
// relight the great lamp before dawn. All art is painted on canvas at run
// time; all sound is synthesised with WebAudio. No files are fetched.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The floor line every scene's hotspots and Mara stand on.
export const FLOOR_Y = 560;
// Inventory strip geometry (shared by render.js and input.js).
export const INV_X = 130;
export const INV_Y = 678;
export const INV_SLOT_W = 76;
export const INV_SLOT_H = 38;
export const INV_SLOT_GAP = 86;
// How fast Mara walks toward a hotspot she was sent to.
export const WALK_SPEED = 300;
// The dialogue typewriter's pace, characters per second.
export const TYPE_SPEED = 46;
// Dawn is a soft clock: it pauses at five minutes so the player is never
// failed by it, it only ever hurries the story along.
export const DAWN_START_MINUTES = 60;
export const DAWN_FLOOR_MINUTES = 5;

// Every object the player can carry. Icons are drawn by render.js from the
// item's `icon` name, so an item is data here and paint there.
export const ITEMS = {
  oil: { id: 'oil', name: 'Oil can', blurb: 'Heavy, half full of lamp oil.' },
  matches: { id: 'matches', name: 'Matches', blurb: 'A box of long storm matches.' },
  key: { id: 'key', name: 'Brass key', blurb: 'Warm from the hook by the door.' },
  crank: { id: 'crank', name: 'Crank', blurb: 'Fits the clockwork winder.' },
};

// Scene ids, in the order the player walks them.
export const SCENES = ['cottage', 'landing', 'lamp'];
export const SCENE_NAMES = {
  cottage: "The Keeper's Cottage",
  landing: 'The Stair Landing',
  lamp: 'The Lamp Room',
};
