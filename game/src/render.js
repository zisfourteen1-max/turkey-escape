// Every pixel of Gobble Dash, drawn on one canvas: the autumn farmyard, the barn
// and the kitchen, the turkey, the chasing farmer, the oven, the knives and the
// HUD. Nothing is loaded from anywhere — all art is drawn here, each frame.
import { FIELD, PALETTE, STAGES, TURKEY, ESCAPE_DISTANCE, FONT, FONT_DISPLAY } from './config.js';
import { stageFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state) {
    const stage = STAGES[state.stage];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = '#fff0b0';
    ctx.beginPath();
    ctx.arc(1060, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 176, 0.35)';
    ctx.beginPath();
    ctx.arc(1060, 110, 78, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 248, 230, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + state.time * 12 + state.scroll * 0.08) % 1500) - 110;
      const cy = 70 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFarHills(state) {
    const stage = STAGES[state.stage];
    ctx.fillStyle = stage.far;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 70 - Math.sin((x + state.scroll * 0.3) * 0.006) * 46;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    if (state.stage === 2) {
      // Kitchen wall and window instead of open hills.
      ctx.fillStyle = '#c98a4a';
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = '#8a5a30';
      for (let y = 0; y < FIELD.groundY; y += 64) ctx.fillRect(0, y, FIELD.width, 3);
      ctx.fillStyle = '#ffe9b0';
      roundRect(ctx, 880, 90, 260, 190, 12);
      ctx.fill();
      ctx.fillStyle = '#7ec8e8';
      roundRect(ctx, 896, 106, 228, 158, 8);
      ctx.fill();
      ctx.fillStyle = '#fff0b0';
      ctx.beginPath();
      ctx.arc(1000, 150, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e3a26';
      ctx.fillRect(1004, 106, 8, 158);
      ctx.fillRect(896, 180, 228, 8);
    }
  }

  function drawDecoration(state, deco) {
    const s = deco.scale;
    const x = deco.x;
    const ground = FIELD.groundY;
    ctx.save();
    if (deco.kind === 'tree') {
      ctx.fillStyle = '#6e4a2e';
      ctx.fillRect(x - 6 * s, ground - 110 * s, 12 * s, 110 * s);
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.arc(x, ground - 140 * s, 46 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath();
      ctx.arc(x - 28 * s, ground - 118 * s, 30 * s, 0, Math.PI * 2);
      ctx.arc(x + 28 * s, ground - 118 * s, 30 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (deco.kind === 'barn') {
      ctx.fillStyle = '#a03a28';
      ctx.fillRect(x - 70 * s, ground - 130 * s, 140 * s, 130 * s);
      ctx.fillStyle = '#7a2a1c';
      ctx.beginPath();
      ctx.moveTo(x - 82 * s, ground - 130 * s);
      ctx.lineTo(x, ground - 190 * s);
      ctx.lineTo(x + 82 * s, ground - 130 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5e2014';
      ctx.fillRect(x - 26 * s, ground - 84 * s, 52 * s, 84 * s);
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 26 * s, ground - 84 * s);
      ctx.lineTo(x + 26 * s, ground);
      ctx.moveTo(x + 26 * s, ground - 84 * s);
      ctx.lineTo(x - 26 * s, ground);
      ctx.stroke();
    } else if (deco.kind === 'pumpkin') {
      ctx.fillStyle = '#e8761e';
      ctx.beginPath();
      ctx.ellipse(x, ground - 16 * s, 26 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c85a10';
      ctx.beginPath();
      ctx.ellipse(x - 12 * s, ground - 16 * s, 8 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 12 * s, ground - 16 * s, 8 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(x - 3 * s, ground - 42 * s, 6 * s, 14 * s);
    } else if (deco.kind === 'fencepost') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x - 5 * s, ground - 56 * s, 10 * s, 56 * s);
      ctx.fillRect(x - 46 * s, ground - 48 * s, 92 * s, 7 * s);
      ctx.fillRect(x - 46 * s, ground - 28 * s, 92 * s, 7 * s);
    } else if (deco.kind === 'bush') {
      ctx.fillStyle = '#5d7f3e';
      ctx.beginPath();
      ctx.arc(x, ground - 18 * s, 30 * s, 0, Math.PI * 2);
      ctx.arc(x + 26 * s, ground - 12 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (deco.kind === 'pan') {
      ctx.fillStyle = '#3a3a42';
      ctx.beginPath();
      ctx.arc(x, 210, 34 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#55555e';
      ctx.beginPath();
      ctx.arc(x, 210, 24 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 30 * s, 204, 44 * s, 10 * s);
    } else if (deco.kind === 'tile') {
      ctx.fillStyle = 'rgba(255, 233, 176, 0.25)';
      ctx.fillRect(x, 320, 90, 60);
    }
    ctx.restore();
  }

  function drawGround(state) {
    const stage = STAGES[state.stage];
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Scrolling ground texture: stones, straw and floorboards.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 97 - state.scroll) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.groundY + 34 + (i % 3) * 16, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The freedom gate far ahead: a green forest arch at the end of the run.
    const gateX = FIELD.width - ((ESCAPE_DISTANCE - state.distance) * 12) + 500;
    if (gateX < FIELD.width + 200 && gateX > -200) {
      ctx.fillStyle = '#2e6b34';
      roundRect(ctx, gateX - 70, FIELD.groundY - 210, 140, 210, 18);
      ctx.fill();
      ctx.fillStyle = '#7ddb5a';
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('FOREST', gateX, FIELD.groundY - 170);
      ctx.fillText('FREEDOM!', gateX, FIELD.groundY - 142);
      ctx.fillStyle = '#1d4a22';
      ctx.beginPath();
      ctx.arc(gateX, FIELD.groundY - 60, 34, Math.PI, 0);
      ctx.fill();
    }
  }

  /** The turkey, drawn facing right, mid-stride. `t` is the run-cycle phase. */
  function drawTurkey(x, y, t, sliding, hiding, blink) {
    ctx.save();
    ctx.translate(x, y);
    if (hiding) {
      // Only the tail feathers poke out of the haystack.
      ctx.fillStyle = PALETTE.tail[2];
      for (let i = -2; i <= 2; i += 1) {
        ctx.save();
        ctx.translate(i * 12, -8);
        ctx.rotate(i * 0.28);
        ctx.beginPath();
        ctx.ellipse(0, -18, 9, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    const bob = sliding ? 0 : Math.abs(Math.sin(t)) * 5;
    const legSwing = sliding ? 0 : Math.sin(t) * 14;
    ctx.translate(0, -bob);
    // Tail fan, fanned wide behind.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-26, 8);
      ctx.rotate(-0.5 + (i + 2) * 0.32);
      ctx.fillStyle = PALETTE.tail[i + 2];
      ctx.beginPath();
      ctx.ellipse(0, -26, 10, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(0, -48, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs, scissoring as it runs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 52);
    ctx.lineTo(-6 + legSwing, 62);
    ctx.moveTo(10, 52);
    ctx.lineTo(10 - legSwing, 62);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(4, 26, 38, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(0, 28, 22, 15, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(30, -6, 12, 26);
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(40, -12, 14, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle and eye.
    ctx.fillStyle = '#f2a13c';
    ctx.beginPath();
    ctx.moveTo(52, -14);
    ctx.lineTo(66, -9);
    ctx.lineTo(52, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(46, 2, 5, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    if (!blink) {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(44, -15, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(45.5, -16.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** The farmer, chasing from the left with his pitchfork. `mood` sets his pace. */
  function drawFarmer(state) {
    const pursuit = state.pursuit;
    // He closes in from the left edge as pursuit rises, but his pitchfork never
    // reaches past the turkey: at full pursuit he stops just behind it.
    const x = -40 + (pursuit / 100) * (state.x - 100);
    const y = FIELD.groundY;
    const t = state.farmerAnim;
    const run = state.farmerMood === 'sprint' ? 1.4 : state.farmerMood === 'run' ? 1 : 0.6;
    const legSwing = Math.sin(t) * 16 * run;
    ctx.save();
    ctx.translate(x, y);
    // Legs.
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -18, -118, 44, 70, 10);
    ctx.fill();
    ctx.fillStyle = '#4a6b8a';
    ctx.fillRect(-14, -82, 36, 34);
    ctx.fillStyle = '#c9a13c';
    ctx.fillRect(-14, -82, 36, 6);
    // Arms reaching forward, one gripping the pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(20, -104);
    ctx.lineTo(44, -78 + Math.sin(t) * 4);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8a8a92';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, -140);
    ctx.lineTo(46, -60);
    ctx.moveTo(36, -140);
    ctx.lineTo(36, -118);
    ctx.moveTo(46, -140);
    ctx.lineTo(46, -118);
    ctx.moveTo(56, -140);
    ctx.lineTo(56, -118);
    ctx.moveTo(36, -118);
    ctx.lineTo(56, -118);
    ctx.stroke();
    // Head, beard, nose and hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(4, -134, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(8, -122, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#d98a5a';
    ctx.beginPath();
    ctx.arc(20, -134, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(10, -140, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(4, -148, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-12, -168, 32, 20);
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(-12, -150, 32, 5);
    // Anger mark when he is close.
    if (pursuit > 60) {
      ctx.strokeStyle = PALETTE.danger;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(30, -176);
      ctx.lineTo(36, -164);
      ctx.lineTo(30, -158);
      ctx.moveTo(44, -176);
      ctx.lineTo(38, -164);
      ctx.lineTo(44, -158);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawObstacle(o) {
    ctx.save();
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(o.x, o.y + 8, 8, o.h - 8);
      ctx.fillRect(o.x + o.w - 8, o.y + 8, 8, o.h - 8);
      ctx.fillRect(o.x, o.y + 14, o.w, 9);
      ctx.fillRect(o.x, o.y + 40, o.w, 9);
      ctx.fillStyle = '#a06a38';
      ctx.fillRect(o.x, o.y, o.w, 10);
    } else if (o.kind === 'hay') {
      ctx.fillStyle = '#d9a83c';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b5852a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 8, o.h / 2 - 8 - Math.abs(i) * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff3d6';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('H: HIDE', o.x + o.w / 2, o.y - 8);
    } else if (o.kind === 'crate') {
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + o.w, o.y + o.h);
      ctx.moveTo(o.x + o.w, o.y);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.stroke();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5a9ec9';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2 - 14, o.y + o.h / 2 - 2, 22, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, o.x, o.y, o.w, o.h, 8);
      ctx.fill();
      ctx.fillStyle = '#2e2e34';
      roundRect(ctx, o.x + 14, o.y + 44, o.w - 28, 46, 6);
      ctx.fill();
      // Fire glowing in the oven window.
      const flick = 0.7 + Math.sin(stateTime() * 9 + o.x) * 0.3;
      ctx.fillStyle = PALETTE.ovenFire[0];
      ctx.globalAlpha = flick;
      ctx.beginPath();
      ctx.moveTo(o.x + 24, o.y + 86);
      ctx.quadraticCurveTo(o.x + o.w / 2, o.y + 44, o.x + o.w - 24, o.y + 86);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c9c9d2';
      ctx.fillRect(o.x + 10, o.y + 12, o.w - 20, 8);
      ctx.fillStyle = '#ff5347';
      ctx.beginPath();
      ctx.arc(o.x + o.w - 18, o.y + 30, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', o.x + o.w / 2, o.y - 10);
    } else if (o.kind === 'pot') {
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + 18, o.w / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(o.x, o.y + 14, o.w, o.h - 18);
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + 14, o.w / 2 - 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2 - 8, o.y - 14, 6, 0, Math.PI * 2);
      ctx.arc(o.x + o.w / 2 + 10, o.y - 26, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPickup(p) {
    const bobY = p.y + Math.sin(p.bob) * 5;
    ctx.save();
    if (p.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(p.x + 17, bobY + 17, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c99420';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(p.x + 13 + i * 7, bobY + 6, 2, 22);
      }
      ctx.fillStyle = '#5d8a2e';
      ctx.fillRect(p.x + 14, bobY + 30, 6, 8);
    } else if (p.kind === 'feather') {
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(p.x + 17, bobY + 17, 9, 18, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c99420';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 17, bobY + 2);
      ctx.lineTo(p.x + 17, bobY + 34);
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.heart;
      ctx.beginPath();
      ctx.arc(p.x + 10, bobY + 12, 9, 0, Math.PI * 2);
      ctx.arc(p.x + 24, bobY + 12, 9, 0, Math.PI * 2);
      ctx.moveTo(p.x + 2, bobY + 16);
      ctx.lineTo(p.x + 17, bobY + 34);
      ctx.lineTo(p.x + 32, bobY + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.spin);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-22, -5);
    ctx.lineTo(12, -5);
    ctx.lineTo(24, 0);
    ctx.lineTo(12, 5);
    ctx.lineTo(-22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-34, -6, 14, 12);
    ctx.restore();
    // A red warning arrow while a fresh knife is in the air.
    if (k.x > FIELD.width - 260) {
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2b180c';
      ctx.strokeText('KNIFE!', FIELD.width - 18, k.y - 26);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillText('KNIFE!', FIELD.width - 18, k.y - 26);
    }
  }

  function drawHud(state, best, alerts) {
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 14, 12, FIELD.width - 28, 64, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, 14, 12, FIELD.width - 28, 64, 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 34, 52);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 300, 50);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(STAGES[state.stage].name, 560, 50);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 760 + i * 36;
      ctx.fillStyle = i < state.lives ? PALETTE.heart : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx, 40, 9, 0, Math.PI * 2);
      ctx.arc(hx + 14, 40, 9, 0, Math.PI * 2);
      ctx.moveTo(hx - 6, 44);
      ctx.lineTo(hx + 7, 60);
      ctx.lineTo(hx + 20, 44);
      ctx.closePath();
      ctx.fill();
    }
    // Farmer pursuit meter: the farmer icon chases the turkey icon.
    ctx.fillStyle = PALETTE.hudBar;
    roundRect(ctx, 900, 30, 300, 26, 13);
    ctx.fill();
    const frac = state.pursuit / 100;
    const grad = ctx.createLinearGradient(900, 0, 1200, 0);
    grad.addColorStop(0, '#7ddb5a');
    grad.addColorStop(0.6, '#f2c94c');
    grad.addColorStop(1, '#ff5347');
    ctx.fillStyle = grad;
    roundRect(ctx, 902, 32, 296 * frac, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('FARMER', 1050, 24);
    // Turkey icon at the safe end, farmer icon riding the meter.
    ctx.fillStyle = '#8a5230';
    ctx.beginPath();
    ctx.arc(1196, 44, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.arc(1196, 36, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f3d';
    ctx.beginPath();
    ctx.arc(904 + 296 * frac, 44, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6b2f';
    ctx.fillRect(904 + 296 * frac - 9, 32, 18, 5);
    // Dash stamina bar.
    ctx.fillStyle = PALETTE.hudBar;
    roundRect(ctx, 34, 84, 180, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7ec8e8';
    if (state.stamina <= 20) ctx.fillStyle = PALETTE.danger;
    roundRect(ctx, 36, 86, 176 * (state.stamina / 100), 8, 4);
    ctx.fill();
    // Labels under the bar sit on the sky, so they are dark, not pale.
    ctx.fillStyle = '#2b180c';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('DASH (SHIFT)', 220, 96);
    if (best > 0) {
      ctx.fillStyle = '#2b180c';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`BEST ${best}`, FIELD.width - 34, 100);
    }
    // Flash messages (hit, stage change, hidden) — not over the end panel.
    if (alerts && state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(43, 24, 12, 0.85)';
      const w = ctx.measureText(state.message).width + 40;
      roundRect(ctx, (FIELD.width - w) / 2, 108, w, 40, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 135);
    }
    // "He's close!" warning, on a dark pill so it reads on any sky — not over the end panel.
    if (alerts && state.pursuit > 75) {
      const pulse = 0.75 + Math.sin(state.time * 8) * 0.25;
      const warning = 'RUN! THE FARMER IS RIGHT BEHIND YOU!';
      ctx.font = `bold 30px ${FONT_DISPLAY}`;
      const w = ctx.measureText(warning).width + 44;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(60, 12, 8, 0.85)';
      roundRect(ctx, (FIELD.width - w) / 2, 158, w, 44, 14);
      ctx.fill();
      ctx.fillStyle = '#ffb3ab';
      ctx.textAlign = 'center';
      ctx.fillText(warning, FIELD.width / 2, 190);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    // Dim the farm behind the menu.
    ctx.fillStyle = 'rgba(30, 16, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 190, 70, 900, 580, 24);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, 190, 70, 900, 580, 24);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = `bold 84px ${FONT_DISPLAY}`;
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText("A Turkey's Great Escape", FIELD.width / 2, 238);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer has the oven hot and the carving', FIELD.width / 2, 290);
    ctx.fillText('knife sharp. Run 1500 m through the farmyard, the barn and the', FIELD.width / 2, 318);
    ctx.fillText('kitchen — and make it to the forest before he catches you!', FIELD.width / 2, 346);
    // Controls.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('SPACE / CLICK — jump      ↓ — slide      SHIFT — dash      H — hide in hay', FIELD.width / 2, 400);
    ctx.fillText('← → — lean      P — pause      M — mute', FIELD.width / 2, 432);
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Corn slows the farmer down  •  Golden feather +50  •  Heart +1 life', FIELD.width / 2, 472);
    // Start prompt, always shown so a screenshot never catches it off.
    ctx.fillStyle = '#7ddb5a';
    ctx.font = `bold 34px ${FONT_DISPLAY}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 540);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 590);
    }
    ctx.fillStyle = 'rgba(232, 201, 143, 0.8)';
    ctx.font = `15px ${FONT}`;
    ctx.fillText('An original game — no turkeys were harmed in the making of this escape.', FIELD.width / 2, 626);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 16, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `bold 64px ${FONT_DISPLAY}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Press P or Space to keep running', FIELD.width / 2, 380);
  }

  function drawOver(state, best) {
    ctx.fillStyle = state.escaped ? 'rgba(20, 60, 24, 0.55)' : 'rgba(60, 12, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 240, 130, 800, 460, 24);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, 240, 130, 800, 460, 24);
    ctx.stroke();
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#7ddb5a';
      ctx.font = `bold 76px ${FONT_DISPLAY}`;
      ctx.fillText('ESCAPED!', FIELD.width / 2, 250);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('The turkey made it to the forest — no Thanksgiving dinner today!', FIELD.width / 2, 300);
      ctx.fillStyle = '#7ddb5a';
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('Free at last — gobble gobble!', FIELD.width / 2, 380);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 76px ${FONT_DISPLAY}`;
      ctx.fillText('CAUGHT!', FIELD.width / 2, 250);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText(state.reason === 'caught' && state.lives <= 0
        ? 'The farmer finally got his turkey. The oven was already hot...'
        : 'The farmer caught up — dinner is served. Better luck next run!', FIELD.width / 2, 300);
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('The oven stays hot. Run again!', FIELD.width / 2, 380);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`Score ${Math.floor(state.score)}    Distance ${Math.floor(state.distance)} m`, FIELD.width / 2, 440);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Corn streak ${state.bestCombo}  •  Stage reached: ${STAGES[state.stage].name}  •  Best ${Math.max(best, Math.floor(state.score))}`, FIELD.width / 2, 476);
    if (Math.sin(state.time * 4) > -0.9) {
      ctx.fillStyle = '#7ddb5a';
      ctx.font = `bold 30px ${FONT_DISPLAY}`;
      ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 540);
    }
  }

  // render.js needs the world's clock for the oven flicker; the world object is
  // passed in through draw(), so this reads the module-level time set there.
  let currentTime = 0;
  function stateTime() {
    return currentTime;
  }

  function draw(state, screen, best) {
    currentTime = state.time;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(state);
    drawFarHills(state);
    for (const deco of state.decorations) drawDecoration(state, deco);
    drawGround(state);
    for (const obstacle of state.obstacles) drawObstacle(obstacle);
    for (const pickup of state.pickups) drawPickup(pickup);
    for (const knife of state.knives) drawKnife(knife);
    const blink = Math.floor(state.time * 1.4) % 4 === 0;
    // While invulnerable the turkey blinks but never vanishes outright.
    const flicker = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    if (flicker) ctx.globalAlpha = 0.35;
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawFarmer(state);
    }
    drawTurkey(state.x, state.y, state.runCycle, state.sliding, state.hiding, blink);
    ctx.restore();
    if (screen === SCREEN_TITLE) {
      // On the title screen the turkey runs in place, centre stage.
      drawTitle(state, best);
    } else if (screen === SCREEN_PLAY) {
      drawHud(state, best, true);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best, true);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, best, false);
      drawOver(state, best);
    }
  }

  return { draw, fit };
}
