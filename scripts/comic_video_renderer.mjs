import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const SKILL_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { createCanvas, GlobalFonts } = require(path.join(SKILL_DIR, 'node_modules/@napi-rs/canvas'));

const FONT_DIR = path.join(SKILL_DIR, 'assets/fonts');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ArchivoBlack.ttf'), 'ArchivoBlack');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ComicNeue-Bold.ttf'), 'ComicNeue');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Anton.ttf'), 'Anton');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Poppins-ExtraBold.ttf'), 'PoppinsEB');

const W = 1080, H = 1920, FPS = 30;
const projDir = process.argv[2];
const mode = process.argv[3] || 'full';
const argA = Number(process.argv[4] || 0);
const argB = Number(process.argv[5] || 0);

const timings = JSON.parse(fs.readFileSync(path.join(projDir, 'audio/timings.json'), 'utf8'));
const totalDur = timings.totalDuration;
const totalFrames = Math.ceil(totalDur * FPS);

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

const htCanvas = createCanvas(32, 32);
const htx = htCanvas.getContext('2d');
htx.fillStyle = 'rgba(0,0,0,0.16)';
htx.beginPath(); htx.arc(8, 8, 3.2, 0, Math.PI * 2); htx.fill();
htx.beginPath(); htx.arc(24, 24, 3.2, 0, Math.PI * 2); htx.fill();
const htPattern = ctx.createPattern(htCanvas, 'repeat');

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const rand = (seed) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const PALETTES = {
  doom: ['#FFFFFF', '#FACC15', '#166534', '#09090D'],
  beyonders: ['#FDE047', '#9333EA', '#1E1B4B', '#09090D'],
  cosmic: ['#38BDF8', '#4F46E5', '#0F172A', '#09090D'],
  fire: ['#FDE047', '#DC2626', '#1C0A10', '#09090D'],
  emerald: ['#6EE7B7', '#059669', '#064E3B', '#09090D'],
  gold: ['#FEF08A', '#D97706', '#451A03', '#09090D'],
  mystic: ['#FCA5A5', '#991B1B', '#1E1B4B', '#09090D'],
  storm: ['#BAE6FD', '#0369A1', '#082F49', '#09090D'],
};

function drawSpeedlines(cx, cy, count, r0, r1, color, alpha, t, spin = 0.08) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * spin);
  ctx.fillStyle = color; ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const w = 0.018 + rand(i + 7) * 0.03;
    const ri = r0 + rand(i * 3) * 45;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - w * 0.15) * ri, Math.sin(a - w * 0.15) * ri);
    ctx.lineTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1);
    ctx.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1);
    ctx.lineTo(Math.cos(a + w * 0.15) * ri, Math.sin(a + w * 0.15) * ri);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawStars(count, t, color = '#FFFFFF', alpha = 0.72) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand(i * 13.3) * W, y = rand(i * 29.7) * H;
    const r = 1.5 + rand(i * 5.1) * 3.8;
    ctx.globalAlpha = alpha * (0.45 + 0.55 * Math.sin(t * (2 + rand(i) * 2.4) + i));
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSFX(text, x, y, size, color, stroke, angleDeg, pop) {
  if (!text) return;
  const s = 0.58 + 0.42 * easeOut(Math.min(1, pop * 2.5));
  ctx.save(); ctx.translate(x, y); ctx.rotate((angleDeg * Math.PI) / 180); ctx.scale(s, s);
  ctx.font = `900 ${size}px Anton, ArchivoBlack, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#09090D'; ctx.fillText(text, 10, 12);
  ctx.lineWidth = Math.max(8, size * 0.14); ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawDoom(cx, cy, scale, t, god = true) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.fillStyle = god ? '#F8FAFC' : '#15803D';
  ctx.beginPath(); ctx.moveTo(-110, -80); ctx.quadraticCurveTo(-150, 90, -155, 250);
  ctx.lineTo(155, 250); ctx.quadraticCurveTo(150, 90, 110, -80); ctx.quadraticCurveTo(0, -260, -110, -80);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = god ? '#FFFFFF' : '#94A3B8';
  ctx.beginPath(); ctx.moveTo(-48, -145); ctx.lineTo(48, -145); ctx.lineTo(40, -68); ctx.lineTo(0, -45); ctx.lineTo(-40, -68);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = god ? '#38F9A6' : '#FEF08A';
  ctx.beginPath(); ctx.roundRect(-30, -118, 22, 10, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(8, -118, 22, 10, 3); ctx.fill();
  ctx.fillStyle = god ? '#FACC15' : '#22C55E';
  ctx.beginPath(); ctx.arc(-48, -28, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(48, -28, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawIronMan(cx, cy, scale, t, superior = false) {
  ctx.save(); ctx.translate(cx, cy + Math.sin(t * 2.4) * 10); ctx.scale(scale, scale);
  const armor = superior ? '#CBD5E1' : '#DC2626';
  const trim = superior ? '#38BDF8' : '#FACC15';
  const glow = superior ? '#7DD3FC' : '#E0F2FE';
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  // Armored torso
  ctx.fillStyle = armor;
  ctx.beginPath(); ctx.roundRect(-86, -40, 172, 210, 28); ctx.fill(); ctx.stroke();
  // Shoulder plates
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.ellipse(-98, -18, 34, 48, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(98, -18, 34, 48, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Glowing Arc Reactor
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 36, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Helmet
  ctx.fillStyle = armor;
  ctx.beginPath(); ctx.roundRect(-62, -172, 124, 134, 42); ctx.fill(); ctx.stroke();
  // Faceplate
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(-42, -148); ctx.lineTo(42, -148); ctx.lineTo(36, -68); ctx.lineTo(0, -48); ctx.lineTo(-36, -68); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Glowing eyes
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.roundRect(-30, -118, 22, 10, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(8, -118, 22, 10, 3); ctx.fill();
  ctx.restore();
}

function drawCapShield(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.6); ctx.scale(scale, scale);
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8;
  [['#DC2626', 145], ['#FFFFFF', 112], ['#DC2626', 80], ['#1D4ED8', 48]].forEach(([c, r]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (4 * Math.PI / 5);
    const x = Math.cos(a) * 34, y = Math.sin(a) * 34;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawLifeRaft(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy + Math.sin(t * 2.2) * 14); ctx.rotate(-0.18); ctx.scale(scale, scale);
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  // Thruster flames
  ctx.fillStyle = '#F97316';
  ctx.beginPath(); ctx.moveTo(-220, -28); ctx.lineTo(-340 - Math.sin(t * 20) * 28, 0); ctx.lineTo(-220, 28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFE45E';
  ctx.beginPath(); ctx.moveTo(-220, -14); ctx.lineTo(-290 - Math.sin(t * 24) * 18, 0); ctx.lineTo(-220, 14); ctx.closePath(); ctx.fill();
  // Sleek hull
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath(); ctx.moveTo(-220, -48); ctx.lineTo(120, -68); ctx.lineTo(260, 0); ctx.lineTo(120, 68); ctx.lineTo(-220, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Glowing cockpit canopy
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath(); ctx.ellipse(90, -8, 86, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawCitySkyline(yBase, color) {
  ctx.fillStyle = color; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 7;
  const towers = [[40, 140, 320], [180, 110, 440], [290, 160, 560], [450, 140, 380], [590, 150, 620], [740, 130, 460], [870, 170, 340]];
  towers.forEach(([x, w, h]) => {
    ctx.fillRect(x, yBase - h, w, h + 400); ctx.strokeRect(x, yBase - h, w, h + 400);
    ctx.fillStyle = '#FFE45E';
    for (let wy = yBase - h + 30; wy < yBase - 40; wy += 48) {
      for (let wx = x + 22; wx < x + w - 28; wx += 40) ctx.fillRect(wx, wy, 18, 22);
    }
    ctx.fillStyle = color;
  });
}

function drawMaker(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.fillStyle = '#0F172A';
  ctx.beginPath(); ctx.roundRect(-72, -30, 144, 195, 28); ctx.fill(); ctx.stroke();
  // Cyan circuit ribs
  ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-48, 20); ctx.lineTo(48, 20); ctx.moveTo(-48, 65); ctx.lineTo(48, 65); ctx.stroke();
  // Iconic dark dome helmet
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.fillStyle = '#1E293B';
  ctx.beginPath(); ctx.ellipse(0, -108, 68, 84, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Glowing visor slit
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath(); ctx.roundRect(-50, -118, 100, 18, 8); ctx.fill(); ctx.stroke();
  // Smirk
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -68, 22, 0.15, Math.PI * 0.72); ctx.stroke();
  ctx.restore();
}

function drawOwen(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.strokeStyle = '#38F9A6'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 3 + t * (1 + i * 0.25));
    ctx.beginPath(); ctx.ellipse(0, 0, 128, 42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-38, -32, 76, 102, 18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FCD5B5'; ctx.beginPath(); ctx.arc(0, -74, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.moveTo(-36, -84); ctx.lineTo(-20, -118); ctx.lineTo(0, -102); ctx.lineTo(22, -120); ctx.lineTo(36, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38F9A6';
  ctx.beginPath(); ctx.arc(-13, -72, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -72, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawReed(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = '#2563EB'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.roundRect(-64, -30, 128, 170, 28); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 35, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#09090D'; ctx.font = '900 44px ArchivoBlack, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('4', 0, 38);
  ctx.fillStyle = '#FCD5B5'; ctx.beginPath(); ctx.arc(0, -96, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(0, -108, 48, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#09090D';
  ctx.beginPath(); ctx.arc(-16, -92, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -92, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawThanos(cx, cy, scale, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.fillStyle = '#1E3A8A'; ctx.beginPath(); ctx.roundRect(-110, -40, 220, 240, 32); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FACC15'; ctx.fillRect(-110, -40, 220, 48); ctx.strokeRect(-110, -40, 220, 48);
  ctx.fillStyle = '#7E22CE'; ctx.beginPath(); ctx.roundRect(-58, -165, 116, 125, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath(); ctx.roundRect(-34, -124, 22, 10, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(12, -124, 22, 10, 3); ctx.fill();
  ctx.restore();
}

function drawScene(shot, lt, dur, t) {
  const p = clamp(lt / Math.max(0.01, dur));
  const zoom = 1 + 0.05 * easeInOut(p);
  const pal = PALETTES[shot.palette] || PALETTES.doom;
  const motif = shot.motif || 'doom';

  ctx.save();
  ctx.translate(W / 2, H / 2 - 40); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(H / 2 - 40));
  const bg = ctx.createRadialGradient(W / 2, 860, 60, W / 2, 860, 1180);
  bg.addColorStop(0, pal[0]); bg.addColorStop(0.38, pal[1]); bg.addColorStop(0.75, pal[2]); bg.addColorStop(1, pal[3]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawStars(65, t, '#FFF7D6', 0.65);
  drawSpeedlines(W / 2, 860, 42, 165, 1200, '#FFFFFF', 0.18, t, 0.09);
  ctx.fillStyle = htPattern; ctx.fillRect(0, 0, W, H);

  if (motif === 'liferaft') {
    drawLifeRaft(W / 2 - 30, 820, 1.35, t);
    drawLifeRaft(W / 2 + 120, 1050, 0.9, t + 1.4);
  } else if (motif === 'ironman') {
    drawIronMan(W / 2, 920, 1.45, t, false);
  } else if (motif === 'ironman_vs_cap') {
    drawIronMan(290, 920, 1.15, t, true);
    drawCapShield(785, 920, 1.25, t);
    ctx.strokeStyle = '#FFE45E'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(W / 2, 320); ctx.lineTo(W / 2 + 24, 650); ctx.lineTo(W / 2 - 24, 980); ctx.lineTo(W / 2 + 16, 1340); ctx.stroke();
  } else if (motif === 'technopolis') {
    drawCitySkyline(1260, '#1E293B');
    drawIronMan(W / 2, 860, 1.15, t, false);
  } else if (motif === 'maker') {
    drawMaker(W / 2, 920, 1.45, t);
  } else if (motif === 'maker_vs_reed') {
    drawReed(285, 940, 1.2, t);
    drawMaker(795, 930, 1.2, t);
    ctx.strokeStyle = '#FFE45E'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(W / 2, 320); ctx.lineTo(W / 2 + 24, 650); ctx.lineTo(W / 2 - 24, 980); ctx.lineTo(W / 2 + 16, 1340); ctx.stroke();
  } else if (motif === 'maker_sliced') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.4;
      const sx = W / 2 + Math.cos(a) * 280, sy = 880 + Math.sin(a) * 240;
      drawMaker(sx, sy, 0.56, t + i);
    }
    drawOwen(W / 2, 880, 0.95, t);
  } else if (motif === 'cabal') {
    drawLifeRaft(W / 2, 680, 1.1, t);
    drawThanos(310, 1060, 0.85, t);
    drawMaker(770, 1060, 0.85, t);
  } else if (motif === 'owen') {
    drawOwen(W / 2, 920, 1.35, t);
  } else if (motif === 'doom') {
    drawDoom(W / 2, 910, 1.32, t, true);
  } else if (motif === 'multiverse') {
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = ['#38BDF8', '#FACC15', '#38F9A6', '#A855F7', '#F43F5E', '#FFFFFF'][i];
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W / 2, 860, 85 + i * 58 + Math.sin(t * 2 + i) * 10, 0, Math.PI * 2); ctx.stroke();
    }
    drawMaker(W / 2, 890, 0.78, t);
  } else if (motif === 'logan') {
    ctx.save(); ctx.translate(W / 2, 920); ctx.scale(1.25, 1.25);
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    // Leather duster coat
    ctx.fillStyle = '#451A03'; ctx.beginPath(); ctx.roundRect(-105, -20, 210, 240, 24); ctx.fill(); ctx.stroke();
    // Grizzled face + wide brim hat silhouette
    ctx.fillStyle = '#FCD5B5'; ctx.beginPath(); ctx.arc(0, -82, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1E293B'; ctx.fillRect(-38, -72, 76, 30);
    ctx.fillStyle = '#78350F'; ctx.beginPath(); ctx.ellipse(0, -118, 92, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-48, -162, 96, 48, 12); ctx.fill(); ctx.stroke();
    // Glowing eyes
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-24, -88, 16, 7); ctx.fillRect(8, -88, 16, 7);
    // Six adamantium claws
    ctx.fillStyle = '#E2E8F0';
    [-1, 1].forEach((dir) => {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(dir * (95 + i * 22), 90);
        ctx.lineTo(dir * (165 + i * 24), -10 - i * 16);
        ctx.lineTo(dir * (115 + i * 22), 95);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });
    ctx.restore();
  } else if (motif === 'ultron_head') {
    ctx.save(); ctx.translate(W / 2, 920);
    // Crater ground
    ctx.fillStyle = '#7C2D12'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 185, 390, 95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Chrome Ultron head tilted
    ctx.rotate(-0.18 + Math.sin(t * 1.4) * 0.04);
    ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.roundRect(-135, -185, 270, 310, 88); ctx.fill(); ctx.stroke();
    // Crack line
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-45, -185); ctx.lineTo(-15, -90); ctx.lineTo(-55, -20); ctx.stroke();
    // Glowing red visor eyes & grille mouth
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.roundRect(-98, -68, 72, 26, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(26, -68, 72, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.roundRect(-78, 22, 156, 56, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 6;
    for (let x = -42; x <= 42; x += 28) { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, 78); ctx.stroke(); }
    ctx.restore();
  } else if (motif === 'wasteland') {
    // Dramatic desert mesas & broken moon horizon
    ctx.fillStyle = '#B45309'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 1040); ctx.lineTo(220, 740); ctx.lineTo(410, 740); ctx.lineTo(540, 960);
    ctx.lineTo(700, 680); ctx.lineTo(910, 680); ctx.lineTo(W, 1020); ctx.lineTo(W, 1500); ctx.lineTo(0, 1500); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#78350F'; ctx.fillRect(0, 1110, W, 420);
    ctx.fillStyle = '#FEF08A'; ctx.beginPath(); ctx.arc(540, 560, 130, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Tiny lone wanderer silhouette
    ctx.fillStyle = '#09090D'; ctx.fillRect(520, 1030, 40, 95); ctx.beginPath(); ctx.arc(540, 1012, 22, 0, Math.PI * 2); ctx.fill();
  } else if (motif === 'claws_slash') {
    ctx.save(); ctx.translate(W / 2, 890); ctx.rotate(-0.45);
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(-480, i * 110 - 22); ctx.lineTo(480, i * 110 + 18); ctx.lineTo(-480, i * 110 + 36); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'zombies') {
    ctx.fillStyle = '#4ADE80'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 9;
    [160, 340, 540, 740, 920].forEach((x, idx) => {
      const h = 340 + (idx % 2) * 110 + Math.sin(t * 2.5 + idx) * 18;
      ctx.beginPath(); ctx.roundRect(x - 32, 1360 - h, 64, h + 120, 20); ctx.fill(); ctx.stroke();
      for (let f = -1; f <= 1; f++) {
        ctx.beginPath(); ctx.roundRect(x + f * 24 - 10, 1300 - h, 20, 72, 8); ctx.fill(); ctx.stroke();
      }
    });
  } else if (motif === 'sinister') {
    ctx.save(); ctx.translate(W / 2, 920); ctx.scale(1.25, 1.25);
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    // Tattered ribbon cape
    ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.moveTo(-120, -90); ctx.lineTo(-190, 240); ctx.lineTo(0, 190); ctx.lineTo(190, 240); ctx.lineTo(120, -90); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Pale face
    ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.roundRect(-58, -170, 116, 135, 32); ctx.fill(); ctx.stroke();
    // Iconic red forehead diamond
    ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(22, -130); ctx.lineTo(0, -98); ctx.lineTo(-22, -130); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Glowing red eyes & sharp smirk
    ctx.fillStyle = '#EF4444'; ctx.fillRect(-36, -108, 22, 10); ctx.fillRect(14, -108, 22, 10);
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -68, 24, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  } else if (motif === 'dna_helix') {
    for (let i = 0; i < 16; i++) {
      const y = 380 + i * 62;
      const x1 = W / 2 + Math.sin(t * 2.2 + i * 0.55) * 185;
      const x2 = W / 2 - Math.sin(t * 2.2 + i * 0.55) * 185;
      ctx.strokeStyle = '#38F9A6'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      ctx.fillStyle = '#EF4444'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x1, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(x2, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (motif === 'sinister_court') {
    ctx.fillStyle = '#7F1D1D'; ctx.fillRect(0, 0, 175, H); ctx.fillRect(W - 175, 0, 175, H);
    ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 8;
    [250, 540, 830].forEach((x) => { ctx.fillRect(x - 45, 420, 90, 980); ctx.strokeRect(x - 45, 420, 90, 980); });
    // Glowing red diamonds watching from shadows
    [[250, 620], [540, 560], [830, 620]].forEach(([x, y]) => {
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 24); ctx.lineTo(x - 18, y); ctx.closePath(); ctx.fill();
    });
  } else if (motif === 'helicarrier_fall') {
    ctx.save(); ctx.translate(W / 2, 820); ctx.rotate(0.28 + Math.sin(t * 2) * 0.03);
    ctx.fillStyle = '#475569'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(-410, -90, 820, 180, 24); ctx.fill(); ctx.stroke();
    // Burning turbines
    [-280, 0, 280].forEach((tx) => {
      ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.arc(tx, 90, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE45E'; ctx.beginPath(); ctx.arc(tx, 90, 28, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  } else if (motif === 'shield_broken') {
    ctx.save(); ctx.translate(W / 2, 920);
    drawCapShield(0, 0, 1.85, 0);
    // Jagged fracture crack
    ctx.strokeStyle = '#09090D'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(-25, -260); ctx.lineTo(20, -60); ctx.lineTo(-40, 90); ctx.lineTo(35, 265); ctx.stroke();
    ctx.restore();
  } else if (motif === 'white_flash') {
    const r = 180 + (Math.sin(t * 3) * 0.5 + 0.5) * 280;
    const g = ctx.createRadialGradient(W / 2, 860, 20, W / 2, 860, r);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.55, 'rgba(255,250,210,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, 860, r, 0, Math.PI * 2); ctx.fill();
    drawStars(90, t, '#FFFFFF', 0.9);
  } else if (motif === 'portal_616') {
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = ['#38BDF8', '#FFE45E', '#FFFFFF', '#A855F7'][i % 4];
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(W / 2, 860, 60 + i * 52, t * (i % 2 === 0 ? 0.6 : -0.6), t * (i % 2 === 0 ? 0.6 : -0.6) + Math.PI * 1.45); ctx.stroke();
    }
    drawCitySkyline(1260, '#0F172A');
  } else if (motif === 'logan_sunrise') {
    // Warm golden sunrise over city + lone Logan silhouette (NO Maker/other heroes)
    const sg = ctx.createRadialGradient(W / 2, 920, 40, W / 2, 920, 420);
    sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(0.4, '#FFE45E'); sg.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W / 2, 920, 420, 0, Math.PI * 2); ctx.fill();
    drawCitySkyline(1260, '#1E293B');
    // Hat + duster silhouette in foreground
    ctx.fillStyle = '#09090D';
    ctx.beginPath(); ctx.roundRect(W / 2 - 48, 1080, 96, 175, 22); ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2, 1042, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(W / 2, 1020, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (motif === 'sinister_clones') {
    // Six pure Mister Sinister clone tubes (NO Maker/Owen)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const tx = 220 + c * 320, ty = 640 + r * 430;
        ctx.fillStyle = 'rgba(56,249,166,0.18)'; ctx.strokeStyle = '#38F9A6'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.roundRect(tx - 95, ty - 140, 190, 290, 48); ctx.fill(); ctx.stroke();
        // Sinister head + red forehead diamond inside each tube
        ctx.fillStyle = '#E2E8F0'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect(tx - 40, ty - 65, 80, 92, 24); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.moveTo(tx, ty - 58); ctx.lineTo(tx + 14, ty - 34); ctx.lineTo(tx, ty - 10); ctx.lineTo(tx - 14, ty - 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0F172A'; ctx.fillRect(tx - 48, ty + 32, 96, 86);
      }
    }
  } else if (motif === 'doom_wrath') {
    drawSpeedlines(W / 2, 860, 48, 130, 1200, '#38F9A6', 0.3, t, 0.25);
    drawDoom(W / 2, 920, 1.38, t, true);
    ctx.strokeStyle = '#38F9A6'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(180, 380); ctx.lineTo(390, 740); ctx.lineTo(280, 920); ctx.lineTo(540, 1240); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(900, 380); ctx.lineTo(690, 740); ctx.lineTo(800, 920); ctx.lineTo(540, 1240); ctx.stroke();
  } else if (motif === 'sinister_ruins') {
    // Crumbling gothic towers in fire + 1 glowing surviving red diamond
    ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(120, 1380); ctx.lineTo(180, 760); ctx.lineTo(310, 860); ctx.lineTo(350, 1380); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(730, 1380); ctx.lineTo(790, 700); ctx.lineTo(940, 830); ctx.lineTo(970, 1380); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.arc(540, 1180, 220, Math.PI, 0); ctx.fill();
    // Glowing surviving red diamond emblem
    ctx.fillStyle = '#EF4444'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(540, 620); ctx.lineTo(605, 720); ctx.lineTo(540, 820); ctx.lineTo(475, 720); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    drawDoom(W / 2, 910, 1.25, t, true);
  }

  drawSFX(shot.sfxText || '', W / 2, 415, 118, '#FFE45E', '#09090D', -4, p * 1.5);
  ctx.restore();
}

function drawChrome(shot, t) {
  ctx.strokeStyle = '#09090D'; ctx.lineWidth = 28; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = '#FFE45E'; ctx.lineWidth = 6; ctx.strokeRect(28, 28, W - 56, H - 56);
  const prog = clamp(t / totalDur);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(54, 48, W - 108, 12);
  ctx.fillStyle = '#FFE45E'; ctx.fillRect(54, 48, (W - 108) * prog, 12);

  ctx.save(); ctx.translate(64, 72); ctx.rotate(-0.035);
  ctx.font = '900 32px Anton, ArchivoBlack, sans-serif';
  const bw = Math.max(190, ctx.measureText(shot.badge).width + 54);
  ctx.fillStyle = '#09090D'; ctx.fillRect(8, 8, bw, 58);
  ctx.fillStyle = '#EF4444'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 7;
  ctx.fillRect(0, 0, bw, 58); ctx.strokeRect(0, 0, bw, 58);
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(shot.badge, bw / 2, 31);
  ctx.restore();

  ctx.save(); ctx.translate(W / 2, 185);
  ctx.font = '900 54px ArchivoBlack, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#09090D'; ctx.fillText(shot.title, 7, 8);
  ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.strokeStyle = '#09090D'; ctx.strokeText(shot.title, 0, 0);
  ctx.fillStyle = '#FFE45E'; ctx.fillText(shot.title, 0, 0);
  ctx.restore();

  const boxX = 56, boxY = 1495, boxW = W - 112, boxH = 290;
  ctx.fillStyle = '#09090D'; ctx.fillRect(boxX + 12, boxY + 12, boxW, boxH);
  ctx.fillStyle = '#FFFBEB'; ctx.strokeStyle = '#09090D'; ctx.lineWidth = 10;
  ctx.fillRect(boxX, boxY, boxW, boxH); ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.fillStyle = '#FFE45E'; ctx.fillRect(boxX + 5, boxY + 5, boxW - 10, 16);

  const words = shot.text.split(/\s+/);
  const spProg = clamp((t - shot.speechStart) / Math.max(0.2, shot.speechEnd - shot.speechStart));
  const activeIdx = Math.min(words.length - 1, Math.floor(spProg * words.length));
  const winSize = 11, startW = Math.floor(activeIdx / winSize) * winSize;
  const shown = words.slice(startW, startW + winSize);

  ctx.font = '700 46px ComicNeue, PoppinsEB, sans-serif'; ctx.textBaseline = 'middle';
  const maxLineW = boxW - 84, spaceW = ctx.measureText(' ').width;
  const lines = []; let cur = [], curW = 0;
  for (let i = 0; i < shown.length; i++) {
    const ww = ctx.measureText(shown[i]).width;
    if (cur.length && curW + spaceW + ww > maxLineW) {
      lines.push(cur); cur = [{ text: shown[i], idx: startW + i, w: ww }]; curW = ww;
    } else {
      cur.push({ text: shown[i], idx: startW + i, w: ww }); curW += (cur.length > 1 ? spaceW : 0) + ww;
    }
  }
  if (cur.length) lines.push(cur);

  const lineH = 62, startY = boxY + 150 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((ln, li) => {
    const totalW = ln.reduce((s, it) => s + it.w, 0) + spaceW * (ln.length - 1);
    let x = W / 2 - totalW / 2; const y = startY + li * lineH;
    ln.forEach((it) => {
      if (it.idx === activeIdx) { ctx.fillStyle = '#FFE45E'; ctx.fillRect(x - 6, y - 28, it.w + 12, 54); ctx.fillStyle = '#09090D'; }
      else if (it.idx < activeIdx) ctx.fillStyle = '#09090D';
      else ctx.fillStyle = '#64748B';
      ctx.textAlign = 'left'; ctx.fillText(it.text, x, y);
      x += it.w + spaceW;
    });
  });
}

function getShotAt(t) {
  for (const s of timings.shots) if (t >= s.start && t < s.end) return s;
  return timings.shots[timings.shots.length - 1];
}

if (mode === 'info') {
  console.log(JSON.stringify({ totalFrames, totalDur, fps: FPS }));
} else {
  const fStart = mode === 'range' ? argA : 0;
  const fEnd = mode === 'range' ? Math.min(totalFrames, argB) : totalFrames;
  for (let fi = fStart; fi < fEnd; fi++) {
    const t = fi / FPS, shot = getShotAt(t), lt = Math.max(0, t - shot.start);
    ctx.clearRect(0, 0, W, H);
    drawScene(shot, lt, shot.duration, t);
    if (lt < 0.14 && shot.shot > 1) {
      ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = (1 - lt / 0.14) * 0.6;
      ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    drawChrome(shot, t);
    const buf = canvas.data();
    if (!process.stdout.write(buf)) await new Promise((r) => process.stdout.once('drain', r));
  }
}
