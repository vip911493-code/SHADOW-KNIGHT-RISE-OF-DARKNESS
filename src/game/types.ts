import { HeroCustomState } from './customization';
import { EquippedGear, GearItem } from './gear';
import { BattleMapId } from './maps';
import { MissionsState } from './missions';
import { HeroSkillTreeState } from './skillTree';
import { LegendaryWeaponId } from './weapons';

export type GameStatus =
  | 'SELECT'
  | 'SETTINGS'
  | 'GEAR'
  | 'WEAPONS'
  | 'SKILL_TREE'
  | 'MISSIONS'
  | 'CUSTOMIZE'
  | 'PLAYING'
  | 'CHEST'
  | 'SHOP'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type GameMode = 'story' | 'endless';
export type ButtonSizeTier = 0 | 1 | 2;

export interface GameSettings {
  sound: boolean;
  vibration: boolean;
  buttonSize: ButtonSizeTier;
}

export type WeaponKind =
  | 'fist'
  | 'scythe'
  | 'staff'
  | 'gun'
  | 'blade'
  | 'sword'
  | 'daggers'
  | 'hammer'
  | 'spear';

export type SkillSlot = '1' | '2' | '3';

export type SkillBehaviorKind =
  | 'rush'
  | 'ring'
  | 'spikes'
  | 'beam'
  | 'pull'
  | 'homing'
  | 'nova'
  | 'orbs'
  | 'icebeam'
  | 'freeze'
  | 'volley'
  | 'wave'
  | 'guard'
  | 'rain'
  | 'flameslash'
  | 'meteor'
  | 'inferno'
  | 'shuriken'
  | 'blink'
  | 'blizzard'
  | 'lightning'
  | 'hammerslam'
  | 'chain'
  | 'thrust'
  | 'roar'
  | 'dive';

export interface HeroSkillDef {
  name: string;
  kind: SkillBehaviorKind;
  icon: string;
  dmg?: number;
  thickness?: number;
}

export type ShopUpgradeKey = 'damage' | 'health' | 'cooldown' | 'heal';

export interface UpgradeRanks {
  damage: number;
  health: number;
  cooldown: number;
}

export interface SaveData {
  bank: number;
  gems: number;
  unlockedIds: string[];
  bestStage: number;
  bestEndlessStage: number;
  mode: GameMode;
  endlessMap: BattleMapId;
  settings: GameSettings;
  inventory: GearItem[];
  equipped: EquippedGear;
  ownedWeapons: LegendaryWeaponId[];
  equippedWeapon: LegendaryWeaponId | null;
  skillTrees: Record<string, HeroSkillTreeState>;
  missions: MissionsState;
  customizations: Record<string, HeroCustomState>;
}

export interface HeroDef {
  id: string;
  name: string;
  unlockCost: number;
  color: string;
  bgTop: string;
  bgBottom: string;
  weapon: WeaponKind;
  baseHp: number;
  moveSpeed: number;
  skills: [HeroSkillDef, HeroSkillDef, HeroSkillDef];
  roleHint: string;
}

export interface HudSnapshot {
  heroId: string;
  heroName: string;
  heroColor: string;
  skills: [HeroSkillDef, HeroSkillDef, HeroSkillDef];
  hp: number;
  maxHp: number;
  rage: number;
  ultTimerMs: number;
  ultMaxMs: number;
  gold: number;
  upgrades: UpgradeRanks;
  stage: number;
  maxStage: number;
  mode: GameMode;
  mapId: BattleMapId;
  mapName: string;
  mapHazard: string;
  kills: number;
  targetKills: number;
  totalKills: number;
  hits: number;
  maxHits: number;
  elapsedMs: number;
  dashCdMs: number;
  dashMaxCdMs: number;
  skillCdsMs: [number, number, number];
  skillMaxCdsMs: [number, number, number];
  bossActive: boolean;
  bossIsEpic: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossEnraged: boolean;
  stageBannerTimerMs: number;
  itemsFound: number;
  toastText: string | null;
  toastColor: string;
}

export interface RunSummary {
  outcome: 'VICTORY' | 'GAME_OVER';
  isFinalVictory: boolean;
  heroId: string;
  heroName: string;
  heroColor: string;
  elapsedMs: number;
  stageTimeMs: number;
  stageReached: number;
  maxStage: number;
  mode: GameMode;
  totalKills: number;
  stageKills: number;
  goldEarned: number;
  stageGold: number;
  bankTotal: number;
  bestStage: number;
  bestEndlessStage: number;
  itemsFound: number;
  maxHits: number;
  hpRemaining: number;
  hpMax: number;
  hpLeftPct: number;
  stars: 1 | 2 | 3;
  isNewBest: boolean;
  bestTimeMs: number | null;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  moveSpeed: number;
  rage: number;
  face: 1 | -1;
  grounded: boolean;
  coyoteMs: number;
  atkTimerMs: number;
  atkDurationMs: number;
  atkCooldownMs: number;
  comboStep: 1 | 2 | 3;
  comboWindowMs: number;
  hitIdsThisSwing: Set<number>;
  dashTimerMs: number;
  dashCooldownMs: number;
  invulnMs: number;
  guardMs: number;
  rushActive: boolean;
  rushHitIds: Set<number>;
  walkPhase: number;
  ultTimerMs: number;
  skillCdsMs: [number, number, number];
  trail: Array<{ x: number; y: number; face: 1 | -1; lifeMs: number; maxLifeMs: number }>;
}

export type EnemyKind = 'fiend' | 'hound' | 'bat' | 'archer' | 'boss';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  kx: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  attackCooldownMs: number;
  hitFlashMs: number;
  freezeMs: number;
  burnMs: number;
  burnTickMs: number;
  burnDmg: number;
  orbHitCdMs: number;
  phase: number;
  swoopMs: number;
  bossTimerMs: number;
  bossNextAction: 'dash' | 'slam' | 'volley';
  slamTelegraphMs: number;
  slamMaxTelegraphMs: number;
  dashTelegraphMs: number;
  dashMaxTelegraphMs: number;
  dashActiveMs: number;
  dashDir: 1 | -1;
  dashHitPlayer: boolean;
  bossEnragedTriggered: boolean;
  teleportMs: number;
  teleportCooldownMs: number;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  color: string;
  lifeMs: number;
  homing?: boolean;
  pierce?: boolean;
  wave?: boolean;
  rain?: boolean;
  shuriken?: boolean;
  meteor?: boolean;
  freezeHit?: boolean;
  isSkill?: boolean;
  delayMs?: number;
  hitIds?: Set<number>;
}

export interface CoinDrop {
  kind: 'gold' | 'heal' | 'item';
  item?: GearItem;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
  value: number;
}

export interface VisualEffect {
  kind:
    | 'beam'
    | 'ring'
    | 'ering'
    | 'ult'
    | 'spikes'
    | 'spike'
    | 'pull'
    | 'orbs'
    | 'inferno'
    | 'blizzard'
    | 'lightning'
    | 'chain'
    | 'dragon';
  x: number;
  y: number;
  face: 1 | -1;
  radius: number;
  maxRadius?: number;
  dmg?: number;
  color?: string;
  secondaryColor?: string;
  thickness?: number;
  freeze?: boolean;
  healPct?: number;
  spikeIndex?: number;
  orbAngle?: number;
  points?: Array<{ x: number; y: number }>;
  lifeMs: number;
  maxLifeMs: number;
  tickAccumMs: number;
  done: boolean;
}

export interface DamageNumber {
  x: number;
  y: number;
  text: string;
  color: string;
  big?: boolean;
  lifeMs: number;
  maxLifeMs: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravityScale?: number;
  size: number;
  lifeMs: number;
  maxLifeMs: number;
  color: string;
}

export interface FallingRock {
  x: number;
  y: number;
  vy: number;
  radius: number;
  telegraphMs: number;
  maxTelegraphMs: number;
  impacted: boolean;
}
