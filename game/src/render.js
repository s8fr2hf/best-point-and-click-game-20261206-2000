// The painter: every scene, the keeper, the cat, the lamp, the dialogue
// box and the inventory strip, all drawn on one canvas at run time. The
// brush strokes are seeded, so the same seed paints the same picture.
import { FLOOR_Y, INV_SLOT_GAP, INV_SLOT_H, INV_SLOT_W, INV_X, INV_Y, ITEMS, SCENE_NAMES, VIEW_H, VIEW_W } from './config.js';
import { mulberry32 } from './random.js';
import { hotspotsFor, hotspotLabel } from './world.js';

// ---------------------------------------------------------------------------
// Small paint helpers
// ---------------------------------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function woodWall(ctx, rng, x0, y0, x1, y1, base, dark) {
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  for (let y = y0 + 34; y < y1; y += 34) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i += 1) {
    const x = x0 + rng() * (x1 - x0);
    const y = y0 + rng() * (y1 - y0);
    ctx.fillRect(x, y, 2 + rng() * 8, 1);
  }
}

function plankFloor(ctx, rng) {
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#7d5738';
  for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, FLOOR_Y, 44, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x, VIEW_H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let i = 0; i < 24; i += 1) ctx.fillRect(rng() * VIEW_W, FLOOR_Y + rng() * 130, 3 + rng() * 10, 2);
}

function nightSea(ctx, x, y, w, h, rng) {
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#1b2a4a');
  sky.addColorStop(0.55, '#2c4a6e');
  sky.addColorStop(1, '#0e1a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#e8e4d2';
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.2, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232,228,210,0.25)';
  ctx.fillRect(x + w * 0.68, y + h * 0.2, 8, h * 0.55);
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
  ctx.strokeStyle = 'rgba(180,200,230,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const wy = y + h * (0.68 + i * 0.06);
    ctx.beginPath();
    ctx.moveTo(x + rng() * w * 0.3, wy);
    ctx.lineTo(x + w * (0.4 + rng() * 0.5), wy);
    ctx.stroke();
  }
}

function sparkle(ctx, x, y, t, big) {
  const s = (big ? 13 : 8) + Math.sin(t * 3 + x) * 2;
  const a = 0.55 + Math.sin(t * 3 + x * 0.7) * 0.3;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The characters
// ---------------------------------------------------------------------------

function drawMara(ctx, x, bob) {
  const y = FLOOR_Y + Math.sin(bob) * 3;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ellipse(ctx, 0, 4, 34, 7);
  ctx.fill();
  // Cloak: deep red, reading by silhouette.
  const cloak = ctx.createLinearGradient(0, -150, 0, 0);
  cloak.addColorStop(0, '#a33327');
  cloak.addColorStop(1, '#6e1f16');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-16, -148);
  ctx.quadraticCurveTo(0, -162, 16, -148);
  ctx.lineTo(30, -6);
  ctx.quadraticCurveTo(0, 4, -30, -6);
  ctx.closePath();
  ctx.fill();
  // Hood and shadowed face.
  ctx.fillStyle = '#8c2b20';
  ctx.beginPath();
  ctx.arc(0, -138, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241812';
  ctx.beginPath();
  ctx.arc(0, -134, 16, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, catching the dark.
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(-6, -136, 2.4, 0, Math.PI * 2);
  ctx.arc(6, -136, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Brass clasp and hem.
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, -96, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-30, -10, 60, 4);
  // Boots.
  ctx.fillStyle = '#2a1c12';
  rr(ctx, -22, -8, 16, 10, 3);
  ctx.fill();
  rr(ctx, 6, -8, 16, 10, 3);
  ctx.fill();
  ctx.restore();
}

function drawPip(ctx, x, y, t, asleep) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, 0, 6, 52, 9);
  ctx.fill();
  // Curled tabby body.
  const fur = ctx.createLinearGradient(-40, -30, 40, 10);
  fur.addColorStop(0, '#c98a4b');
  fur.addColorStop(1, '#9c6228');
  ctx.fillStyle = fur;
  ellipse(ctx, 0, -8, 46, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,10,0.55)';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -30);
    ctx.quadraticCurveTo(i * 14 + 6, -16, i * 14, -2);
    ctx.stroke();
  }
  // Head, tucked in, ears up.
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(34, -26, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -38);
  ctx.lineTo(26, -52);
  ctx.lineTo(33, -40);
  ctx.moveTo(40, -40);
  ctx.lineTo(46, -52);
  ctx.lineTo(48, -38);
  ctx.fill();
  // One open eye when awake, a calm line when asleep.
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 2;
  if (asleep) {
    ctx.beginPath();
    ctx.arc(36, -26, 5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2a1c12';
    ctx.beginPath();
    ctx.arc(38, -27, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tail, curled round, tip flicking while awake.
  ctx.strokeStyle = '#9c6228';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const flick = asleep ? 0 : Math.sin(t * 4) * 6;
  ctx.beginPath();
  ctx.moveTo(-40, -4);
  ctx.quadraticCurveTo(-58, 6, -44, 12 + flick);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Inventory icons
// ---------------------------------------------------------------------------

export function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 48, s / 48);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2a1c12';
  if (id === 'oil') {
    ctx.fillStyle = '#b08a3e';
    rr(ctx, -14, -12, 28, 26, 5);
    ctx.fill();
    ctx.strokeRect(-14, -12, 28, 26);
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(24, -20);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7d5f22';
    ctx.fillRect(-4, -20, 10, 8);
  } else if (id === 'matches') {
    ctx.fillStyle = '#a33327';
    rr(ctx, -18, -10, 36, 22, 3);
    ctx.fill();
    ctx.strokeRect(-18, -10, 36, 22);
    ctx.fillStyle = '#e8e4d2';
    ctx.fillRect(-18, -10, 36, 7);
    ctx.strokeStyle = '#d9a441';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-12 + i * 10, 12);
      ctx.lineTo(-12 + i * 10, 20);
      ctx.stroke();
    }
  } else if (id === 'key') {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-10, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(16, 9);
    ctx.moveTo(22, 0);
    ctx.lineTo(22, 9);
    ctx.stroke();
  } else if (id === 'crank') {
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(22, -14);
    ctx.stroke();
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.arc(22, -14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The three scenes
// ---------------------------------------------------------------------------

function paintCottage(ctx, state) {
  const rng = mulberry32(state.seed * 7 + 1);
  woodWall(ctx, rng, 0, 0, VIEW_W, FLOOR_Y, '#7a5233', '#5d3d24');
  // Window on the storm.
  ctx.save();
  ctx.fillStyle = '#3a2a1a';
  rr(ctx, 56, 96, 232, 216, 10);
  ctx.fill();
  nightSea(ctx, 72, 112, 200, 184, rng);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(172, 112);
  ctx.lineTo(172, 296);
  ctx.moveTo(72, 204);
  ctx.lineTo(272, 204);
  ctx.stroke();
  ctx.restore();
  // Portrait of grandfather.
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(556, 76, 128, 150);
  ctx.fillStyle = '#2c3a4a';
  ctx.fillRect(566, 86, 108, 130);
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath();
  ctx.arc(620, 132, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2c38';
  ctx.beginPath();
  ctx.moveTo(588, 216);
  ctx.quadraticCurveTo(620, 150, 652, 216);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEEPER ELIAS · 1889', 620, 240);
  // Fireplace, cold.
  ctx.fillStyle = '#5d5a55';
  ctx.fillRect(556, 420, 168, 140);
  ctx.fillStyle = '#241a12';
  rr(ctx, 586, 470, 108, 90, 8);
  ctx.fill();
  ctx.fillStyle = '#3a3230';
  ellipse(ctx, 640, 548, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#8a7a68';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('— cold ashes —', 640, 452);
  // Desk with the drawer.
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(330, 420, 200, 100);
  ctx.fillStyle = '#5d3d24';
  ctx.fillRect(330, 420, 200, 14);
  ctx.fillStyle = state.flags.drawerOpen ? '#2a1c12' : '#6b4a2f';
  ctx.fillRect(360, 448, 140, 44);
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 2;
  ctx.strokeRect(360, 448, 140, 44);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(430, 470, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4d2';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('logbook, charts,', 356, 545);
  // Shelf with the oil can.
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(880, 330, 180, 12);
  if (!state.inventory.includes('oil')) drawItemIcon(ctx, 'oil', 965, 300, 56);
  ctx.fillStyle = '#8a6a45';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('lamp oil', 965, 362);
  // Key hook by the door.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(1096, 250, 18, 60);
  if (!state.inventory.includes('key')) drawItemIcon(ctx, 'key', 1105, 300, 44);
  // The stair door.
  ctx.fillStyle = '#4a2f1c';
  rr(ctx, 1108, 330, 118, 230, 8);
  ctx.fill();
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 3;
  ctx.strokeRect(1108, 330, 118, 230);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(1124, 452, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('STAIRS', 1167, 356);
  // Rug.
  ctx.fillStyle = '#7a2f28';
  ellipse(ctx, 640, 610, 220, 34);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ellipse(ctx, 640, 610, 190, 26);
  ctx.stroke();
  plankFloor(ctx, rng);
}

function paintLanding(ctx, state) {
  const rng = mulberry32(state.seed * 7 + 2);
  // Stone walls.
  ctx.fillStyle = '#6a6a72';
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  for (let y = 40; y < FLOOR_Y; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW_W; x += 110) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FLOOR_Y);
    ctx.stroke();
  }
  // Round window with rain.
  ctx.fillStyle = '#2a2a30';
  ctx.beginPath();
  ctx.arc(210, 250, 86, 0, Math.PI * 2);
  ctx.fill();
  nightSea(ctx, 124, 164, 172, 172, rng);
  ctx.save();
  ctx.beginPath();
  ctx.arc(210, 250, 86, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(200,220,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const rx = 130 + rng() * 160;
    const ry = 170 + rng() * 140;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 18);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#2a2a30';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(210, 250, 86, 0, Math.PI * 2);
  ctx.stroke();
  // The landing lantern, lit or dark.
  ctx.fillStyle = '#2a2a30';
  ctx.fillRect(196, 300, 28, 60);
  const glow = state.flags.lanternLit;
  ctx.fillStyle = glow ? '#ffd97a' : '#3a3f4a';
  rr(ctx, 186, 268, 48, 40, 6);
  ctx.fill();
  if (glow) {
    const g = ctx.createRadialGradient(210, 288, 4, 210, 288, 90);
    g.addColorStop(0, 'rgba(255,217,122,0.5)');
    g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g;
    ctx.fillRect(120, 198, 180, 180);
  }
  // Pip's cushion.
  ctx.fillStyle = '#7a2f28';
  ellipse(ctx, 480, 520, 110, 26);
  ctx.fill();
  ctx.fillStyle = '#a33327';
  ellipse(ctx, 480, 514, 96, 20);
  ctx.fill();
  drawPip(ctx, 480, 500, state.time, state.flags.lanternLit);
  ctx.fillStyle = '#e8e4d2';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Pip', 480, 556);
  // Toolbox.
  ctx.fillStyle = '#5d3d24';
  rr(ctx, 800, 470, 130, 70, 8);
  ctx.fill();
  ctx.fillStyle = '#7d5738';
  ctx.fillRect(800, 470, 130, 18);
  if (!state.inventory.includes('crank')) drawItemIcon(ctx, 'crank', 865, 505, 44);
  // Stairs up and down.
  ctx.fillStyle = '#4a4a52';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(1120 + i * 6, 520 - i * 16, 130 - i * 6, 16);
  ctx.fillStyle = '#e8e4d2';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('UP · lamp room', 1180, 420);
  for (let i = 0; i < 4; i += 1) ctx.fillRect(30 + i * 6, 520 - i * 16, 100 - i * 6, 16);
  ctx.fillText('DOWN · cottage', 90, 420);
  plankFloor(ctx, rng);
}

function paintLamp(ctx, state) {
  const rng = mulberry32(state.seed * 7 + 3);
  // Glass walls all round: night sky, then dawn creeping in at the edges.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#141c33');
  sky.addColorStop(0.7, '#2c4a6e');
  sky.addColorStop(1, state.flags.lampLit ? '#b06a3a' : '#3a2a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  ctx.fillStyle = '#e8e4d2';
  for (let i = 0; i < 24; i += 1) {
    ctx.globalAlpha = 0.4 + rng() * 0.5;
    ctx.fillRect(rng() * VIEW_W, rng() * 260, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Sea far below.
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(0, 470, VIEW_W, 90);
  ctx.strokeStyle = 'rgba(180,200,230,0.3)';
  for (let i = 0; i < 6; i += 1) {
    const wy = 486 + i * 11;
    ctx.beginPath();
    ctx.moveTo(rng() * 300, wy);
    ctx.lineTo(400 + rng() * 800, wy);
    ctx.stroke();
  }
  // Window frames.
  ctx.strokeStyle = '#2a2a30';
  ctx.lineWidth = 10;
  for (let x = 0; x <= VIEW_W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FLOOR_Y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(VIEW_W, 300);
  ctx.stroke();
  // The great lamp: brass pedestal and Fresnel lens.
  ctx.fillStyle = '#6b5a2e';
  ctx.fillRect(580, 420, 120, 140);
  ctx.fillStyle = '#8a7638';
  ctx.fillRect(566, 404, 148, 18);
  const lit = state.flags.lampLit;
  const lens = ctx.createRadialGradient(640, 290, 10, 640, 290, 130);
  if (lit) {
    lens.addColorStop(0, '#fff6cf');
    lens.addColorStop(0.5, '#ffd97a');
    lens.addColorStop(1, '#c98a2e');
  } else {
    lens.addColorStop(0, '#5a6a7a');
    lens.addColorStop(0.6, '#3a4a5a');
    lens.addColorStop(1, '#232c38');
  }
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(640, 290, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a7638';
  ctx.lineWidth = 6;
  for (let r = 30; r <= 130; r += 25) {
    ctx.beginPath();
    ctx.arc(640, 290, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(640, 160);
  ctx.lineTo(640, 420);
  ctx.moveTo(510, 290);
  ctx.lineTo(770, 290);
  ctx.stroke();
  if (lit) {
    const g = ctx.createRadialGradient(640, 290, 20, 640, 290, 320);
    g.addColorStop(0, 'rgba(255,217,122,0.45)');
    g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g;
    ctx.fillRect(320, -30, 640, 640);
    // The turning beam.
    const ang = state.time * 0.35;
    ctx.save();
    ctx.translate(640, 290);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,230,160,0.55)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Clockwork winder: brass gears.
  ctx.fillStyle = '#6b5a2e';
  rr(ctx, 920, 420, 150, 120, 8);
  ctx.fill();
  for (const [gx, gy, gr] of [[960, 470, 26], [1010, 500, 18]]) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b5a2e';
    ctx.lineWidth = 3;
    for (let a = 0; a < 8; a += 1) {
      const t = (a / 8) * Math.PI * 2 + (state.flags.wound ? state.time * 0.4 : 0);
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(t) * gr, gy + Math.sin(t) * gr);
      ctx.lineTo(gx + Math.cos(t) * (gr + 8), gy + Math.sin(t) * (gr + 8));
      ctx.stroke();
    }
    ctx.fillStyle = '#6b5a2e';
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!state.inventory.includes('crank') && !state.flags.wound) {
    ctx.fillStyle = '#e8e4d2';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('winder · needs its crank', 995, 566);
  } else if (state.flags.wound) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('wound — turning', 995, 566);
  }
  // The logbook on its desk.
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(220, 490, 160, 70);
  ctx.fillStyle = '#e8e4d2';
  ctx.beginPath();
  ctx.moveTo(300, 470);
  ctx.lineTo(240, 490);
  ctx.lineTo(300, 506);
  ctx.lineTo(360, 490);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(252, 480 + i * 6);
    ctx.lineTo(292, 480 + i * 6);
    ctx.stroke();
  }
  plankFloor(ctx, rng);
}

// ---------------------------------------------------------------------------
// HUD: top bar, dialogue, inventory, cursor label
// ---------------------------------------------------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(12,16,28,0.85)';
  ctx.fillRect(0, 0, VIEW_W, 44);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("The Keeper's Last Light", 16, 29);
  ctx.fillStyle = '#c9c2ae';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('· ' + SCENE_NAMES[state.scene], 268, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.dawnMinutes <= 10 ? '#ff9a7a' : '#c9c2ae';
  ctx.fillText(`Dawn in ${state.dawnMinutes} min`, VIEW_W - 150, 29);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(state.muted ? 'M · muted' : 'M · sound on', VIEW_W - 16, 29);
  ctx.textAlign = 'left';
}

function drawDialogue(ctx, state) {
  const line = state.dialogue;
  if (!line) return;
  const y = 566;
  ctx.fillStyle = 'rgba(10,12,22,0.92)';
  rr(ctx, 40, y, VIEW_W - 80, 96, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  rr(ctx, 40, y, VIEW_W - 80, 96, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(line.speaker, 64, y + 28);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '17px Georgia, serif';
  const shown = line.text.slice(0, Math.floor(line.shown));
  wrapText(ctx, shown, 64, y + 54, VIEW_W - 128, 24);
  if (line.shown >= line.text.length) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('▼ click to continue', VIEW_W - 64, y + 84);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lh;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
}

function drawInventory(ctx, state) {
  const y = INV_Y - 6;
  ctx.fillStyle = 'rgba(12,16,28,0.9)';
  ctx.fillRect(0, y, VIEW_W, VIEW_H - y);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 16, y + 30);
  const slots = 4;
  const sx = INV_X;
  for (let i = 0; i < slots; i += 1) {
    const x = sx + i * INV_SLOT_GAP;
    const item = state.inventory[i];
    const hovered = state.hoverItem === i;
    const selected = item && state.selected === item;
    ctx.fillStyle = selected ? '#3a2f16' : hovered ? '#232838' : '#161a26';
    rr(ctx, x, INV_Y, INV_SLOT_W, INV_SLOT_H, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd97a' : '#4a5266';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, x, INV_Y, INV_SLOT_W, INV_SLOT_H, 8);
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, x + 24, INV_Y + 19, 34);
      ctx.fillStyle = '#e8e4d2';
      ctx.font = '11px Georgia, serif';
      ctx.fillText(ITEMS[item].name, x + 44, INV_Y + 23);
    }
  }
  ctx.fillStyle = '#8a94a8';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Tab · hotspots    1–4 · pick up an item    Esc · put it down    H · help', VIEW_W - 16, y + 30);
  ctx.textAlign = 'left';
  if (state.toast && state.time < state.toastUntil) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW_W / 2, y - 8);
    ctx.textAlign = 'left';
  }
}

function drawHotspotMarkers(ctx, state) {
  const spots = hotspotsFor(state);
  for (const h of spots) {
    sparkle(ctx, h.x, h.y - h.r * 0.4, state.time, false);
  }
  if (state.hover) {
    const h = spots.find((s) => s.id === state.hover);
    if (h) {
      ctx.save();
      ctx.globalAlpha = 0.75 + Math.sin(state.time * 4) * 0.2;
      ctx.strokeStyle = '#ffd97a';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (state.mouse) {
        ctx.font = 'bold 14px Georgia, serif';
        const label = hotspotLabel(state, h);
        const w = ctx.measureText(label).width + 20;
        let lx = Math.min(Math.max(state.mouse.x + 16, 8), VIEW_W - w - 8);
        let ly = Math.min(state.mouse.y + 18, VIEW_H - 40);
        ctx.fillStyle = 'rgba(10,12,22,0.92)';
        rr(ctx, lx, ly, w, 26, 6);
        ctx.fill();
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 1;
        rr(ctx, lx, ly, w, 26, 6);
        ctx.stroke();
        ctx.fillStyle = '#ffd97a';
        ctx.fillText(label, lx + 10, ly + 18);
      }
    }
  }
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,10,18,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play', VIEW_W / 2, 150);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '17px Georgia, serif';
  const lines = [
    'Mara must relight the great lamp before dawn.',
    '',
    'Click a glowing spot to walk over and use it. Pick things up,',
    'then click an inventory item and click the world to use it there.',
    '',
    'Mouse · walk and use      Tab · hop between hotspots',
    'Enter · use the highlighted spot      1–4 · hold up an item',
    'Esc · put the item down      M · sound on / off',
    '',
    'Oil first, then flame, then wind — the logbook says so.',
    '',
    'H or click anywhere · close this help',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 200 + i * 28));
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------

function drawTitle(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0d1526');
  sky.addColorStop(0.6, '#1d3355');
  sky.addColorStop(1, '#3a2a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#e8e4d2';
  ctx.beginPath();
  ctx.arc(1020, 120, 26, 0, Math.PI * 2);
  ctx.fill();
  // Sea.
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(0, 520, VIEW_W, 200);
  ctx.strokeStyle = 'rgba(180,200,230,0.3)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 80, 540 + i * 22);
    ctx.lineTo(500 + i * 90, 540 + i * 22);
    ctx.stroke();
  }
  // The lighthouse, beam sweeping.
  ctx.fillStyle = '#2a2a30';
  ctx.beginPath();
  ctx.moveTo(600, 520);
  ctx.lineTo(620, 180);
  ctx.lineTo(660, 180);
  ctx.lineTo(680, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a33327';
  ctx.fillRect(612, 300, 56, 40);
  ctx.fillRect(604, 400, 72, 40);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(640, 160, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(640, 160);
  ctx.rotate(Math.sin(state.time * 0.4) * 0.7);
  const beam = ctx.createLinearGradient(0, 0, 560, 0);
  beam.addColorStop(0, 'rgba(255,230,160,0.5)');
  beam.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(560, -60);
  ctx.lineTo(560, 60);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Title.
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("The Keeper's Last Light", VIEW_W / 2, 110);
  ctx.fillStyle = '#e8e4d2';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('A point-and-click adventure in a lighthouse that has gone dark', VIEW_W / 2, 148);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Mara must find oil, a flame, and the crank that turns the lamp — before dawn.', VIEW_W / 2, 580);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(Math.sin(state.time * 3) > -0.2 ? '— Click to begin —' : 'Click to begin', VIEW_W / 2, 640);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Mouse to walk and use · Tab to hop between hotspots · H for help · M for sound', VIEW_W / 2, 676);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#f2a65e');
  sky.addColorStop(0.5, '#e87a5e');
  sky.addColorStop(1, '#7a4a6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.arc(1020, 150, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e87a5e';
  ctx.fillRect(0, 520, VIEW_W, 200);
  ctx.fillStyle = '#ffd97a';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(300 + i * 140, 664 + i * 8, 180, 3);
  }
  // The lighthouse, lamp burning, beam turning.
  ctx.fillStyle = '#3a2a30';
  ctx.beginPath();
  ctx.moveTo(600, 520);
  ctx.lineTo(620, 180);
  ctx.lineTo(660, 180);
  ctx.lineTo(680, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(640, 160, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(640, 160);
  ctx.rotate(state.time * 0.35);
  const beam = ctx.createLinearGradient(0, 0, 600, 0);
  beam.addColorStop(0, 'rgba(255,240,190,0.7)');
  beam.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(600, -80);
  ctx.lineTo(600, 80);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawMara(ctx, 480, 0);
  ctx.fillStyle = '#fff3c9';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The light is lit.', VIEW_W / 2, 110);
  ctx.fillStyle = '#2a1c22';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Dawn breaks over the bay, and the ships find their way home.', VIEW_W / 2, 150);
  const secs = Math.round(state.elapsedMs / 1000);
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Mara relit the lamp in ${Math.floor(secs / 60)}m ${secs % 60}s, with ${state.clicks} clicks — and ${state.dawnMinutes} minutes of night to spare.`, VIEW_W / 2, 580);
  ctx.fillStyle = '#fff3c9';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to keep the light — play again', VIEW_W / 2, 640);
  ctx.textAlign = 'left';
}

/** Paint the whole frame for the current state. */
export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === 'end') {
    drawEnd(ctx, state);
    return;
  }
  if (state.scene === 'cottage') paintCottage(ctx, state);
  else if (state.scene === 'landing') paintLanding(ctx, state);
  else paintLamp(ctx, state);
  drawMara(ctx, state.mara.x, state.mara.bob);
  drawHotspotMarkers(ctx, state);
  drawTopBar(ctx, state);
  drawDialogue(ctx, state);
  drawInventory(ctx, state);
  if (state.help) drawHelp(ctx);
}
