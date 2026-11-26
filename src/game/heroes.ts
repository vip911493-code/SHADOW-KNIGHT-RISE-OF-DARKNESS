import { HeroEquippedCustom, getCustomOptionDef } from './customization';
import { HeroDef, WeaponKind } from './types';

export const HEROES: HeroDef[] = [
  {
    id: 'blood-fist',
    name: 'Blood Fist',
    unlockCost: 0,
    color: '#ff3b3b',
    bgTop: '#3a2a30',
    bgBottom: '#7a4a50',
    weapon: 'fist',
    baseHp: 2800,
    moveSpeed: 265,
    skills: [
      { name: 'Rush Punch', kind: 'rush', icon: '➤' },
      { name: 'Burst Ring', kind: 'ring', icon: '◎' },
      { name: 'Ground Spikes', kind: 'spikes', icon: '✸' },
    ],
    roleHint: 'Crimson brawler · 2800 HP',
  },
  {
    id: 'void-reaper',
    name: 'Void Reaper',
    unlockCost: 0,
    color: '#c050ff',
    bgTop: '#2a2048',
    bgBottom: '#6a5a9a',
    weapon: 'scythe',
    baseHp: 2400,
    moveSpeed: 280,
    skills: [
      { name: 'Void Beam', kind: 'beam', dmg: 120, thickness: 36, icon: '✦' },
      { name: 'Dark Vortex', kind: 'pull', icon: '❖' },
      { name: 'Soul Darts', kind: 'homing', icon: '✧' },
    ],
    roleHint: 'Umbral scythemaster · 2400 HP',
  },
  {
    id: 'sun-monk',
    name: 'Sun Monk',
    unlockCost: 150,
    color: '#ffb830',
    bgTop: '#4a3a30',
    bgBottom: '#a08a60',
    weapon: 'staff',
    baseHp: 2600,
    moveSpeed: 265,
    skills: [
      { name: 'Solar Beam', kind: 'beam', dmg: 90, thickness: 72, icon: '☀' },
      { name: 'Holy Nova', kind: 'nova', icon: '✚' },
      { name: 'Fire Orbs', kind: 'orbs', icon: '✹' },
    ],
    roleHint: 'Radiant polearm · 2600 HP',
  },
  {
    id: 'frost-gunner',
    name: 'Frost Gunner',
    unlockCost: 250,
    color: '#38c8ff',
    bgTop: '#1a2640',
    bgBottom: '#3a5a80',
    weapon: 'gun',
    baseHp: 2200,
    moveSpeed: 280,
    skills: [
      { name: 'Ice Beam', kind: 'icebeam', icon: '❄' },
      { name: 'Frost Ring', kind: 'freeze', icon: '◎' },
      { name: 'Ice Volley', kind: 'volley', icon: '≡' },
    ],
    roleHint: 'Ranged marksman · 2200 HP',
  },
  {
    id: 'jade-samurai',
    name: 'Jade Samurai',
    unlockCost: 400,
    color: '#2dffc0',
    bgTop: '#2a3a38',
    bgBottom: '#6a8a80',
    weapon: 'blade',
    baseHp: 2200,
    moveSpeed: 320,
    skills: [
      { name: 'Wind Slash', kind: 'wave', icon: '☽' },
      { name: 'Spirit Guard', kind: 'guard', icon: '◈' },
      { name: 'Blade Rain', kind: 'rain', icon: '⇊' },
    ],
    roleHint: 'Swift swordsman · 2200 HP',
  },
  {
    id: 'fire-knight',
    name: 'Fire Knight',
    unlockCost: 500,
    color: '#ff6a1a',
    bgTop: '#3d1a0d',
    bgBottom: '#8c3c16',
    weapon: 'sword',
    baseHp: 2700,
    moveSpeed: 275,
    skills: [
      { name: 'Flame Slash', kind: 'flameslash', icon: '🔥' },
      { name: 'Meteor Drop', kind: 'meteor', icon: '☄' },
      { name: 'Inferno Aura', kind: 'inferno', icon: '☼' },
    ],
    roleHint: 'Blazing knight · 2700 HP',
  },
  {
    id: 'ice-ninja',
    name: 'Ice Ninja',
    unlockCost: 600,
    color: '#66e0ff',
    bgTop: '#12293d',
    bgBottom: '#2d6180',
    weapon: 'daggers',
    baseHp: 2000,
    moveSpeed: 345,
    skills: [
      { name: 'Frost Shuriken', kind: 'shuriken', icon: '✶' },
      { name: 'Shadow Blink', kind: 'blink', icon: '⚡' },
      { name: 'Blizzard', kind: 'blizzard', icon: '❆' },
    ],
    roleHint: 'Fast assassin · 2000 HP',
  },
  {
    id: 'thunder-king',
    name: 'Thunder King',
    unlockCost: 800,
    color: '#ffd726',
    bgTop: '#332a0c',
    bgBottom: '#78611a',
    weapon: 'hammer',
    baseHp: 3000,
    moveSpeed: 255,
    skills: [
      { name: 'Storm Bolt', kind: 'lightning', icon: '⚡' },
      { name: 'Mjolnir Slam', kind: 'hammerslam', icon: '❖' },
      { name: 'Chain Arc', kind: 'chain', icon: '✧' },
    ],
    roleHint: 'Storm titan · 3000 HP',
  },
  {
    id: 'dragon-warrior',
    name: 'Dragon Warrior',
    unlockCost: 1000,
    color: '#72eb5b',
    bgTop: '#15331f',
    bgBottom: '#5a6b24',
    weapon: 'spear',
    baseHp: 2900,
    moveSpeed: 290,
    skills: [
      { name: 'Dragon Thrust', kind: 'thrust', icon: '➤' },
      { name: 'Jade Roar', kind: 'roar', icon: '◎' },
      { name: 'Dragon Dive', kind: 'dive', icon: '✸' },
    ],
    roleHint: 'Dragon lancer · 2900 HP',
  },
];

export const SKILL_MAX_CDS_MS: [number, number, number] = [8000, 10000, 12000];
export const DASH_MAX_CD_MS = 830;

export function drawHeroWeapon(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  face: 1 | -1,
  weapon: WeaponKind,
  atkProgress: number, // 0 when idle, 0..1 during swing
  isAttacking: boolean,
  color: string,
  weaponGlowColor?: string | null,
  victoryPose?: boolean
) {
  const hx = px + face * 10;
  const hy = py - 30;
  const ang = isAttacking ? -1.4 + atkProgress * 2.6 : victoryPose ? -1.25 : -0.7;

  ctx.save();
  const activeColor = weaponGlowColor || color;
  ctx.strokeStyle = activeColor;
  ctx.fillStyle = activeColor;
  ctx.lineWidth = 3;
  ctx.shadowColor = weaponGlowColor || color;
  ctx.shadowBlur = weaponGlowColor ? 20 : victoryPose ? 16 : 10;

  if (weapon === 'fist') {
    const offset = isAttacking ? Math.sin(atkProgress * Math.PI) * 28 : 4;
    const raiseY = victoryPose ? -22 : 6;
    ctx.beginPath();
    ctx.arc(hx + face * (victoryPose ? 6 : 8 + offset), hy + raiseY, victoryPose ? 8 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx - face * 6, hy + 10, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (weapon === 'gun') {
    if (victoryPose) {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 2);
      ctx.lineTo(hx + face * 24, hy - 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + face * 27, hy - 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 2);
      ctx.lineTo(hx + face * 28, hy + 2);
      ctx.stroke();
      if (isAttacking) {
        ctx.beginPath();
        ctx.arc(hx + face * 34, hy + 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (weapon === 'daggers') {
    const reach = isAttacking ? Math.sin(atkProgress * Math.PI) * 18 : 0;
    const d1x = hx + Math.cos(ang) * (24 + reach) * face;
    const d1y = hy + Math.sin(ang) * (24 + reach);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 2);
    ctx.lineTo(d1x, d1y);
    ctx.stroke();
    const d2ang = ang + 0.55;
    const d2x = hx - face * 6 + Math.cos(d2ang) * (20 + reach * 0.7) * face;
    const d2y = hy + 6 + Math.sin(d2ang) * (20 + reach * 0.7);
    ctx.beginPath();
    ctx.moveTo(hx - face * 6, hy + 6);
    ctx.lineTo(d2x, d2y);
    ctx.stroke();
    if (isAttacking) {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (face > 0) {
        ctx.arc(hx, hy, 32, -1.3, ang);
      } else {
        ctx.arc(hx, hy, 32, Math.PI + 1.3, Math.PI - ang, true);
      }
      ctx.stroke();
    }
  } else if (weapon === 'hammer') {
    const len = 42;
    const ex = hx + Math.cos(ang) * len * face;
    const ey = hy + Math.sin(ang) * len;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    const perpX = -Math.sin(ang) * face;
    const perpY = Math.cos(ang);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ex - perpX * 11, ey - perpY * 11);
    ctx.lineTo(ex + perpX * 11, ey + perpY * 11);
    ctx.stroke();

    if (isAttacking) {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 9;
      ctx.beginPath();
      if (face > 0) {
        ctx.arc(hx, hy, len + 10, -1.4, ang);
      } else {
        ctx.arc(hx, hy, len + 10, Math.PI + 1.4, Math.PI - ang, true);
      }
      ctx.stroke();
    }
  } else if (weapon === 'spear') {
    const len = 54;
    const thrust = isAttacking ? Math.sin(atkProgress * Math.PI) * 18 : 0;
    const spearAng = isAttacking ? -0.15 + atkProgress * 0.3 : victoryPose ? -1.25 : -0.35;
    const sx = hx - face * 8;
    const sy = hy + 4;
    const ex = sx + Math.cos(spearAng) * (len + thrust) * face;
    const ey = sy + Math.sin(spearAng) * (len + thrust);

    ctx.strokeStyle = '#ffd24d';
    ctx.shadowColor = '#ffd24d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Glowing emerald spearhead
    const tipX = sx + Math.cos(spearAng) * (len + thrust + 14) * face;
    const tipY = sy + Math.sin(spearAng) * (len + thrust + 14);
    const nx = -Math.sin(spearAng) * 5;
    const ny = Math.cos(spearAng) * 5 * face;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(ex + nx, ey + ny);
    ctx.lineTo(ex - nx, ey - ny);
    ctx.closePath();
    ctx.fill();
  } else {
    const len = weapon === 'staff' ? 48 : weapon === 'scythe' ? 46 : weapon === 'sword' ? 46 : 42;
    const ex = hx + Math.cos(ang) * len * face;
    const ey = hy + Math.sin(ang) * len;
    ctx.lineWidth = weapon === 'sword' ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    if (weapon === 'sword') {
      const gx = hx + Math.cos(ang) * 9 * face;
      const gy = hy + Math.sin(ang) * 9;
      const px2 = -Math.sin(ang) * 7;
      const py2 = Math.cos(ang) * 7 * face;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx - px2, gy - py2);
      ctx.lineTo(gx + px2, gy + py2);
      ctx.stroke();
    } else if (weapon === 'staff') {
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (weapon === 'scythe') {
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo(ex + face * 16, ey - 4, ex + face * 14, ey + 16);
      ctx.stroke();
    }

    if (isAttacking) {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 7;
      ctx.beginPath();
      if (face > 0) {
        ctx.arc(hx, hy, len + 8, -1.4, ang);
      } else {
        ctx.arc(hx, hy, len + 8, Math.PI + 1.4, Math.PI - ang, true);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawHeroAura(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  alpha: number,
  animTimeSec: number,
  auraId: NonNullable<HeroEquippedCustom['aura']>
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  if (auraId === 'fire-aura') {
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(px, py - 32, 6, px, py - 32, 48);
    grad.addColorStop(0, 'rgba(255, 90, 31, 0.35)');
    grad.addColorStop(1, 'rgba(255, 90, 31, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py - 32, 48, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i++) {
      const cycle = (animTimeSec * 1.6 + i * 0.27) % 1;
      const fx = px + Math.sin(animTimeSec * 4 + i * 1.4) * (14 + (i % 3) * 5);
      const fy = py - 4 - cycle * 66;
      const r = (1 - cycle) * 4.2 + 1.2;
      ctx.fillStyle = i % 2 === 0 ? '#ff5a1f' : '#ffb347';
      ctx.globalAlpha = alpha * (1 - cycle) * 0.85;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (auraId === 'frost-aura') {
    const grad = ctx.createRadialGradient(px, py - 32, 6, px, py - 32, 46);
    grad.addColorStop(0, 'rgba(102, 232, 255, 0.26)');
    grad.addColorStop(1, 'rgba(102, 232, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py - 32, 46, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const ang = animTimeSec * 2.2 + (i * Math.PI * 2) / 6;
      const sx = px + Math.cos(ang) * 28;
      const sy = py - 32 + Math.sin(ang * 1.3) * 24;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(animTimeSec * 2 + i);
      ctx.fillStyle = i % 2 === 0 ? '#66e8ff' : '#e0faff';
      ctx.shadowColor = '#66e8ff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(3.2, 0);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-3.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (auraId === 'shadow-aura') {
    const pulse = 0.9 + Math.sin(animTimeSec * 5) * 0.1;
    ctx.strokeStyle = 'rgba(168, 77, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#a84dff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(px, py - 2, 24 * pulse, 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const cycle = (animTimeSec * 1.1 + i * 0.31) % 1;
      const ang = animTimeSec * 2.8 + i * 1.1;
      const ox = px + Math.cos(ang) * (16 + cycle * 12);
      const oy = py - 8 - cycle * 58;
      ctx.globalAlpha = alpha * (1 - cycle) * 0.9;
      ctx.fillStyle = '#120620';
      ctx.strokeStyle = '#a84dff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ox, oy, 4 - cycle * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (auraId === 'lightning-aura') {
    ctx.strokeStyle = '#ffe135';
    ctx.shadowColor = '#ffe135';
    ctx.shadowBlur = 12;
    for (let i = 0; i < 4; i++) {
      const tick = Math.floor(animTimeSec * 12 + i * 3);
      const baseAng = ((tick * 1.7 + i * 1.57) % (Math.PI * 2));
      const r1 = 16;
      const r2 = 34;
      const midAng = baseAng + (i % 2 === 0 ? 0.35 : -0.35);
      ctx.globalAlpha = alpha * (0.55 + ((tick + i) % 2) * 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(baseAng) * r1, py - 32 + Math.sin(baseAng) * r1 * 1.2);
      ctx.lineTo(px + Math.cos(midAng) * ((r1 + r2) * 0.5), py - 32 + Math.sin(midAng) * ((r1 + r2) * 0.5) * 1.2);
      ctx.lineTo(px + Math.cos(baseAng + 0.15) * r2, py - 32 + Math.sin(baseAng + 0.15) * r2 * 1.2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawHeroSilhouette(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  face: 1 | -1,
  color: string,
  alpha: number,
  walkPhase: number,
  animTimeSec: number,
  atkProgress: number,
  isAttacking: boolean,
  weapon: WeaponKind,
  weaponGlowColor?: string | null,
  customization?: HeroEquippedCustom | null,
  victoryPose?: boolean
) {
  const skinDef = getCustomOptionDef(customization?.skin);
  const bodyFill = skinDef?.bodyTint ?? '#07070d';
  const rimColor = skinDef?.swatchColor ?? color;
  const armorId = customization?.armor ?? null;
  const helmetId = customization?.helmet ?? null;
  const auraId = customization?.aura ?? null;

  if (victoryPose) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 1 + Math.sin(animTimeSec * 4.5) * 0.08;
    const rad = ctx.createRadialGradient(px, py - 34, 6, px, py - 34, 58 * pulse);
    rad.addColorStop(0, `${rimColor}88`);
    rad.addColorStop(0.55, `${rimColor}33`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(px, py - 34, 58 * pulse, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const cycle = (animTimeSec * 1.15 + i * 0.19) % 1;
      const ox = px + Math.sin(animTimeSec * 2.8 + i * 1.5) * 24;
      const oy = py - 4 - cycle * 72;
      ctx.globalAlpha = alpha * (1 - cycle) * 0.78;
      ctx.fillStyle = i % 2 === 0 ? '#ffd86b' : rimColor;
      ctx.beginPath();
      ctx.arc(ox, oy, (1 - cycle) * 3.2 + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (auraId) {
    drawHeroAura(ctx, px, py, alpha, animTimeSec, auraId);
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // Flowing twin scarf ribbons
  const fr = animTimeSec * 60;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 4;
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(px - face * 4, py - 50);
  ctx.bezierCurveTo(
    px - face * 20,
    py - 52 + Math.sin(fr / 5) * 4,
    px - face * 34,
    py - 44 + Math.sin(fr / 5 + 1) * 6,
    px - face * 48,
    py - 48 + Math.sin(fr / 5 + 2) * 7
  );
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(px - face * 4, py - 46);
  ctx.bezierCurveTo(
    px - face * 18,
    py - 42,
    px - face * 30,
    py - 36 + Math.sin(fr / 4) * 5,
    px - face * 40,
    py - 34 + Math.sin(fr / 4 + 1) * 6
  );
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = bodyFill;

  // Cape (customized by armor)
  if (armorId === 'phantom-cloak') {
    const flap = Math.abs(Math.sin(walkPhase)) * 5;
    ctx.beginPath();
    ctx.moveTo(px - face * 5, py - 46);
    ctx.lineTo(px - face * (26 + flap), py - 4);
    ctx.lineTo(px - face * 16, py - 11);
    ctx.lineTo(px - face * (20 + flap * 0.5), py - 2);
    ctx.lineTo(px - face * 2, py - 13);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(px - face * 6, py - 44);
    ctx.lineTo(px - face * (18 + Math.abs(Math.sin(walkPhase)) * 4), py - 8);
    ctx.lineTo(px - face * 2, py - 12);
    ctx.closePath();
    ctx.fill();
  }

  // Legs
  const stride = Math.sin(walkPhase) * 7;
  ctx.strokeStyle = bodyFill;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(px - 3, py - 20);
  ctx.lineTo(px - 3 + stride, py);
  ctx.moveTo(px + 3, py - 20);
  ctx.lineTo(px + 3 - stride, py);
  ctx.stroke();

  // Torso & Pauldrons (customized by armor)
  ctx.fillStyle = bodyFill;
  ctx.fillRect(px - 10, py - 46, 20, 28);
  if (armorId === 'warden-plate') {
    // Heavy spiked pauldrons
    ctx.fillRect(px - 15, py - 47, 30, 10);
    ctx.beginPath();
    ctx.moveTo(px - 15, py - 46);
    ctx.lineTo(px - 20, py - 54);
    ctx.lineTo(px - 10, py - 46);
    ctx.moveTo(px + 15, py - 46);
    ctx.lineTo(px + 20, py - 54);
    ctx.lineTo(px + 10, py - 46);
    ctx.fill();
  } else if (armorId === 'dragon-scale') {
    // Flared wing-tip pauldrons
    ctx.fillRect(px - 14, py - 47, 28, 9);
    ctx.beginPath();
    ctx.moveTo(px - 12, py - 45);
    ctx.lineTo(px - 22, py - 52);
    ctx.lineTo(px - 15, py - 39);
    ctx.moveTo(px + 12, py - 45);
    ctx.lineTo(px + 22, py - 52);
    ctx.lineTo(px + 15, py - 39);
    ctx.fill();
  } else if (armorId === 'imperial-mail') {
    // High collar & broad shoulder mantle
    ctx.fillRect(px - 15, py - 47, 30, 9);
    ctx.beginPath();
    ctx.moveTo(px - 11, py - 46);
    ctx.lineTo(px - 14, py - 56);
    ctx.lineTo(px - 6, py - 49);
    ctx.lineTo(px + 6, py - 49);
    ctx.lineTo(px + 14, py - 56);
    ctx.lineTo(px + 11, py - 46);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(px - 13, py - 46, 26, 8);
  }

  // Head & Helmet Silhouette
  ctx.fillStyle = bodyFill;
  ctx.beginPath();
  ctx.arc(px + face, py - 55, 8, 0, Math.PI * 2);
  ctx.fill();

  if (helmetId === 'horned-helm') {
    ctx.beginPath();
    ctx.moveTo(px - 6, py - 58);
    ctx.quadraticCurveTo(px - 16, py - 68, px - 12, py - 76);
    ctx.quadraticCurveTo(px - 9, py - 66, px - 2, py - 62);
    ctx.moveTo(px + 6, py - 58);
    ctx.quadraticCurveTo(px + 16, py - 68, px + 12, py - 76);
    ctx.quadraticCurveTo(px + 9, py - 66, px + 2, py - 62);
    ctx.fill();
  } else if (helmetId === 'shadow-hood') {
    ctx.beginPath();
    ctx.moveTo(px - face * 11, py - 50);
    ctx.lineTo(px - face * 15, py - 65);
    ctx.lineTo(px + face * 9, py - 64);
    ctx.lineTo(px + face * 10, py - 55);
    ctx.lineTo(px - face * 6, py - 48);
    ctx.closePath();
    ctx.fill();
  } else if (helmetId === 'royal-crown') {
    ctx.save();
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 1.6;
    ctx.shadowColor = '#fcd34d';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(px - 8, py - 62);
    ctx.lineTo(px - 9, py - 72);
    ctx.lineTo(px - 4, py - 66);
    ctx.lineTo(px, py - 75);
    ctx.lineTo(px + 4, py - 66);
    ctx.lineTo(px + 9, py - 72);
    ctx.lineTo(px + 8, py - 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (helmetId === 'oni-mask') {
    ctx.beginPath();
    ctx.moveTo(px + face * 6, py - 52);
    ctx.lineTo(px + face * 12, py - 59);
    ctx.lineTo(px + face * 9, py - 49);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - face * 5, py - 59);
    ctx.lineTo(px - face * 10, py - 68);
    ctx.lineTo(px + face * 3, py - 62);
    ctx.closePath();
    ctx.fill();
  } else {
    // Default horned crest
    ctx.beginPath();
    ctx.moveTo(px - face * 6, py - 58);
    ctx.lineTo(px - face * 12, py - 66);
    ctx.lineTo(px + face * 2, py - 62);
    ctx.closePath();
    ctx.fill();
  }

  // Neon armor rim & custom armor trim
  ctx.globalAlpha = alpha * 0.65;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px - 10, py - 46, 20, 28);

  if (armorId === 'warden-plate') {
    ctx.beginPath();
    ctx.moveTo(px - 10, py - 30);
    ctx.lineTo(px + 10, py - 30);
    ctx.moveTo(px - 7, py - 42);
    ctx.lineTo(px, py - 35);
    ctx.lineTo(px + 7, py - 42);
    ctx.stroke();
  } else if (armorId === 'phantom-cloak') {
    ctx.fillStyle = rimColor;
    ctx.fillRect(px - 12, py - 44, 4, 4);
    ctx.fillRect(px + 8, py - 44, 4, 4);
  } else if (armorId === 'dragon-scale') {
    ctx.beginPath();
    ctx.moveTo(px - 7, py - 40);
    ctx.lineTo(px, py - 34);
    ctx.lineTo(px + 7, py - 40);
    ctx.moveTo(px - 7, py - 33);
    ctx.lineTo(px, py - 27);
    ctx.lineTo(px + 7, py - 33);
    ctx.stroke();
  } else if (armorId === 'imperial-mail') {
    ctx.strokeStyle = '#fcd34d';
    ctx.beginPath();
    ctx.moveTo(px - 14, py - 46);
    ctx.lineTo(px + 14, py - 46);
    ctx.moveTo(px - 7, py - 41);
    ctx.lineTo(px, py - 31);
    ctx.lineTo(px + 7, py - 41);
    ctx.stroke();
  }

  // Glowing visor eye
  ctx.globalAlpha = alpha;
  ctx.fillStyle = helmetId === 'oni-mask' ? '#ff4d6d' : '#ffffff';
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 7;
  if (helmetId === 'oni-mask') {
    ctx.beginPath();
    ctx.moveTo(px + face * 2, py - 58);
    ctx.lineTo(px + face * 8, py - 55);
    ctx.lineTo(px + face * 3, py - 54);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(px + face * 3 - 1, py - 57, 5, 2.5);
  }
  ctx.restore();

  drawHeroWeapon(
    ctx,
    px,
    py,
    face,
    weapon,
    atkProgress,
    isAttacking,
    rimColor,
    weaponGlowColor,
    victoryPose
  );
}
