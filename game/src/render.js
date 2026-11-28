// Everything the player sees, and nothing else: the renderer paints the state
// onto the canvas — sky, farm, kitchen, the turkey, the farmer on its heels,
// the obstacles and corn, the HUD, and the title, pause and end screens. It
// never changes the state. All art is drawn with canvas paths, in an autumn
// palette, so the game needs no image files at all.

import { ESCAPE_DISTANCE, FIELD, FONT, FONT_DISPLAY, LIVES, PALETTE, STAGES } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function text(ctx, value, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function shadowed(ctx, value, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(40, 18, 4, 0.85)';
  ctx.fillText(value, x + 3, y + 3);
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

/** The turkey: a fanned tail, a round body, a bobbing head and running legs. */
function drawTurkey(ctx, x, y, width, height, cycle, hiding, dashing) {
  ctx.save();
  ctx.translate(x, y);
  if (hiding) {
    // Only the tail feathers poke out of the haystack.
    ctx.fillStyle = PALETTE.turkeyTail[1];
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-14 + i * 10, -height + 26, 7, 16, i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const bob = Math.sin(cycle * 6) * (dashing ? 3 : 2);
  const legSwing = Math.sin(cycle * 10) * 10;
  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -8);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Tail fan.
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.save();
    ctx.translate(-width / 2 + 6, -height + 26 + bob);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -42, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -height / 2 + 6 + bob, width / 2, height / 2 - 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, -height / 2 + 12 + bob, width / 2 - 10, height / 2 - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.ellipse(-2, -height / 2 + 8 + bob, 18, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.strokeStyle = '#d8a05a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 12, -height + 22 + bob);
  ctx.quadraticCurveTo(width / 2 + 2, -height + 2 + bob, width / 2 + 10, -height - 2 + bob);
  ctx.stroke();
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(width / 2 + 12, -height - 4 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(width / 2 + 20, -height - 6 + bob);
  ctx.lineTo(width / 2 + 32, -height - 1 + bob);
  ctx.lineTo(width / 2 + 20, -height + 2 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(width / 2 + 16, -height + 8 + bob, 4, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#221408';
  ctx.beginPath();
  ctx.arc(width / 2 + 15, -height - 7 + bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The farmer: straw hat, red face, overalls, arms pumping as he runs. */
function drawFarmer(ctx, x, y, width, height, cycle) {
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(cycle * 10) * 12;
  const bob = Math.abs(Math.sin(cycle * 10)) * -4;
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -34 + bob);
  ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -34 + bob);
  ctx.lineTo(8 - swing, 0);
  ctx.stroke();
  // Body: shirt and overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -width / 2, -height + 26 + bob, width, 42, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-width / 2 + 6, -height + 44 + bob, width - 12, 26);
  // Arms reaching forward.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 6, -height + 36 + bob);
  ctx.lineTo(width / 2 + 22, -height + 28 + bob - swing * 0.4);
  ctx.moveTo(width / 2 - 6, -height + 44 + bob);
  ctx.lineTo(width / 2 + 20, -height + 40 + bob + swing * 0.4);
  ctx.stroke();
  // Head, beard, angry eyes.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(width / 2 - 2, -height + 14 + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerBeard;
  ctx.beginPath();
  ctx.arc(width / 2 - 2, -height + 22 + bob, 12, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#221408';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 + 2, -height + 8 + bob);
  ctx.lineTo(width / 2 + 10, -height + 11 + bob);
  ctx.moveTo(width / 2 + 14, -height + 8 + bob);
  ctx.lineTo(width / 2 + 8, -height + 11 + bob);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(width / 2 - 2, -height + 2 + bob, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(width / 2 - 2, -height - 2 + bob, 13, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

function drawObstacle(ctx, item) {
  const { x, y, width, height, kind } = item;
  ctx.save();
  switch (kind) {
    case 'fence': {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x, y + 8, width, 8);
      ctx.fillRect(x, y + height - 14, width, 8);
      ctx.fillRect(x + 4, y, 8, height);
      ctx.fillRect(x + width - 12, y, 8, height);
      ctx.fillStyle = '#6a4e2a';
      ctx.fillRect(x, y + 8, width, 3);
      break;
    }
    case 'bale': {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.arc(x + width / 2, y + height / 2, height / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + width / 2, y + height / 2, height / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + width / 2, y + height / 2, height / 2 - 18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'puddle': {
      ctx.fillStyle = '#7ab5d8';
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(x + width / 2 - 18, y + height / 2 - 2, width / 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#a87a44';
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = '#7a5a2e';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, width - 4, height - 4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y + height);
      ctx.moveTo(x + width, y);
      ctx.lineTo(x, y + height);
      ctx.stroke();
      break;
    }
    case 'pitchfork': {
      ctx.strokeStyle = '#8a8f96';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + width / 2, y + height);
      ctx.lineTo(x + width / 2, y + 18);
      ctx.stroke();
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + width / 2 + i * 11, y + 18);
        ctx.lineTo(x + width / 2 + i * 11, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#7a4a26';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + width / 2, y + height);
      ctx.lineTo(x + width / 2, y + height + 26);
      ctx.stroke();
      break;
    }
    case 'oven': {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, y, width, height, 8);
      ctx.fill();
      ctx.fillStyle = '#2e2e34';
      roundRect(ctx, x + 10, y + 12, width - 20, height - 44, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenHot;
      ctx.beginPath();
      ctx.moveTo(x + 18, y + height - 34);
      ctx.quadraticCurveTo(x + width / 2, y + 8, x + width - 18, y + height - 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(x + 28, y + height - 34);
      ctx.quadraticCurveTo(x + width / 2, y + 26, x + width - 28, y + height - 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + 10, y + height - 18, width - 20, 6);
      break;
    }
    case 'knife': {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.rotate(0.5);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-width / 2, -7);
      ctx.lineTo(width / 2 - 8, -7);
      ctx.lineTo(width / 2, 0);
      ctx.lineTo(width / 2 - 8, 7);
      ctx.lineTo(-width / 2, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -width / 2 - 16, -6, 18, 12, 4);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'pot': {
      ctx.fillStyle = '#3a3f4a';
      roundRect(ctx, x, y + 8, width, height - 8, 8);
      ctx.fill();
      ctx.fillStyle = '#565e6e';
      ctx.fillRect(x - 4, y, width + 8, 10);
      ctx.fillStyle = '#e8f0f8';
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + 6, width / 2 - 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawCorn(ctx, corn) {
  const bob = Math.sin(corn.bob) * 4;
  const x = corn.x + corn.size / 2;
  const y = corn.y + corn.size / 2 + bob;
  ctx.save();
  if (corn.golden) {
    ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, corn.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = corn.golden ? '#ffd94d' : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 110, 20, 0.7)';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 8 + i * 6);
    ctx.lineTo(x + 5, y - 8 + i * 6);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 8);
  ctx.quadraticCurveTo(x - 14, y + 18, x - 4, y + 14);
  ctx.moveTo(x + 8, y + 8);
  ctx.quadraticCurveTo(x + 14, y + 18, x + 4, y + 14);
  ctx.fill();
  ctx.restore();
}

function drawHaystack(ctx, hay, hiding) {
  ctx.save();
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(hay.x, hay.y + hay.height);
  ctx.quadraticCurveTo(hay.x + hay.width / 2, hay.y - 14, hay.x + hay.width, hay.y + hay.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.width * t, hay.y + hay.height);
    ctx.quadraticCurveTo(hay.x + hay.width * (0.15 + t * 0.7), hay.y + hay.height * 0.35, hay.x + hay.width * (0.3 + t * 0.4), hay.y + 8);
    ctx.stroke();
  }
  if (hiding) {
    ctx.fillStyle = 'rgba(46, 26, 12, 0.35)';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SHHH…', hay.x + hay.width / 2, hay.y - 10);
  }
  ctx.restore();
}

function drawBackground(ctx, state) {
  const stage = STAGES[state.stage];
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, stage.sky[0]);
  gradient.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Sun.
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 201, 0.35)';
  ctx.beginPath();
  ctx.arc(1080, 110, 74, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift with distance.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - state.distance * 6) % 1400 + 1400) % 1400 - 60;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills, then the farmhouse and barn silhouettes.
  ctx.fillStyle = 'rgba(120, 70, 30, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 160) {
    ctx.quadraticCurveTo(x + 80, FIELD.groundY - 90 - ((x / 160) % 2) * 30, x + 160, FIELD.groundY);
  }
  ctx.closePath();
  ctx.fill();
  const houseX = ((920 - state.distance * 12) % 1500 + 1500) % 1500 - 110;
  ctx.fillStyle = 'rgba(90, 45, 20, 0.5)';
  ctx.fillRect(houseX, FIELD.groundY - 120, 150, 120);
  ctx.beginPath();
  ctx.moveTo(houseX - 12, FIELD.groundY - 120);
  ctx.lineTo(houseX + 75, FIELD.groundY - 168);
  ctx.lineTo(houseX + 162, FIELD.groundY - 120);
  ctx.closePath();
  ctx.fill();
  // Fence posts scrolling past.
  ctx.fillStyle = 'rgba(90, 60, 25, 0.55)';
  const spacing = 130;
  const offset = (state.distance * 40) % spacing;
  for (let x = -offset; x < FIELD.width; x += spacing) {
    ctx.fillRect(x, FIELD.groundY - 46, 8, 46);
  }
  ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, 5);
  // Ground.
  const groundColour = state.stage === 0 ? PALETTE.groundFarm : state.stage === 1 ? PALETTE.groundBarn : PALETTE.groundKitchen;
  ctx.fillStyle = groundColour;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // Grass tufts / kitchen tiles scrolling with the run.
  ctx.fillStyle = 'rgba(255, 235, 180, 0.25)';
  const tuftOffset = (state.distance * 40) % 90;
  for (let x = -tuftOffset; x < FIELD.width; x += 90) {
    ctx.fillRect(x, FIELD.groundY + 30, 26, 4);
    ctx.fillRect(x + 40, FIELD.groundY + 62, 18, 4);
  }
  if (state.stage === 2) {
    // Kitchen checkerboard floor.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let x = 0; x < FIELD.width; x += 86) {
      ctx.fillRect(x, FIELD.groundY + 24, 43, 40);
    }
  }
}

function drawHud(ctx, state, muted) {
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.stroke();
  text(ctx, `SCORE ${Math.floor(state.score)}`, 34, 42, 26, PALETTE.text);
  text(ctx, `${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 34, 66, 16, PALETTE.muted);
  // Distance progress.
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, 300, 28, 240, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, 300, 28, Math.max(12, 240 * progress), 12, 6);
  ctx.fill();
  text(ctx, STAGES[state.stage].name.toUpperCase(), 300, 66, 15, PALETTE.gold);
  // Lives as hearts.
  for (let i = 0; i < LIVES; i += 1) {
    const hx = 600 + i * 40;
    const hy = 46;
    ctx.fillStyle = i < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 14, hy - 2, hx - 8, hy - 14, hx, hy - 5);
    ctx.bezierCurveTo(hx + 8, hy - 14, hx + 14, hy - 2, hx, hy + 10);
    ctx.fill();
  }
  // Dash meter on its own dark pill, so it reads against any sky.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 1064, 14, 200, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 1064, 14, 200, 64, 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, 1080, 30, 110, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.dashReady >= 1 ? '#7ae08a' : '#e8a33c';
  roundRect(ctx, 1080, 30, Math.max(10, 110 * state.dashReady), 10, 5);
  ctx.fill();
  text(ctx, 'DASH', 1080, 62, 13, PALETTE.muted);
  text(ctx, muted ? 'MUTED (M)' : 'M: MUTE', 1248, 62, 13, PALETTE.muted, 'right');
  // Farmer proximity warning.
  if (state.farmerNear && state.farmerGap > 0) {
    const blink = Math.floor(state.elapsed * 4) % 2 === 0;
    if (blink) {
      shadowed(ctx, "THE FARMER IS RIGHT BEHIND YOU!", FIELD.width / 2, 130, 30, '#ff6a5a', 'center');
    }
  }
  // Stage banner.
  if (state.stageBanner > 0) {
    const alpha = Math.min(1, state.stageBanner);
    ctx.save();
    ctx.globalAlpha = alpha;
    shadowed(ctx, STAGES[state.stage].name.toUpperCase(), FIELD.width / 2, 250, 64, PALETTE.text, 'center');
    shadowed(ctx, state.stage === 2 ? 'Dodge the ovens — and the knives!' : 'Keep running!', FIELD.width / 2, 292, 22, PALETTE.muted, 'center');
    ctx.restore();
  }
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(30, 14, 4, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  shadowed(ctx, "GIBLET'S", FIELD.width / 2, 190, 84, '#ffd94d', 'center');
  shadowed(ctx, 'GREAT ESCAPE', FIELD.width / 2, 268, 84, PALETTE.text, 'center');
  text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 322, 24, PALETTE.muted, 'center');
  text(ctx, 'Run 1500 m from the farmyard, through the barn, out of the kitchen —', FIELD.width / 2, 352, 20, PALETTE.text, 'center');
  text(ctx, 'and slip through the forest gate before he catches you.', FIELD.width / 2, 380, 20, PALETTE.text, 'center');
  if (best > 0) text(ctx, `BEST SCORE ${best}`, FIELD.width / 2, 424, 20, PALETTE.gold, 'center');
  const blink = Math.floor(state.elapsed * 2) % 2 === 0;
  if (blink) shadowed(ctx, 'PRESS SPACE OR CLICK TO START', FIELD.width / 2, 500, 28, PALETTE.text, 'center');
  text(ctx, 'SPACE / ↑ jump — press again mid-air to flap      SHIFT dash      ↓ hide in a haystack      P pause      M mute', FIELD.width / 2, 560, 17, PALETTE.muted, 'center');
  text(ctx, 'Jump the fences and ovens. Stay low when a knife flies at your head.', FIELD.width / 2, 588, 17, PALETTE.muted, 'center');
  text(ctx, 'Corn is +10, golden corn +50. Every clean dodge buys you room from the farmer.', FIELD.width / 2, 616, 17, PALETTE.muted, 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(30, 14, 4, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  shadowed(ctx, 'PAUSED', FIELD.width / 2, 330, 72, PALETTE.text, 'center');
  text(ctx, 'Press P or Space to keep running', FIELD.width / 2, 380, 22, PALETTE.muted, 'center');
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(30, 14, 4, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (state.escaped) {
    shadowed(ctx, 'ESCAPED!', FIELD.width / 2, 260, 88, '#7ae08a', 'center');
    text(ctx, 'Giblet slipped through the forest gate. Thanksgiving is cancelled!', FIELD.width / 2, 318, 24, PALETTE.text, 'center');
  } else {
    shadowed(ctx, 'CAUGHT!', FIELD.width / 2, 260, 88, '#ff6a5a', 'center');
    text(ctx, 'The farmer finally got his turkey. Better luck next Thanksgiving.', FIELD.width / 2, 318, 24, PALETTE.text, 'center');
  }
  text(ctx, `SCORE ${Math.floor(state.score)}      DISTANCE ${Math.floor(state.distance)} m`, FIELD.width / 2, 380, 26, PALETTE.text, 'center');
  if (Math.floor(state.score) >= best && best > 0) text(ctx, 'NEW BEST!', FIELD.width / 2, 420, 24, PALETTE.gold, 'center');
  else if (best > 0) text(ctx, `BEST ${best}`, FIELD.width / 2, 420, 22, PALETTE.muted, 'center');
  const blink = Math.floor(state.elapsed * 2) % 2 === 0;
  if (blink) shadowed(ctx, 'PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 500, 26, PALETTE.text, 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.floor(FIELD.width * scale);
    canvas.height = Math.floor(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function draw(state, screen, best, muted = false) {
    fit();
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    drawBackground(ctx, state);
    for (const hay of state.haystacks) {
      if (hay.active) drawHaystack(ctx, hay, state.turkey.hiding);
    }
    for (const corn of state.corns) {
      if (corn.active) drawCorn(ctx, corn);
    }
    for (const item of state.obstacles) {
      if (item.active) drawObstacle(ctx, item);
    }
    const turkey = state.turkey;
    const farmerX = turkey.x - state.farmerGap - 74;
    if (!turkey.hiding) {
      // Flash while invulnerable after a stumble.
      if (turkey.invulnerable <= 0 || Math.floor(state.elapsed * 12) % 2 === 0) {
        drawTurkey(ctx, turkey.x + turkey.width / 2, FIELD.groundY, turkey.width, turkey.height, turkey.runCycle, false, turkey.dashTimer > 0);
      }
    } else {
      drawTurkey(ctx, turkey.x + turkey.width / 2, FIELD.groundY, turkey.width, turkey.height, turkey.runCycle, true, false);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawFarmer(ctx, farmerX + 37, FIELD.groundY, 74, 96, turkey.runCycle);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state, muted);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
