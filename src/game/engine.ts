import { SoundEngine } from './audio';
import { ChestRewardRoll, rollChestRewards } from './chest';
import {
  CustomOptionId,
  CustomizeTab,
  HeroCustomState,
  cloneHeroCustomState,
  getCustomOptionDef,
  getEmptyHeroCustomState,
  sanitizeHeroCustomState,
} from './customization';
import {
  BAG_CAPACITY,
  GEAR_SELL_PRICES,
  GearBonus,
  GearItem,
  GearSlot,
  RARITY_COLORS,
  SLOT_ICONS,
  formatGearStat,
  getGearBonus,
  rollGearItem,
  sanitizeGearItem,
} from './gear';
import {
  DASH_MAX_CD_MS,
  HEROES,
  SKILL_MAX_CDS_MS,
  drawHeroSilhouette,
} from './heroes';
import {
  BATTLE_MAPS,
  BattleMapDef,
  BattleMapId,
  LAVA_PIT_CENTERS,
  LAVA_PIT_HALF_W,
  getBattleMapDef,
  getStoryMapForStage,
  isBattleMapId,
} from './maps';
import {
  ButtonSizeTier,
  CoinDrop,
  DamageNumber,
  Enemy,
  FallingRock,
  GameMode,
  GameSettings,
  GameStatus,
  HeroDef,
  HudSnapshot,
  Particle,
  Player,
  Projectile,
  RunSummary,
  SaveData,
  ShopUpgradeKey,
  SkillSlot,
  UpgradeRanks,
  VisualEffect,
} from './types';
import {
  MissionMetric,
  cloneMissionsState,
  createFreshMissionsState,
  ensureMissionsReset,
  sanitizeMissionsState,
} from './missions';
import {
  HeroSkillTreeState,
  SKILL_RESET_COST,
  SkillNodeId,
  SkillTreeBonus,
  canUnlockSkillNode,
  getEmptySkillTreeState,
  getSkillNodeDef,
  getSkillTreeBonus,
  sanitizeSkillTreeState,
} from './skillTree';
import {
  LEGENDARY_WEAPONS,
  LegendaryWeaponId,
  getLegendaryWeapon,
  isLegendaryWeaponId,
} from './weapons';

export const LOGICAL_W = 960;
export const LOGICAL_H = 540;
export const GROUND_Y = 420;
export const WORLD_W = 2400;
export const ULT_TRANSFORM_DURATION_MS = 10000;
const MAX_STAGE = 5;
const MAX_PARTICLES = 220;
const BEST_TIME_KEY_PREFIX = 'shadow_knight_best_v2_';
const SAVE_KEY = 'shadow_knight_save_v1';

const BOSS_TITLES: Record<number, string> = {
  1: 'Stone Brute',
  2: 'Void Mage',
  3: 'Wolf Lord',
  4: 'Blood Titan',
  5: 'Shadow King',
};

const BOSS_COLORS: Record<number, string> = {
  1: '#ff9900',
  2: '#cc55ff',
  3: '#ffaa33',
  4: '#ff5555',
  5: '#88ffff',
};

interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onChestOpen: (chest: ChestRewardRoll, hud: HudSnapshot) => void;
  onShopOpen: (hud: HudSnapshot) => void;
  onRunEnd: (summary: RunSummary) => void;
}

export class ShadowKnightEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccumMs = 0;

  private status: GameStatus = 'SELECT';
  private hero: HeroDef = HEROES[0];

  private player!: Player;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private coins: CoinDrop[] = [];
  private fx: VisualEffect[] = [];
  private particles: Particle[] = [];
  private damageNumbers: DamageNumber[] = [];

  private nextEnemyId = 1;
  private nextProjectileId = 1;

  private camX = 0;
  private stage = 1;
  private kills = 0;
  private targetKills = 11;
  private totalKills = 0;
  private gold = 0;
  private goldEarned = 0;
  private goldBanked = 0;
  private upgrades: UpgradeRanks = { damage: 0, health: 0, cooldown: 0 };
  private saveData: SaveData = {
    bank: 0,
    gems: 0,
    unlockedIds: ['blood-fist', 'void-reaper'],
    bestStage: 0,
    bestEndlessStage: 0,
    mode: 'story',
    endlessMap: 'lava-world',
    settings: {
      sound: true,
      vibration: true,
      buttonSize: 1,
    },
    inventory: [],
    equipped: { w: null, a: null, r: null },
    ownedWeapons: [],
    equippedWeapon: null,
    skillTrees: {},
    missions: createFreshMissionsState(),
    customizations: {},
  };
  private fallingRocks: FallingRock[] = [];
  private rockSpawnTimerMs = 2000;
  private lavaHazardCdMs = 0;
  private runGearBonus: GearBonus = { atkPct: 0, hpPct: 0, critPct: 0 };
  private runSkillBonus: SkillTreeBonus = getSkillTreeBonus();
  private reviveUsed = false;
  private goldFraction = 0;
  private itemsFound = 0;
  private toastText: string | null = null;
  private toastColor = '#ffffff';
  private toastTimerMs = 0;

  private bossId: number | null = null;
  private stageBannerTimerMs = 0;
  private spawnTimerMs = 800;
  private elapsedMs = 0;
  private ambientTimeSec = 0;

  private hits = 0;
  private maxHits = 0;
  private hitDecayMs = 0;
  private rageLock = false;

  private hitstopMs = 0;
  private shakeIntensity = 0;
  private endDelayMs = 0;
  private pendingOutcome: 'VICTORY' | 'GAME_OVER' | null = null;
  private pendingShopDelayMs = 0;
  private pendingShop = false;
  private pendingBossVictoryMs = 0;
  private victoryFlashAlpha = 0;
  private stageStartElapsedMs = 0;
  private stageStartKills = 0;
  private stageStartGoldEarned = 0;
  private pendingChest: ChestRewardRoll | null = null;
  private pendingChestClaimed = false;

  private held = {
    left: false,
    right: false,
    jump: false,
    attack: false,
    joyX: 0,
    joyY: 0,
  };
  private jumpBufferedMs = 0;
  private attackBufferedMs = 0;
  private dashBufferedMs = 0;
  private skillBuffered: SkillSlot | null = null;
  private ultBuffered = false;

  private cssWidth = LOGICAL_W;
  private cssHeight = LOGICAL_H;
  private dpr = 1;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.sound = sound;
    this.callbacks = callbacks;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        lifeMs: 0,
        maxLifeMs: 1,
        color: '#ffffff',
      });
    }

    this.loadSaveData();
    this.sound.setMuted(!this.saveData.settings.sound);
    this.resetWorld(HEROES[0]);
    this.handleResize();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public handleResize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = Math.max(1, this.canvas.clientWidth || rect.width || window.innerWidth);
    this.cssHeight = Math.max(1, this.canvas.clientHeight || rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);
  }

  public setStatus(status: GameStatus) {
    this.status = status;
    if (status !== 'PLAYING') {
      this.clearHeldInputs();
    }
  }

  public setPreviewHero(hero: HeroDef) {
    this.hero = hero;
  }

  public startNewRun(hero: HeroDef) {
    this.resetWorld(hero);
    this.status = 'PLAYING';
    this.stageBannerTimerMs = 2000;
    this.emitHud(true);
  }

  public getUpgradeCost(key: ShopUpgradeKey): number {
    if (key === 'heal') return 40;
    if (key === 'cooldown') return 50 + this.upgrades.cooldown * 40;
    if (key === 'damage') return 40 + this.upgrades.damage * 30;
    return 40 + this.upgrades.health * 30;
  }

  public buyUpgrade(key: ShopUpgradeKey): boolean {
    const cost = this.getUpgradeCost(key);
    if (this.gold < cost) return false;

    if (key === 'heal') {
      if (this.player.hp >= this.player.maxHp) return false;
      this.gold -= cost;
      this.player.hp = this.player.maxHp;
    } else {
      if (this.upgrades[key] >= 5) return false;
      this.gold -= cost;
      this.upgrades = { ...this.upgrades, [key]: this.upgrades[key] + 1 };
      if (key === 'health') {
        this.player.maxHp += 400;
        this.player.hp += 400;
      }
    }

    this.sound.playPurchase();
    this.emitHud(true);
    return true;
  }

  public proceedFromShop() {
    if (this.status !== 'SHOP') return;
    this.stage += 1;
    this.player.x = 240;
    this.camX = 0;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 500);
    this.status = 'PLAYING';
    this.beginStage();
  }

  public continueFromVictory() {
    if (this.status !== 'VICTORY') return;
    const isFinalStage = this.stage >= MAX_STAGE && this.saveData.mode !== 'endless';
    const chest = rollChestRewards(
      this.stage,
      isFinalStage,
      this.hero.id,
      this.saveData
    );
    this.pendingChest = chest;
    this.pendingChestClaimed = false;
    this.status = 'CHEST';
    this.clearHeldInputs();
    this.callbacks.onChestOpen(chest, this.buildHudSnapshot());
  }

  public claimPendingChest(): { save: SaveData; message: string | null } {
    if (!this.pendingChest || this.pendingChestClaimed) {
      return { save: this.getSaveData(), message: null };
    }
    this.pendingChestClaimed = true;
    let nextBank = this.saveData.bank;
    let nextGems = this.saveData.gems;
    let nextInv = [...this.saveData.inventory];
    let nextOwnedWeapons = [...this.saveData.ownedWeapons];
    const nextCustomizations = { ...this.saveData.customizations };
    let note: string | null = null;

    for (const card of this.pendingChest.cards) {
      if (card.kind === 'gold') {
        nextBank += card.amount;
        this.gold += card.amount;
        this.recordMissionProgress('gold', card.amount);
      } else if (card.kind === 'gems') {
        nextGems += card.amount;
      } else if (card.kind === 'item') {
        if (
          (card.itemKind === 'skin' || card.itemKind === 'aura') &&
          card.customId &&
          card.heroId
        ) {
          const prevHeroCustom =
            nextCustomizations[card.heroId] ?? getEmptyHeroCustomState();
          if (!prevHeroCustom.unlocked.includes(card.customId)) {
            nextCustomizations[card.heroId] = {
              unlocked: [...prevHeroCustom.unlocked, card.customId],
              equipped: { ...prevHeroCustom.equipped },
            };
          }
        } else if (
          card.itemKind === 'legendary-weapon' &&
          card.legendaryWeaponId
        ) {
          if (!nextOwnedWeapons.includes(card.legendaryWeaponId)) {
            nextOwnedWeapons = [...nextOwnedWeapons, card.legendaryWeaponId];
          }
        } else if (card.itemKind === 'gear-weapon' && card.gearItem) {
          this.itemsFound += 1;
          if (nextInv.length < BAG_CAPACITY) {
            nextInv = [...nextInv, card.gearItem];
          } else {
            const sellVal = GEAR_SELL_PRICES[card.gearItem.rarity] ?? 10;
            nextBank += sellVal;
            note = `Bag full — auto-sold ${card.gearItem.name} (+${sellVal}g)`;
          }
        }
      }
    }

    this.saveData = {
      ...this.saveData,
      bank: nextBank,
      gems: nextGems,
      inventory: nextInv,
      ownedWeapons: nextOwnedWeapons,
      customizations: nextCustomizations,
    };
    this.persistSaveData();
    this.sound.playUnlock();
    this.vibrate(45);
    this.emitHud(true);

    return { save: this.getSaveData(), message: note };
  }

  public proceedFromChest(action: 'continue' | 'replay' | 'menu') {
    if (this.pendingChest && !this.pendingChestClaimed) {
      this.claimPendingChest();
    }
    const wasFinal = this.pendingChest?.isFinalStage ?? false;
    this.pendingChest = null;
    this.pendingChestClaimed = false;

    if (action === 'menu') {
      this.status = 'SELECT';
      this.clearHeldInputs();
      return;
    }

    if (wasFinal) {
      if (action === 'replay') {
        this.startNewRun(this.hero);
      } else {
        this.status = 'SELECT';
        this.clearHeldInputs();
      }
      return;
    }

    this.status = 'SHOP';
    this.clearHeldInputs();
    this.callbacks.onShopOpen(this.buildHudSnapshot());
  }

  public getSaveData(): SaveData {
    return {
      bank: this.saveData.bank,
      gems: this.saveData.gems,
      unlockedIds: [...this.saveData.unlockedIds],
      bestStage: this.saveData.bestStage,
      bestEndlessStage: this.saveData.bestEndlessStage,
      mode: this.saveData.mode,
      endlessMap: this.saveData.endlessMap,
      settings: { ...this.saveData.settings },
      inventory: this.saveData.inventory.map((it) => ({ ...it })),
      equipped: {
        w: this.saveData.equipped.w ? { ...this.saveData.equipped.w } : null,
        a: this.saveData.equipped.a ? { ...this.saveData.equipped.a } : null,
        r: this.saveData.equipped.r ? { ...this.saveData.equipped.r } : null,
      },
      ownedWeapons: [...this.saveData.ownedWeapons],
      equippedWeapon: this.saveData.equippedWeapon,
      skillTrees: Object.fromEntries(
        Object.entries(this.saveData.skillTrees).map(([k, v]) => [
          k,
          { points: v.points, unlocked: [...v.unlocked] },
        ])
      ),
      missions: cloneMissionsState(this.saveData.missions),
      customizations: Object.fromEntries(
        Object.entries(this.saveData.customizations).map(([k, v]) => [
          k,
          cloneHeroCustomState(v),
        ])
      ),
    };
  }

  public unlockSkillNode(
    heroId: string,
    nodeId: SkillNodeId
  ): { ok: boolean; message: string; save: SaveData } {
    const heroDef = HEROES.find((h) => h.id === heroId);
    const nodeDef = getSkillNodeDef(nodeId);
    if (!heroDef || !nodeDef) {
      return { ok: false, message: 'Skill node not found.', save: this.getSaveData() };
    }
    const current = this.saveData.skillTrees[heroId] ?? getEmptySkillTreeState();
    if (current.unlocked.includes(nodeId)) {
      return {
        ok: false,
        message: `${nodeDef.name} is already unlocked.`,
        save: this.getSaveData(),
      };
    }
    if (!canUnlockSkillNode(current.unlocked, nodeId)) {
      return {
        ok: false,
        message: 'Unlock the previous node in this branch first.',
        save: this.getSaveData(),
      };
    }
    if (current.points < 1) {
      return {
        ok: false,
        message: 'Need 1 Skill Point (clear a stage to earn 1 SP).',
        save: this.getSaveData(),
      };
    }

    const nextTree: HeroSkillTreeState = {
      points: current.points - 1,
      unlocked: [...current.unlocked, nodeId],
    };
    this.saveData = {
      ...this.saveData,
      skillTrees: {
        ...this.saveData.skillTrees,
        [heroId]: nextTree,
      },
    };
    this.persistSaveData();
    this.sound.playUnlock();
    return {
      ok: true,
      message: `Unlocked ${nodeDef.name} (${nodeDef.effectLabel})!`,
      save: this.getSaveData(),
    };
  }

  public resetSkillTree(heroId: string): { ok: boolean; message: string; save: SaveData } {
    const current = this.saveData.skillTrees[heroId] ?? getEmptySkillTreeState();
    if (current.unlocked.length === 0) {
      return {
        ok: false,
        message: 'No unlocked nodes to reset.',
        save: this.getSaveData(),
      };
    }
    if (this.saveData.bank < SKILL_RESET_COST) {
      return {
        ok: false,
        message: `Need ${SKILL_RESET_COST}g to reset skills (you have ${this.saveData.bank}g).`,
        save: this.getSaveData(),
      };
    }

    const refunded = current.unlocked.length;
    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank - SKILL_RESET_COST,
      skillTrees: {
        ...this.saveData.skillTrees,
        [heroId]: {
          points: current.points + refunded,
          unlocked: [],
        },
      },
    };
    this.persistSaveData();
    this.sound.playPurchase();
    return {
      ok: true,
      message: `Reset complete! Refunded ${refunded} SP for ${SKILL_RESET_COST}g.`,
      save: this.getSaveData(),
    };
  }

  private awardSkillPoint(heroId: string) {
    const current = this.saveData.skillTrees[heroId] ?? getEmptySkillTreeState();
    this.saveData = {
      ...this.saveData,
      skillTrees: {
        ...this.saveData.skillTrees,
        [heroId]: {
          points: current.points + 1,
          unlocked: [...current.unlocked],
        },
      },
    };
    this.persistSaveData();
  }

  public buyOrEquipWeapon(
    id: LegendaryWeaponId
  ): { ok: boolean; message: string; save: SaveData } {
    const def = LEGENDARY_WEAPONS.find((w) => w.id === id);
    if (!def) {
      return { ok: false, message: 'Weapon not found.', save: this.getSaveData() };
    }

    if (this.saveData.ownedWeapons.includes(id)) {
      const nextEquipped = this.saveData.equippedWeapon === id ? null : id;
      this.saveData = {
        ...this.saveData,
        equippedWeapon: nextEquipped,
      };
      this.persistSaveData();
      this.sound.playPurchase();
      return {
        ok: true,
        message: nextEquipped ? `Equipped ${def.name}` : `Unequipped ${def.name}`,
        save: this.getSaveData(),
      };
    }

    if (this.saveData.bank < def.cost) {
      return {
        ok: false,
        message: `Need ${def.cost}g to buy ${def.name} (you have ${this.saveData.bank}g).`,
        save: this.getSaveData(),
      };
    }

    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank - def.cost,
      ownedWeapons: [...this.saveData.ownedWeapons, id],
      equippedWeapon: id,
    };
    this.persistSaveData();
    this.sound.playUnlock();
    return {
      ok: true,
      message: `Bought and equipped ${def.name}!`,
      save: this.getSaveData(),
    };
  }

  public equipItem(index: number): { ok: boolean; message: string; save: SaveData } {
    const item = this.saveData.inventory[index];
    if (!item) {
      return { ok: false, message: 'Item not found.', save: this.getSaveData() };
    }
    const nextInv = [...this.saveData.inventory];
    nextInv.splice(index, 1);
    const prevEquipped = this.saveData.equipped[item.slot];
    if (prevEquipped) {
      nextInv.push(prevEquipped);
    }
    this.saveData = {
      ...this.saveData,
      inventory: nextInv,
      equipped: {
        ...this.saveData.equipped,
        [item.slot]: item,
      },
    };
    this.persistSaveData();
    this.sound.playPurchase();
    return {
      ok: true,
      message: `Equipped ${item.name}`,
      save: this.getSaveData(),
    };
  }

  public unequipSlot(slot: GearSlot): { ok: boolean; message: string; save: SaveData } {
    const item = this.saveData.equipped[slot];
    if (!item) {
      return { ok: false, message: 'Slot is already empty.', save: this.getSaveData() };
    }
    if (this.saveData.inventory.length >= BAG_CAPACITY) {
      return { ok: false, message: 'Bag is full!', save: this.getSaveData() };
    }
    this.saveData = {
      ...this.saveData,
      inventory: [...this.saveData.inventory, item],
      equipped: {
        ...this.saveData.equipped,
        [slot]: null,
      },
    };
    this.persistSaveData();
    this.sound.playCoin();
    return {
      ok: true,
      message: `Unequipped ${item.name}`,
      save: this.getSaveData(),
    };
  }

  public sellItem(index: number): { ok: boolean; message: string; save: SaveData } {
    const item = this.saveData.inventory[index];
    if (!item) {
      return { ok: false, message: 'Item not found.', save: this.getSaveData() };
    }
    const price = GEAR_SELL_PRICES[item.rarity] ?? 10;
    const nextInv = [...this.saveData.inventory];
    nextInv.splice(index, 1);
    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank + price,
      inventory: nextInv,
    };
    this.persistSaveData();
    this.sound.playCoin();
    return {
      ok: true,
      message: `Sold ${item.name} for ${price}g`,
      save: this.getSaveData(),
    };
  }

  public setMode(mode: GameMode): SaveData {
    this.saveData = { ...this.saveData, mode };
    this.persistSaveData();
    return this.getSaveData();
  }

  public setEndlessMap(mapId: BattleMapId): SaveData {
    this.saveData = { ...this.saveData, endlessMap: mapId };
    this.persistSaveData();
    return this.getSaveData();
  }

  public updateSettings(partial: Partial<GameSettings>): SaveData {
    const nextSettings: GameSettings = {
      ...this.saveData.settings,
      ...partial,
    };
    this.saveData = { ...this.saveData, settings: nextSettings };
    this.sound.setMuted(!nextSettings.sound);
    if (partial.vibration === true) {
      this.vibrate(60);
    }
    this.persistSaveData();
    return this.getSaveData();
  }

  public refreshMissionsIfNeeded(): SaveData {
    const res = ensureMissionsReset(this.saveData.missions);
    if (res.changed) {
      this.saveData = {
        ...this.saveData,
        missions: res.state,
      };
      this.persistSaveData();
    }
    return this.getSaveData();
  }

  public claimMission(
    tab: 'daily' | 'weekly',
    missionId: string
  ): { ok: boolean; message: string; save: SaveData } {
    const refreshed = ensureMissionsReset(this.saveData.missions);
    let missions = refreshed.state;
    const list = tab === 'daily' ? missions.daily : missions.weekly;
    const target = list.find((m) => m.id === missionId);
    if (!target) {
      if (refreshed.changed) {
        this.saveData = { ...this.saveData, missions };
        this.persistSaveData();
      }
      return {
        ok: false,
        message: 'Missions reset — check your new objectives!',
        save: this.getSaveData(),
      };
    }
    if (target.claimed) {
      return {
        ok: false,
        message: 'Reward already claimed.',
        save: this.getSaveData(),
      };
    }
    if (target.progress < target.target) {
      return {
        ok: false,
        message: `Progress: ${target.progress}/${target.target}`,
        save: this.getSaveData(),
      };
    }

    const updatedList = list.map((m) =>
      m.id === missionId ? { ...m, claimed: true } : m
    );
    missions = {
      ...missions,
      daily: tab === 'daily' ? updatedList : missions.daily,
      weekly: tab === 'weekly' ? updatedList : missions.weekly,
    };

    const nextBank =
      target.rewardType === 'gold'
        ? this.saveData.bank + target.rewardAmount
        : this.saveData.bank;
    const nextGems =
      target.rewardType === 'gems'
        ? this.saveData.gems + target.rewardAmount
        : this.saveData.gems;

    this.saveData = {
      ...this.saveData,
      bank: nextBank,
      gems: nextGems,
      missions,
    };
    this.persistSaveData();
    this.sound.playUnlock();

    const rewardLabel =
      target.rewardType === 'gold'
        ? `${target.rewardAmount} Gold`
        : `${target.rewardAmount} Gems`;
    return {
      ok: true,
      message: `Claimed +${rewardLabel}!`,
      save: this.getSaveData(),
    };
  }

  private recordMissionProgress(metric: MissionMetric, amount: number) {
    if (amount <= 0) return;
    const refreshed = ensureMissionsReset(this.saveData.missions);
    let changed = refreshed.changed;
    let newlyCompletedTitle: string | null = null;

    const advanceList = (list: typeof refreshed.state.daily) =>
      list.map((m) => {
        if (m.metric !== metric || m.claimed || m.progress >= m.target) {
          return m;
        }
        const nextProgress = Math.min(m.target, m.progress + amount);
        if (nextProgress !== m.progress) {
          changed = true;
          if (nextProgress >= m.target && !newlyCompletedTitle) {
            newlyCompletedTitle = m.title;
          }
          return { ...m, progress: nextProgress };
        }
        return m;
      });

    const nextDaily = advanceList(refreshed.state.daily);
    const nextWeekly = advanceList(refreshed.state.weekly);

    if (!changed) return;

    this.saveData = {
      ...this.saveData,
      missions: {
        ...refreshed.state,
        daily: nextDaily,
        weekly: nextWeekly,
      },
    };
    this.persistSaveData();

    if (newlyCompletedTitle && !this.toastText) {
      this.showToast(`Mission Complete: ${newlyCompletedTitle}!`, '#fde047');
    }
  }

  public unlockOrEquipCustom(
    heroId: string,
    category: CustomizeTab,
    optionId: CustomOptionId
  ): { ok: boolean; message: string; save: SaveData } {
    const heroDef = HEROES.find((h) => h.id === heroId);
    const optDef = getCustomOptionDef(optionId);
    if (!heroDef || !optDef || optDef.category !== category) {
      return {
        ok: false,
        message: 'Customization option not found.',
        save: this.getSaveData(),
      };
    }

    const current =
      this.saveData.customizations[heroId] ?? getEmptyHeroCustomState();
    const isUnlocked = current.unlocked.includes(optionId);

    if (isUnlocked) {
      const nextEq =
        current.equipped[category] === optionId ? null : optionId;
      const nextState: HeroCustomState = {
        unlocked: [...current.unlocked],
        equipped: {
          ...current.equipped,
          [category]: nextEq,
        },
      };
      this.saveData = {
        ...this.saveData,
        customizations: {
          ...this.saveData.customizations,
          [heroId]: nextState,
        },
      };
      this.persistSaveData();
      this.sound.playPurchase();
      return {
        ok: true,
        message: nextEq
          ? `Equipped ${optDef.name} on ${heroDef.name}`
          : `Unequipped ${optDef.name}`,
        save: this.getSaveData(),
      };
    }

    if (this.saveData.bank < optDef.cost) {
      return {
        ok: false,
        message: `Need ${optDef.cost}g to unlock ${optDef.name} (you have ${this.saveData.bank}g).`,
        save: this.getSaveData(),
      };
    }

    const nextState: HeroCustomState = {
      unlocked: [...current.unlocked, optionId],
      equipped: {
        ...current.equipped,
        [category]: optionId,
      },
    };
    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank - optDef.cost,
      customizations: {
        ...this.saveData.customizations,
        [heroId]: nextState,
      },
    };
    this.persistSaveData();
    this.sound.playUnlock();
    return {
      ok: true,
      message: `Unlocked & equipped ${optDef.name} for ${heroDef.name}!`,
      save: this.getSaveData(),
    };
  }

  public resetProgress(): SaveData {
    this.saveData = {
      bank: 0,
      gems: 0,
      unlockedIds: ['blood-fist', 'void-reaper'],
      bestStage: 0,
      bestEndlessStage: 0,
      mode: 'story',
      endlessMap: 'lava-world',
      settings: { ...this.saveData.settings },
      inventory: [],
      equipped: { w: null, a: null, r: null },
      ownedWeapons: [],
      equippedWeapon: null,
      skillTrees: {},
      missions: createFreshMissionsState(),
      customizations: {},
    };
    this.persistSaveData();
    try {
      for (const h of HEROES) {
        localStorage.removeItem(`${BEST_TIME_KEY_PREFIX}${h.id}`);
      }
    } catch {
      // ignore storage errors
    }
    this.sound.playPurchase();
    return this.getSaveData();
  }

  private vibrate(ms: number) {
    if (!this.saveData.settings.vibration) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported vibration errors
    }
  }

  private getBossTitle(stage: number): string {
    const idx = ((stage - 1) % 5) + 1;
    const base = BOSS_TITLES[idx] ?? 'Dread Sovereign';
    return stage > 5 ? `${base} Lv${Math.ceil(stage / 5)}` : base;
  }

  private getBossColor(stage: number): string {
    const idx = ((stage - 1) % 5) + 1;
    return BOSS_COLORS[idx] ?? '#ff9900';
  }

  public unlockHero(heroId: string): { ok: boolean; message: string; save: SaveData } {
    const heroDef = HEROES.find((h) => h.id === heroId);
    if (!heroDef) {
      return { ok: false, message: 'Hero not found.', save: this.getSaveData() };
    }
    if (this.saveData.unlockedIds.includes(heroId)) {
      return { ok: true, message: `${heroDef.name} already unlocked.`, save: this.getSaveData() };
    }
    if (this.saveData.bank < heroDef.unlockCost) {
      return {
        ok: false,
        message: `Need ${heroDef.unlockCost}g to unlock ${heroDef.name} (you have ${this.saveData.bank}g).`,
        save: this.getSaveData(),
      };
    }

    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank - heroDef.unlockCost,
      unlockedIds: [...this.saveData.unlockedIds, heroId],
    };
    this.persistSaveData();
    this.sound.playUnlock();
    return {
      ok: true,
      message: `Unlocked ${heroDef.name}!`,
      save: this.getSaveData(),
    };
  }

  private loadSaveData() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        const unlocked = Array.isArray(parsed.unlockedIds)
          ? parsed.unlockedIds.filter((id): id is string => typeof id === 'string')
          : [];
        const mergedUnlocked = Array.from(
          new Set(['blood-fist', 'void-reaper', ...unlocked])
        );
        const rawSettings = (parsed.settings ?? {}) as Partial<GameSettings>;
        const btn = rawSettings.buttonSize;
        const safeBtn: ButtonSizeTier = btn === 0 || btn === 1 || btn === 2 ? btn : 1;
        const rawInv = Array.isArray(parsed.inventory) ? parsed.inventory : [];
        const inventory: GearItem[] = [];
        for (const entry of rawInv) {
          const item = sanitizeGearItem(entry);
          if (item && inventory.length < BAG_CAPACITY) {
            inventory.push(item);
          }
        }
        const rawEq = (parsed.equipped ?? {}) as Partial<Record<GearSlot, unknown>>;
        const sanitizedMissions = sanitizeMissionsState(parsed.missions);
        this.saveData = {
          bank: typeof parsed.bank === 'number' && parsed.bank >= 0 ? Math.floor(parsed.bank) : 0,
          gems: typeof parsed.gems === 'number' && parsed.gems >= 0 ? Math.floor(parsed.gems) : 0,
          unlockedIds: mergedUnlocked,
          bestStage:
            typeof parsed.bestStage === 'number' && parsed.bestStage >= 0
              ? Math.min(MAX_STAGE, Math.floor(parsed.bestStage))
              : 0,
          bestEndlessStage:
            typeof parsed.bestEndlessStage === 'number' && parsed.bestEndlessStage >= 0
              ? Math.floor(parsed.bestEndlessStage)
              : 0,
          mode: parsed.mode === 'endless' ? 'endless' : 'story',
          endlessMap: isBattleMapId(parsed.endlessMap) ? parsed.endlessMap : BATTLE_MAPS[0].id,
          settings: {
            sound: typeof rawSettings.sound === 'boolean' ? rawSettings.sound : true,
            vibration: typeof rawSettings.vibration === 'boolean' ? rawSettings.vibration : true,
            buttonSize: safeBtn,
          },
          inventory,
          equipped: {
            w: sanitizeGearItem(rawEq.w),
            a: sanitizeGearItem(rawEq.a),
            r: sanitizeGearItem(rawEq.r),
          },
          ownedWeapons: Array.isArray(parsed.ownedWeapons)
            ? Array.from(new Set(parsed.ownedWeapons.filter(isLegendaryWeaponId)))
            : [],
          equippedWeapon:
            isLegendaryWeaponId(parsed.equippedWeapon) &&
            Array.isArray(parsed.ownedWeapons) &&
            parsed.ownedWeapons.includes(parsed.equippedWeapon)
              ? parsed.equippedWeapon
              : null,
          skillTrees: (() => {
            const rawTrees =
              parsed.skillTrees && typeof parsed.skillTrees === 'object'
                ? (parsed.skillTrees as Record<string, unknown>)
                : {};
            const cleaned: Record<string, HeroSkillTreeState> = {};
            for (const h of HEROES) {
              if (rawTrees[h.id]) {
                cleaned[h.id] = sanitizeSkillTreeState(rawTrees[h.id]);
              }
            }
            return cleaned;
          })(),
          missions: sanitizedMissions,
          customizations: (() => {
            const rawCust =
              parsed.customizations && typeof parsed.customizations === 'object'
                ? (parsed.customizations as Record<string, unknown>)
                : {};
            const cleaned: Record<string, HeroCustomState> = {};
            for (const h of HEROES) {
              if (rawCust[h.id]) {
                cleaned[h.id] = sanitizeHeroCustomState(rawCust[h.id]);
              }
            }
            return cleaned;
          })(),
        };
      } else {
        this.saveData = {
          ...this.saveData,
          missions: createFreshMissionsState(),
        };
      }
      this.persistSaveData();
    } catch {
      // ignore storage errors
    }
  }

  private persistSaveData() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
    } catch {
      // ignore storage errors
    }
  }

  private bankProgress() {
    const delta = Math.max(0, this.goldEarned - this.goldBanked);
    const isEndless = this.saveData.mode === 'endless';
    this.saveData = {
      ...this.saveData,
      bank: this.saveData.bank + delta,
      bestStage: isEndless
        ? this.saveData.bestStage
        : Math.max(this.saveData.bestStage, Math.min(MAX_STAGE, this.stage)),
      bestEndlessStage: isEndless
        ? Math.max(this.saveData.bestEndlessStage, this.stage)
        : this.saveData.bestEndlessStage,
    };
    this.goldBanked = this.goldEarned;
    this.persistSaveData();
  }

  public getBestTimeMs(heroId: string): number | null {
    try {
      const raw = localStorage.getItem(`${BEST_TIME_KEY_PREFIX}${heroId}`);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  private saveBestTimeIfFaster(heroId: string, elapsedMs: number): {
    isNewBest: boolean;
    bestTimeMs: number;
  } {
    const prev = this.getBestTimeMs(heroId);
    if (prev === null || elapsedMs < prev) {
      try {
        localStorage.setItem(
          `${BEST_TIME_KEY_PREFIX}${heroId}`,
          String(Math.round(elapsedMs))
        );
      } catch {
        // ignore
      }
      return { isNewBest: true, bestTimeMs: Math.round(elapsedMs) };
    }
    return { isNewBest: false, bestTimeMs: prev };
  }

  public clearHeldInputs() {
    this.held.left = false;
    this.held.right = false;
    this.held.jump = false;
    this.held.attack = false;
    this.held.joyX = 0;
    this.held.joyY = 0;
    this.jumpBufferedMs = 0;
    this.attackBufferedMs = 0;
    this.dashBufferedMs = 0;
    this.skillBuffered = null;
    this.ultBuffered = false;
  }

  public setMoveLeft(held: boolean) {
    this.held.left = held;
  }

  public setMoveRight(held: boolean) {
    this.held.right = held;
  }

  public setJoystick(dx: number, dy: number) {
    this.held.joyX = dx;
    this.held.joyY = dy;
    if (dy < -0.65 && this.player.grounded) {
      this.jumpBufferedMs = 120;
    }
  }

  public setJump(held: boolean, justPressed: boolean) {
    this.held.jump = held;
    if (justPressed) this.jumpBufferedMs = 130;
  }

  public setAttackHeld(held: boolean, justPressed: boolean) {
    this.held.attack = held;
    if (justPressed) this.attackBufferedMs = 140;
  }

  public triggerDash() {
    this.dashBufferedMs = 130;
  }

  public triggerSkill(slot: SkillSlot) {
    this.skillBuffered = slot;
  }

  public triggerUlt() {
    this.ultBuffered = true;
  }

  private getCooldownMultiplier(): number {
    return Math.max(
      0.4,
      (1 - this.upgrades.cooldown * 0.1) * (1 - this.runSkillBonus.cooldownPct / 100)
    );
  }

  private getEffectiveDashMaxCd(): number {
    return Math.round(DASH_MAX_CD_MS * (1 - this.runSkillBonus.cooldownPct / 100));
  }

  private addGold(rawAmount: number): number {
    const exact = rawAmount * (1 + this.runSkillBonus.goldGainPct / 100) + this.goldFraction;
    const whole = Math.floor(exact + 1e-6);
    this.goldFraction = Math.max(0, exact - whole);
    this.gold += whole;
    this.goldEarned += whole;
    if (whole > 0) {
      this.recordMissionProgress('gold', whole);
    }
    return whole;
  }

  private getEffectiveSkillMaxCds(): [number, number, number] {
    const m = this.getCooldownMultiplier();
    return [
      Math.round(SKILL_MAX_CDS_MS[0] * m),
      Math.round(SKILL_MAX_CDS_MS[1] * m),
      Math.round(SKILL_MAX_CDS_MS[2] * m),
    ];
  }

  private resetWorld(hero: HeroDef) {
    this.hero = hero;
    this.upgrades = { damage: 0, health: 0, cooldown: 0 };
    this.gold = 0;
    this.goldEarned = 0;
    this.goldBanked = 0;
    this.goldFraction = 0;
    this.reviveUsed = false;
    this.runGearBonus = getGearBonus(this.saveData.equipped);
    this.runSkillBonus = getSkillTreeBonus(this.saveData.skillTrees[hero.id]);
    const maxHp = Math.round(
      hero.baseHp * (1 + (this.runGearBonus.hpPct + this.runSkillBonus.maxHpPct) / 100)
    );
    this.itemsFound = 0;
    this.toastText = null;
    this.toastTimerMs = 0;

    this.player = {
      x: 240,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      moveSpeed: Math.round(hero.moveSpeed * (1 + this.runSkillBonus.moveSpeedPct / 100)),
      rage: 0,
      face: 1,
      grounded: true,
      coyoteMs: 0,
      atkTimerMs: 0,
      atkDurationMs: 225,
      atkCooldownMs: 0,
      comboStep: 1,
      comboWindowMs: 0,
      hitIdsThisSwing: new Set<number>(),
      dashTimerMs: 0,
      dashCooldownMs: 0,
      invulnMs: 0,
      guardMs: 0,
      rushActive: false,
      rushHitIds: new Set<number>(),
      walkPhase: 0,
      ultTimerMs: 0,
      skillCdsMs: [0, 0, 0],
      trail: [],
    };

    this.enemies = [];
    this.projectiles = [];
    this.coins = [];
    this.fx = [];
    this.damageNumbers = [];
    for (const pt of this.particles) pt.active = false;

    this.nextEnemyId = 1;
    this.nextProjectileId = 1;
    this.camX = 0;
    this.stage = 1;
    this.kills = 0;
    this.targetKills = 11;
    this.totalKills = 0;
    this.bossId = null;
    this.stageBannerTimerMs = 0;
    this.spawnTimerMs = 700;
    this.elapsedMs = 0;
    this.hits = 0;
    this.maxHits = 0;
    this.hitDecayMs = 0;
    this.rageLock = false;
    this.hitstopMs = 0;
    this.shakeIntensity = 0;
    this.endDelayMs = 0;
    this.pendingOutcome = null;
    this.pendingShop = false;
    this.pendingShopDelayMs = 0;
    this.pendingBossVictoryMs = 0;
    this.victoryFlashAlpha = 0;
    this.stageStartElapsedMs = 0;
    this.stageStartKills = 0;
    this.stageStartGoldEarned = 0;
    this.pendingChest = null;
    this.pendingChestClaimed = false;
    this.fallingRocks = [];
    this.rockSpawnTimerMs = 2000;
    this.lavaHazardCdMs = 0;
  }

  private getActiveMapDef(): BattleMapDef {
    if (this.saveData.mode === 'endless') {
      return getBattleMapDef(this.saveData.endlessMap);
    }
    const stageForMap = this.status === 'SELECT' ? 1 : this.stage;
    return getBattleMapDef(getStoryMapForStage(stageForMap));
  }

  private beginStage() {
    this.enemies = [];
    this.projectiles = [];
    this.fx = [];
    this.coins = [];
    this.fallingRocks = [];
    this.rockSpawnTimerMs = 1900;
    this.lavaHazardCdMs = 0;
    this.kills = 0;
    this.targetKills = Math.min(30, 8 + this.stage * 3);
    this.bossId = null;
    this.pendingBossVictoryMs = 0;
    this.victoryFlashAlpha = 0;
    this.stageStartElapsedMs = this.elapsedMs;
    this.stageStartKills = this.totalKills;
    this.stageStartGoldEarned = this.goldEarned;
    this.stageBannerTimerMs = 2000;
    this.spawnTimerMs = 900;
    this.sound.playLevelUp();
    this.emitHud(true);
  }

  private update(dt: number) {
    const dtMs = dt * 1000;
    this.ambientTimeSec += dt;

    if (this.status === 'SELECT') {
      this.camX = (this.ambientTimeSec * 24) % 480;
      return;
    }

    if (this.status !== 'PLAYING') {
      return;
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 30);

    if (this.hitstopMs > 0) {
      this.hitstopMs = Math.max(0, this.hitstopMs - dtMs);
      return;
    }

    if (this.pendingBossVictoryMs > 0) {
      this.pendingBossVictoryMs = Math.max(0, this.pendingBossVictoryMs - dtMs);
      const slowDt = dt * 0.22;
      const slowDtMs = dtMs * 0.22;
      const seqElapsed = 1500 - this.pendingBossVictoryMs;
      if (seqElapsed < 360) {
        this.victoryFlashAlpha = Math.max(0, 0.92 * (1 - seqElapsed / 360));
      } else if (this.pendingBossVictoryMs <= 340) {
        this.victoryFlashAlpha = Math.min(1, ((340 - this.pendingBossVictoryMs) / 340) * 0.96);
      } else {
        this.victoryFlashAlpha = 0;
      }

      this.updatePlayer(slowDt, slowDtMs);
      this.updateCamera(slowDt);
      this.updateFx(slowDt, slowDtMs);
      this.updateCoins(slowDt, slowDtMs);
      this.updateParticles(slowDt, slowDtMs);
      this.updateDamageNumbers(slowDt, slowDtMs);

      if (this.pendingBossVictoryMs <= 0) {
        this.victoryFlashAlpha = 0;
        this.collectRemainingDrops();
        this.bankProgress();
        if (this.stage >= MAX_STAGE && this.saveData.mode !== 'endless') {
          this.finalizeRun('VICTORY');
        } else {
          this.finalizeStageVictory();
        }
      }
      return;
    }

    if (this.pendingOutcome) {
      this.endDelayMs -= dtMs;
      this.updateParticles(dt, dtMs);
      this.updateFx(dt, dtMs);
      this.updateCoins(dt, dtMs);
      this.updateDamageNumbers(dt, dtMs);
      if (this.endDelayMs <= 0) {
        this.finalizeRun(this.pendingOutcome);
      }
      return;
    }

    if (this.pendingShop) {
      this.pendingShopDelayMs -= dtMs;
      this.updateParticles(dt, dtMs);
      this.updateFx(dt, dtMs);
      this.updateCoins(dt, dtMs);
      this.updateDamageNumbers(dt, dtMs);
      if (this.pendingShopDelayMs <= 0) {
        this.pendingShop = false;
        this.status = 'SHOP';
        this.clearHeldInputs();
        this.callbacks.onShopOpen(this.buildHudSnapshot());
      }
      return;
    }

    this.elapsedMs += dtMs;
    if (this.stageBannerTimerMs > 0) {
      this.stageBannerTimerMs = Math.max(0, this.stageBannerTimerMs - dtMs);
    }
    if (this.toastTimerMs > 0) {
      this.toastTimerMs = Math.max(0, this.toastTimerMs - dtMs);
      if (this.toastTimerMs <= 0) {
        this.toastText = null;
      }
    }

    if (this.hitDecayMs > 0) {
      this.hitDecayMs -= dtMs;
      if (this.hitDecayMs <= 0) {
        this.hits = 0;
      }
    }

    this.updatePlayer(dt, dtMs);
    this.updateMapHazards(dt, dtMs);
    this.updateCamera(dt);
    this.updateSpawning(dtMs);
    this.updateEnemies(dt, dtMs);
    this.updateProjectiles(dt, dtMs);
    this.updateFx(dt, dtMs);
    this.updateCoins(dt, dtMs);
    this.updateParticles(dt, dtMs);
    this.updateDamageNumbers(dt, dtMs);

    this.hudEmitAccumMs += dtMs;
    if (this.hudEmitAccumMs >= 50) {
      this.hudEmitAccumMs = 0;
      this.emitHud(false);
    }
  }

  private updateCamera(dt: number) {
    const target = Math.max(0, Math.min(WORLD_W - LOGICAL_W, this.player.x - LOGICAL_W * 0.5));
    this.camX += (target - this.camX) * Math.min(1, dt * 6.5);
  }

  private updateMapHazards(dt: number, dtMs: number) {
    const mapId = this.getActiveMapDef().id;
    const p = this.player;

    if (this.lavaHazardCdMs > 0) {
      this.lavaHazardCdMs = Math.max(0, this.lavaHazardCdMs - dtMs);
    }

    if (mapId === 'lava-world') {
      if (Math.random() < 0.35) {
        const pit = LAVA_PIT_CENTERS[Math.floor(Math.random() * LAVA_PIT_CENTERS.length)];
        this.spawnAuraParticle(
          pit + (Math.random() * 2 - 1) * (LAVA_PIT_HALF_W - 6),
          GROUND_Y + 2,
          '#ff661a'
        );
      }
      if (
        p.y >= GROUND_Y - 8 &&
        p.dashTimerMs <= 0 &&
        p.invulnMs <= 0 &&
        this.lavaHazardCdMs <= 0 &&
        LAVA_PIT_CENTERS.some((cx) => Math.abs(p.x - cx) < LAVA_PIT_HALF_W - 8)
      ) {
        this.lavaHazardCdMs = 550;
        this.hurtPlayer(Math.round(55 + this.stage * 8));
        this.spawnBurst(p.x, GROUND_Y - 6, '#ff551a', 10);
      }
    } else if (mapId === 'dragon-castle') {
      this.rockSpawnTimerMs -= dtMs;
      if (this.rockSpawnTimerMs <= 0) {
        this.rockSpawnTimerMs =
          Math.max(1500, 2600 - this.stage * 140) + Math.random() * 900;
        const count = this.stage >= 5 && Math.random() < 0.45 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const rx = Math.max(
            70,
            Math.min(WORLD_W - 70, p.x + (Math.random() * 2 - 1) * 280)
          );
          this.fallingRocks.push({
            x: rx,
            y: -70,
            vy: 760 + Math.random() * 110,
            radius: 17 + Math.random() * 7,
            telegraphMs: 900,
            maxTelegraphMs: 900,
            impacted: false,
          });
        }
      }

      const keptRocks: FallingRock[] = [];
      for (const rock of this.fallingRocks) {
        if (rock.telegraphMs > 0) {
          rock.telegraphMs = Math.max(0, rock.telegraphMs - dtMs);
          keptRocks.push(rock);
          continue;
        }
        rock.y += rock.vy * dt;
        if (rock.y >= GROUND_Y - rock.radius * 0.4) {
          rock.impacted = true;
          this.shakeIntensity = Math.max(this.shakeIntensity, 8);
          this.spawnBurst(rock.x, GROUND_Y - 10, '#ffd24d', 12);
          this.spawnBurst(rock.x, GROUND_Y - 10, '#a855f7', 8);
          this.sound.playSlam();
          if (Math.abs(p.x - rock.x) < rock.radius + 18 && p.y > GROUND_Y - 56) {
            this.hurtPlayer(Math.round(70 + this.stage * 10));
          }
          continue;
        }
        keptRocks.push(rock);
      }
      this.fallingRocks = keptRocks;
    }
  }

  private updatePlayer(dt: number, dtMs: number) {
    const p = this.player;

    if (this.jumpBufferedMs > 0) this.jumpBufferedMs = Math.max(0, this.jumpBufferedMs - dtMs);
    if (this.attackBufferedMs > 0) this.attackBufferedMs = Math.max(0, this.attackBufferedMs - dtMs);
    if (this.dashBufferedMs > 0) this.dashBufferedMs = Math.max(0, this.dashBufferedMs - dtMs);
    if (this.held.attack && p.atkCooldownMs <= 0) {
      this.attackBufferedMs = 60;
    }

    if (p.atkCooldownMs > 0) p.atkCooldownMs = Math.max(0, p.atkCooldownMs - dtMs);
    if (p.atkTimerMs > 0) p.atkTimerMs = Math.max(0, p.atkTimerMs - dtMs);
    if (p.comboWindowMs > 0) {
      p.comboWindowMs = Math.max(0, p.comboWindowMs - dtMs);
      if (p.comboWindowMs === 0) p.comboStep = 1;
    }
    if (p.dashCooldownMs > 0) p.dashCooldownMs = Math.max(0, p.dashCooldownMs - dtMs);
    if (p.invulnMs > 0) p.invulnMs = Math.max(0, p.invulnMs - dtMs);
    if (p.guardMs > 0) p.guardMs = Math.max(0, p.guardMs - dtMs);
    for (let i = 0; i < 3; i++) {
      if (p.skillCdsMs[i] > 0) {
        p.skillCdsMs[i] = Math.max(0, p.skillCdsMs[i] - dtMs);
      }
    }

    if (p.ultTimerMs > 0) {
      p.ultTimerMs = Math.max(0, p.ultTimerMs - dtMs);
      if (Math.random() < 0.85) {
        this.spawnAuraParticle(
          p.x + (Math.random() * 2 - 1) * 28,
          p.y - 8 - Math.random() * 72,
          this.hero.color
        );
      }
      if (p.ultTimerMs === 0) {
        p.rage = 0;
        this.emitHud(true);
      }
    } else {
      const equippedAuraId =
        this.saveData.customizations[this.hero.id]?.equipped.aura ?? null;
      const auraDef = getCustomOptionDef(equippedAuraId);
      if (auraDef && Math.random() < 0.35) {
        this.spawnAuraParticle(
          p.x + (Math.random() * 2 - 1) * 22,
          p.y - 6 - Math.random() * 54,
          auraDef.swatchColor
        );
      }
    }

    let ax = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    if (Math.abs(this.held.joyX) > 0.2) {
      ax += this.held.joyX;
    }
    ax = Math.max(-1, Math.min(1, ax));

    if (this.dashBufferedMs > 0 && p.dashCooldownMs <= 0 && p.dashTimerMs <= 0) {
      this.dashBufferedMs = 0;
      if (Math.abs(ax) > 0.2) p.face = ax > 0 ? 1 : -1;
      p.dashTimerMs = 230;
      p.invulnMs = Math.max(p.invulnMs, 360);
      p.dashCooldownMs = this.getEffectiveDashMaxCd();
      this.sound.playDash();
    }

    const ultSpeedMult = p.ultTimerMs > 0 ? 1.3 : 1;

    if (p.dashTimerMs > 0) {
      p.dashTimerMs = Math.max(0, p.dashTimerMs - dtMs);
      p.x += p.face * 900 * ultSpeedMult * dt;
      p.trail.push({
        x: p.x,
        y: p.y,
        face: p.face,
        lifeMs: 280,
        maxLifeMs: 280,
      });
      if (p.rushActive) {
        for (const e of this.enemies) {
          if (e.hp <= 0 || p.rushHitIds.has(e.id)) continue;
          const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          if (
            Math.abs(e.x - p.x) < 42 + e.w * 0.5 &&
            Math.abs(cy - (p.y - 30)) < e.h * 0.5 + 42
          ) {
            this.damageEnemy(e, 320, this.hero.color, false, true);
            p.rushHitIds.add(e.id);
          }
        }
        if (p.dashTimerMs === 0) {
          p.rushActive = false;
          p.rushHitIds.clear();
        }
      }
    } else {
      const targetVx = ax * p.moveSpeed * ultSpeedMult;
      const isIcyFloor = this.getActiveMapDef().id === 'ice-kingdom' && p.grounded;
      if (isIcyFloor) {
        const accelRate = Math.abs(ax) > 0.1 ? 8.5 : 2.5;
        p.vx += (targetVx - p.vx) * Math.min(1, dt * accelRate);
        if (Math.abs(ax) < 0.05 && Math.abs(p.vx) < 6) {
          p.vx = 0;
        }
      } else {
        p.vx = targetVx;
      }
      if (Math.abs(ax) > 0.2 && p.atkTimerMs <= 40) {
        p.face = ax > 0 ? 1 : -1;
      }
      p.x += p.vx * dt;
      const moveRatio = p.moveSpeed > 0 ? Math.abs(p.vx) / p.moveSpeed : Math.abs(ax);
      p.walkPhase += Math.min(1.4, moveRatio) * dt * 18;
    }

    p.x = Math.max(24, Math.min(WORLD_W - 24, p.x));

    if (this.jumpBufferedMs > 0 && p.coyoteMs > 0) {
      this.jumpBufferedMs = 0;
      p.coyoteMs = 0;
      p.grounded = false;
      p.vy = -710;
      this.sound.playJump();
    }

    const grav = !this.held.jump && p.vy < -180 ? 2450 : 1850;
    p.vy += grav * dt;
    p.y += p.vy * dt;

    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
      p.grounded = true;
      p.coyoteMs = 100;
    } else {
      p.grounded = false;
      p.coyoteMs = Math.max(0, p.coyoteMs - dtMs);
    }

    for (const tr of p.trail) tr.lifeMs -= dtMs;
    p.trail = p.trail.filter((tr) => tr.lifeMs > 0);

    if (this.attackBufferedMs > 0 && p.atkCooldownMs <= 0) {
      this.attackBufferedMs = 0;
      this.executePrimarySlash();
    }

    if (this.skillBuffered) {
      const slot = this.skillBuffered;
      this.skillBuffered = null;
      this.executeSkill(slot);
    }

    if (this.ultBuffered) {
      this.ultBuffered = false;
      this.executeUlt();
    }
  }

  private executePrimarySlash() {
    const p = this.player;
    p.comboStep = p.comboWindowMs > 0 ? (p.comboStep === 1 ? 2 : p.comboStep === 2 ? 3 : 1) : 1;
    p.comboWindowMs = 750;
    const speedMult = this.saveData.equippedWeapon === 'katana' ? 1.2 : 1;
    p.atkDurationMs = Math.round(225 / speedMult);
    p.atkTimerMs = p.atkDurationMs;
    p.hitIdsThisSwing.clear();

    const isBig = p.comboStep === 3;

    if (this.hero.weapon === 'gun') {
      p.atkCooldownMs = Math.round(230 / speedMult);
      const count = isBig ? 3 : 1;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          id: this.nextProjectileId++,
          fromPlayer: true,
          x: p.x + p.face * 30,
          y: p.y - 30 + (i - (count - 1) * 0.5) * 10,
          vx: p.face * 860,
          vy: 0,
          dmg: isBig ? 170 : 110,
          color: this.hero.color,
          lifeMs: 850,
        });
      }
      this.sound.playShoot();
      return;
    }

    const rawCd =
      this.hero.weapon === 'daggers'
        ? 210
        : this.hero.weapon === 'hammer'
        ? 320
        : this.hero.weapon === 'spear'
        ? 285
        : this.hero.weapon === 'sword'
        ? 265
        : 280;
    p.atkCooldownMs = Math.round(rawCd / speedMult);
    const baseNormalDmg =
      this.hero.weapon === 'hammer'
        ? 155
        : this.hero.weapon === 'sword' || this.hero.weapon === 'spear'
        ? 145
        : this.hero.weapon === 'daggers'
        ? 115
        : 130;
    const baseBigDmg =
      this.hero.weapon === 'hammer'
        ? 320
        : this.hero.weapon === 'spear'
        ? 295
        : this.hero.weapon === 'sword'
        ? 290
        : this.hero.weapon === 'daggers'
        ? 235
        : 270;
    const baseNormalRng =
      this.hero.weapon === 'spear'
        ? 130
        : this.hero.weapon === 'hammer'
        ? 110
        : this.hero.weapon === 'sword'
        ? 106
        : this.hero.weapon === 'daggers'
        ? 90
        : 96;
    const baseBigRng =
      this.hero.weapon === 'spear'
        ? 162
        : this.hero.weapon === 'hammer'
        ? 142
        : this.hero.weapon === 'sword'
        ? 136
        : this.hero.weapon === 'daggers'
        ? 118
        : 128;

    const dmg = isBig ? baseBigDmg : baseNormalDmg;
    const rng = isBig ? baseBigRng : baseNormalRng;
    let hitCount = 0;

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = (e.x - p.x) * p.face;
      const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
      if (dx > -18 && dx < rng + e.w * 0.5 && Math.abs(cy - (p.y - 30)) < e.h * 0.5 + 52) {
        this.damageEnemy(e, dmg, this.hero.color);
        hitCount++;
      }
    }

    if (isBig && hitCount > 0) {
      this.hitstopMs = 55;
      this.shakeIntensity = Math.max(this.shakeIntensity, 9);
    }

    this.sound.playSlash(p.comboStep);
  }

  private executeSkill(slot: SkillSlot) {
    const p = this.player;
    const idx = slot === '1' ? 0 : slot === '2' ? 1 : 2;
    if (p.skillCdsMs[idx] > 0) return;

    const sk = this.hero.skills[idx];
    const maxCds = this.getEffectiveSkillMaxCds();
    p.skillCdsMs[idx] = maxCds[idx];
    p.atkTimerMs = 230;
    this.sound.playSkill(slot === '1' ? 1 : slot === '2' ? 2 : 3);
    this.recordMissionProgress('skills', 1);

    this.damageNumbers.push({
      x: p.x,
      y: p.y - 84,
      text: sk.name,
      color: this.hero.color,
      lifeMs: 740,
      maxLifeMs: 740,
    });

    switch (sk.kind) {
      case 'beam':
      case 'icebeam':
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        this.fx.push({
          kind: 'beam',
          x: p.x,
          y: p.y - 32,
          face: p.face,
          radius: 0,
          dmg: sk.kind === 'icebeam' ? 90 : (sk.dmg ?? 120),
          thickness: sk.kind === 'icebeam' ? 36 : (sk.thickness ?? 36),
          freeze: sk.kind === 'icebeam',
          lifeMs: 430,
          maxLifeMs: 430,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'ring':
      case 'nova':
      case 'freeze':
        this.shakeIntensity = Math.max(this.shakeIntensity, 10);
        this.fx.push({
          kind: 'ring',
          x: p.x,
          y: p.y - 20,
          face: p.face,
          radius: 0,
          maxRadius: sk.kind === 'freeze' ? 260 : 210,
          dmg: sk.kind === 'freeze' ? 120 : sk.kind === 'nova' ? 300 : 380,
          freeze: sk.kind === 'freeze',
          healPct: sk.kind === 'nova' ? 0.15 : 0,
          lifeMs: 340,
          maxLifeMs: 340,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'rush':
        p.dashTimerMs = 230;
        p.invulnMs = Math.max(p.invulnMs, 400);
        p.rushActive = true;
        p.rushHitIds.clear();
        this.sound.playDash();
        break;
      case 'spikes':
        this.fx.push({
          kind: 'spikes',
          x: p.x,
          y: GROUND_Y,
          face: p.face,
          radius: 0,
          spikeIndex: 0,
          lifeMs: 650,
          maxLifeMs: 650,
          tickAccumMs: 50,
          done: false,
        });
        break;
      case 'pull':
        this.fx.push({
          kind: 'pull',
          x: p.x,
          y: p.y - 20,
          face: p.face,
          radius: 0,
          lifeMs: 840,
          maxLifeMs: 840,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'homing':
        for (let i = 0; i < 4; i++) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: true,
            homing: true,
            isSkill: true,
            x: p.x + p.face * 12,
            y: p.y - 40 - i * 8,
            vx: p.face * 300,
            vy: (-3 + i * 1.5) * 60,
            dmg: 260,
            color: this.hero.color,
            lifeMs: 2300,
          });
        }
        break;
      case 'orbs':
        this.fx.push({
          kind: 'orbs',
          x: p.x,
          y: p.y - 30,
          face: p.face,
          radius: 0,
          orbAngle: 0,
          lifeMs: 5000,
          maxLifeMs: 5000,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'volley':
        for (let i = 0; i < 8; i++) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: true,
            isSkill: true,
            x: p.x + p.face * 20,
            y: p.y - 34 + ((i % 4) - 1.5) * 7,
            vx: p.face * (740 + (i % 2) * 120),
            vy: 0,
            dmg: 120,
            color: this.hero.color,
            lifeMs: 1200,
            delayMs: i * 50,
          });
        }
        break;
      case 'wave':
        this.projectiles.push({
          id: this.nextProjectileId++,
          fromPlayer: true,
          pierce: true,
          wave: true,
          isSkill: true,
          hitIds: new Set<number>(),
          x: p.x + p.face * 22,
          y: GROUND_Y - 28,
          vx: p.face * 540,
          vy: 0,
          dmg: 350,
          color: this.hero.color,
          lifeMs: 1500,
        });
        break;
      case 'guard':
        p.guardMs = 2500;
        p.invulnMs = Math.max(p.invulnMs, 2500);
        break;
      case 'rain':
        for (let i = 0; i < 10; i++) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: true,
            rain: true,
            isSkill: true,
            x: p.x + p.face * (65 + i * 42),
            y: -20 - i * 16,
            vx: 0,
            vy: 740,
            dmg: 200,
            color: this.hero.color,
            lifeMs: 1200,
          });
        }
        break;
      case 'flameslash':
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        for (let i = 0; i < 2; i++) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: true,
            pierce: true,
            wave: true,
            isSkill: true,
            hitIds: new Set<number>(),
            x: p.x + p.face * (24 + i * 22),
            y: GROUND_Y - 30 - i * 12,
            vx: p.face * (560 + i * 80),
            vy: 0,
            dmg: 260,
            color: i === 0 ? '#ff6a1a' : '#ffaa33',
            lifeMs: 1100,
            delayMs: i * 90,
          });
        }
        this.spawnBurst(p.x + p.face * 48, p.y - 32, '#ff6a1a', 14);
        break;
      case 'meteor': {
        const targetX = Math.max(80, Math.min(WORLD_W - 80, p.x + p.face * 210));
        this.projectiles.push({
          id: this.nextProjectileId++,
          fromPlayer: true,
          meteor: true,
          isSkill: true,
          x: targetX - p.face * 90,
          y: -80,
          vx: p.face * 150,
          vy: 820,
          dmg: 520,
          color: '#ff6a1a',
          lifeMs: 1500,
        });
        break;
      }
      case 'inferno':
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        this.fx.push({
          kind: 'inferno',
          x: p.x,
          y: p.y - 26,
          face: p.face,
          radius: 155,
          dmg: 135,
          color: '#ff6a1a',
          lifeMs: 3600,
          maxLifeMs: 3600,
          tickAccumMs: 260,
          done: false,
        });
        break;
      case 'shuriken':
        for (let i = 0; i < 5; i++) {
          const ang = (i - 2) * 0.14;
          const speed = 780;
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: true,
            pierce: true,
            shuriken: true,
            freezeHit: true,
            isSkill: true,
            hitIds: new Set<number>(),
            x: p.x + p.face * 20,
            y: p.y - 32,
            vx: Math.cos(ang) * speed * p.face,
            vy: Math.sin(ang) * speed,
            dmg: 175,
            color: '#66e0ff',
            lifeMs: 950,
          });
        }
        break;
      case 'blink': {
        const startX = p.x;
        const endX = Math.max(40, Math.min(WORLD_W - 40, p.x + p.face * 240));
        p.invulnMs = Math.max(p.invulnMs, 500);
        this.sound.playDash();
        this.spawnBurst(startX, p.y - 30, '#66e0ff', 12);
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const minX = Math.min(startX, endX) - 30;
          const maxX = Math.max(startX, endX) + 30;
          if (e.x >= minX && e.x <= maxX) {
            this.damageEnemy(e, 270, '#66e0ff', false, true);
            e.freezeMs = Math.max(e.freezeMs, e.kind === 'boss' ? 600 : 1800);
          }
        }
        p.x = endX;
        this.fx.push({
          kind: 'ring',
          x: startX,
          y: p.y - 20,
          face: p.face,
          radius: 0,
          maxRadius: 165,
          dmg: 140,
          freeze: true,
          lifeMs: 320,
          maxLifeMs: 320,
          tickAccumMs: 0,
          done: false,
        });
        this.spawnBurst(endX, p.y - 30, '#66e0ff', 14);
        break;
      }
      case 'blizzard': {
        const stormX = Math.max(90, Math.min(WORLD_W - 90, p.x + p.face * 165));
        this.fx.push({
          kind: 'blizzard',
          x: stormX,
          y: GROUND_Y,
          face: p.face,
          radius: 195,
          dmg: 115,
          color: '#66e0ff',
          lifeMs: 3200,
          maxLifeMs: 3200,
          tickAccumMs: 280,
          done: false,
        });
        break;
      }
      case 'lightning':
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        for (let i = 0; i < 3; i++) {
          const lx = Math.max(60, Math.min(WORLD_W - 60, p.x + p.face * (95 + i * 110)));
          this.fx.push({
            kind: 'lightning',
            x: lx,
            y: GROUND_Y,
            face: p.face,
            radius: 56,
            color: '#ffd726',
            lifeMs: 360,
            maxLifeMs: 360,
            tickAccumMs: 0,
            done: false,
          });
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.abs(e.x - lx) < e.w * 0.5 + 56) {
              this.damageEnemy(e, 310, '#ffd726', false, true);
            }
          }
          this.spawnBurst(lx, GROUND_Y - 14, '#ffd726', 10);
        }
        break;
      case 'hammerslam':
        this.shakeIntensity = Math.max(this.shakeIntensity, 15);
        this.fx.push({
          kind: 'ring',
          x: p.x,
          y: p.y - 16,
          face: p.face,
          radius: 0,
          maxRadius: 245,
          dmg: 460,
          color: '#ffd726',
          lifeMs: 380,
          maxLifeMs: 380,
          tickAccumMs: 0,
          done: false,
        });
        this.spawnBurst(p.x, GROUND_Y - 12, '#ffd726', 18);
        break;
      case 'chain': {
        this.shakeIntensity = Math.max(this.shakeIntensity, 10);
        const candidates = this.enemies
          .filter((e) => e.hp > 0 && Math.abs(e.x - p.x) < 560)
          .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))
          .slice(0, 6);
        const pts: Array<{ x: number; y: number }> = [{ x: p.x, y: p.y - 36 }];
        for (const e of candidates) {
          const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          pts.push({ x: e.x, y: cy });
          this.damageEnemy(e, 265, '#ffd726', false, true);
        }
        if (pts.length === 1) {
          pts.push({ x: p.x + p.face * 320, y: p.y - 36 });
        }
        this.fx.push({
          kind: 'chain',
          x: p.x,
          y: p.y - 36,
          face: p.face,
          radius: 0,
          color: '#ffd726',
          points: pts,
          lifeMs: 340,
          maxLifeMs: 340,
          tickAccumMs: 0,
          done: false,
        });
        break;
      }
      case 'thrust':
        p.invulnMs = Math.max(p.invulnMs, 380);
        p.x = Math.max(24, Math.min(WORLD_W - 24, p.x + p.face * 85));
        this.shakeIntensity = Math.max(this.shakeIntensity, 9);
        this.fx.push({
          kind: 'beam',
          x: p.x,
          y: p.y - 32,
          face: p.face,
          radius: 0,
          dmg: 145,
          thickness: 44,
          color: '#72eb5b',
          secondaryColor: '#ffd24d',
          lifeMs: 420,
          maxLifeMs: 420,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'roar':
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        this.fx.push({
          kind: 'ring',
          x: p.x,
          y: p.y - 20,
          face: p.face,
          radius: 0,
          maxRadius: 235,
          dmg: 320,
          healPct: 0.12,
          color: '#ffd24d',
          lifeMs: 360,
          maxLifeMs: 360,
          tickAccumMs: 0,
          done: false,
        });
        break;
      case 'dive':
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
        this.fx.push({
          kind: 'dragon',
          x: p.x + p.face * 24,
          y: GROUND_Y - 40,
          face: p.face,
          radius: 85,
          dmg: 220,
          color: '#72eb5b',
          secondaryColor: '#ffd24d',
          lifeMs: 1100,
          maxLifeMs: 1100,
          tickAccumMs: 160,
          done: false,
        });
        break;
    }

    this.emitHud(true);
  }

  private executeUlt() {
    const p = this.player;
    if (p.rage < 100 || p.ultTimerMs > 0) return;

    p.ultTimerMs = ULT_TRANSFORM_DURATION_MS;
    p.invulnMs = Math.max(p.invulnMs, 650);
    this.hitstopMs = 75;
    this.shakeIntensity = Math.max(this.shakeIntensity, 16);
    this.sound.playUlt();
    this.vibrate(90);
    this.recordMissionProgress('ultimates', 1);

    // Short screen flash on transformation start
    this.fx.push({
      kind: 'ult',
      x: 0,
      y: 0,
      face: p.face,
      radius: 0,
      lifeMs: 360,
      maxLifeMs: 360,
      tickAccumMs: 0,
      done: false,
    });

    // Expanding aura ring around hero
    this.fx.push({
      kind: 'ring',
      x: p.x,
      y: p.y - 36,
      face: p.face,
      radius: 0,
      maxRadius: 185,
      dmg: 0,
      color: this.hero.color,
      lifeMs: 360,
      maxLifeMs: 360,
      tickAccumMs: 0,
      done: true,
    });

    this.spawnBurst(p.x, p.y - 38, this.hero.color, 26);
    this.damageNumbers.push({
      x: p.x,
      y: p.y - 104,
      text: 'AWAKENED!',
      color: this.hero.color,
      big: true,
      lifeMs: 900,
      maxLifeMs: 900,
    });
    this.emitHud(true);
  }

  private damageEnemy(
    e: Enemy,
    baseDmg: number,
    color: string,
    isProc = false,
    isSkill = false
  ) {
    if (e.teleportMs > 0) return;
    let scaledDmg =
      baseDmg *
      (1 +
        this.upgrades.damage * 0.2 +
        (this.runGearBonus.atkPct + this.runSkillBonus.dmgPct) / 100);
    if (isSkill && this.runSkillBonus.skillDmgPct > 0) {
      scaledDmg *= 1 + this.runSkillBonus.skillDmgPct / 100;
    }
    if (this.player.ultTimerMs > 0) {
      scaledDmg *= 1.5;
    }
    if (this.saveData.equippedWeapon === 'sword') {
      scaledDmg *= 1.15;
    }
    if (e.freezeMs > 0) scaledDmg *= 1.3;
    let isCrit = false;
    const totalCritChance = this.runGearBonus.critPct + this.runSkillBonus.critChancePct;
    if (!isProc && Math.random() * 100 < totalCritChance) {
      scaledDmg *= 2 + this.runSkillBonus.critDmgPct / 100;
      isCrit = true;
    }
    e.hp -= scaledDmg;
    e.hitFlashMs = 90;
    if (e.kind !== 'boss') {
      e.kx = (e.x > this.player.x ? 1 : -1) * 260;
    }

    if (!isProc && this.runSkillBonus.lifestealPct > 0 && this.player.hp > 0 && this.player.hp < this.player.maxHp) {
      const heal = Math.max(1, Math.round(scaledDmg * (this.runSkillBonus.lifestealPct / 100)));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
    }

    if (!this.rageLock && !isProc && this.player.ultTimerMs <= 0) {
      const baseRage = baseDmg >= 200 ? 5 : 2.5;
      this.player.rage = Math.min(
        100,
        this.player.rage + baseRage * (1 + this.runSkillBonus.rageGainPct / 100)
      );
    }

    if (!isProc) {
      this.hits += 1;
      this.maxHits = Math.max(this.maxHits, this.hits);
      this.hitDecayMs = 1500;
    }

    const hitShake = isCrit ? 10 : scaledDmg >= 250 ? 8 : e.kind === 'boss' ? 4 : 6;
    this.shakeIntensity = Math.max(this.shakeIntensity, hitShake);
    const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
    this.spawnBurst(e.x, cy, isCrit ? '#ffeb3b' : color, isCrit ? 10 : 6);
    this.damageNumbers.push({
      x: e.x + (Math.random() * 14 - 7),
      y: cy - e.h * 0.5 - 8,
      text: `${Math.round(scaledDmg)}${isCrit ? '!' : ''}`,
      color: isCrit ? '#ffeb3b' : color,
      big: isCrit,
      lifeMs: 580,
      maxLifeMs: 580,
    });
    if (isCrit) {
      this.sound.playCrit();
    }
    this.sound.playHit(scaledDmg >= 220, e.hp <= 0);

    if (!isProc) {
      if (this.saveData.equippedWeapon === 'fire-blade' && e.hp > 0) {
        e.burnMs = 3000;
        e.burnDmg = Math.max(35, Math.round(scaledDmg * 0.16));
      }
      if (this.saveData.equippedWeapon === 'thunder-blade' && Math.random() < 0.1) {
        const nearby = this.enemies
          .filter(
            (other) =>
              other.id !== e.id &&
              other.hp > 0 &&
              Math.abs(other.x - e.x) < 340
          )
          .sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))
          .slice(0, 3);
        const chainTargets = nearby.length > 0 ? nearby : e.hp > 0 ? [e] : [];
        if (chainTargets.length > 0) {
          const pts: Array<{ x: number; y: number }> = [{ x: e.x, y: cy }];
          const arcDmg = Math.max(40, Math.round(baseDmg * 0.65));
          for (const target of chainTargets) {
            const tcy = target.kind === 'bat' ? target.y : GROUND_Y - target.h * 0.5;
            pts.push({ x: target.x, y: tcy });
            this.damageEnemy(target, arcDmg, '#ffe033', true);
          }
          this.fx.push({
            kind: 'chain',
            x: e.x,
            y: cy,
            face: 1,
            radius: 0,
            color: '#ffe033',
            points: pts,
            lifeMs: 280,
            maxLifeMs: 280,
            tickAccumMs: 0,
            done: false,
          });
          this.sound.playSkill(3);
        }
      }
    }
  }

  private hurtPlayer(dmg: number) {
    const p = this.player;
    if (
      p.invulnMs > 0 ||
      this.pendingOutcome ||
      this.pendingShop ||
      this.pendingBossVictoryMs > 0
    ) {
      return;
    }

    let dmgMult = 1 - this.runSkillBonus.dmgReductionPct / 100;
    if (p.ultTimerMs > 0) {
      dmgMult *= 0.5;
    }
    const reducedDmg = Math.max(1, Math.round(dmg * dmgMult));
    p.hp = Math.max(0, p.hp - reducedDmg);
    p.invulnMs = 500;
    p.vy = -180;
    this.hits = 0;
    this.shakeIntensity = Math.max(this.shakeIntensity, 9);
    this.spawnBurst(p.x, p.y - 30, '#f44', 9);
    this.sound.playHurt();
    this.vibrate(30);

    if (p.hp <= 0) {
      if (this.runSkillBonus.reviveOnce && !this.reviveUsed) {
        this.reviveUsed = true;
        p.hp = Math.max(1, Math.round(p.maxHp * 0.5));
        p.invulnMs = 2000;
        p.vy = -300;
        this.shakeIntensity = Math.max(this.shakeIntensity, 14);
        this.spawnBurst(p.x, p.y - 30, this.hero.color, 24);
        this.sound.playLevelUp();
        this.vibrate(70);
        this.damageNumbers.push({
          x: p.x,
          y: p.y - 96,
          text: 'REVIVE!',
          color: this.hero.color,
          big: true,
          lifeMs: 1000,
          maxLifeMs: 1000,
        });
        this.showToast('Undying Will! Revived at 50% HP', this.hero.color);
        this.emitHud(true);
        return;
      }

      this.emitHud(true);
      this.sound.playDefeat();
      this.pendingOutcome = 'GAME_OVER';
      this.endDelayMs = 650;
      return;
    }

    this.emitHud(true);
  }

  private updateSpawning(dtMs: number) {
    if (this.bossId === null && this.kills >= this.targetKills) {
      this.spawnBoss();
      return;
    }

    if (
      this.bossId !== null ||
      this.kills + this.enemies.length >= this.targetKills ||
      this.enemies.length >= Math.min(12, 5 + this.stage)
    ) {
      return;
    }

    this.spawnTimerMs -= dtMs;
    if (this.spawnTimerMs <= 0) {
      this.spawnEnemy();
      const baseMs = Math.max(580, 1650 - this.stage * 200);
      this.spawnTimerMs = baseMs;
    }
  }

  private spawnEnemy() {
    const side = Math.random() < 0.5 ? -1 : 1;
    let sx = side < 0 ? this.camX - 50 : this.camX + LOGICAL_W + 50;
    sx = Math.max(-30, Math.min(WORLD_W + 30, sx));
    const r = Math.random();

    if (this.stage >= 2 && r < 0.2) {
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: 'bat',
        x: sx,
        y: 165,
        kx: 0,
        w: 32,
        h: 26,
        hp: 150,
        maxHp: 150,
        speed: 130 + this.stage * 14,
        dmg: 40 + this.stage * 8,
        attackCooldownMs: 0,
        hitFlashMs: 0,
        freezeMs: 0,
        burnMs: 0,
        burnTickMs: 0,
        burnDmg: 0,
        orbHitCdMs: 0,
        phase: Math.random() * 6,
        swoopMs: 0,
        bossTimerMs: 0,
        bossNextAction: 'dash',
        slamTelegraphMs: 0,
        slamMaxTelegraphMs: 750,
        dashTelegraphMs: 0,
        dashMaxTelegraphMs: 700,
        dashActiveMs: 0,
        dashDir: 1,
        dashHitPlayer: false,
        bossEnragedTriggered: false,
        teleportMs: 0,
        teleportCooldownMs: 0,
      });
    } else if (this.stage >= 2 && r < 0.38) {
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: 'archer',
        x: sx,
        y: GROUND_Y,
        kx: 0,
        w: 28,
        h: 52,
        hp: 200,
        maxHp: 200,
        speed: 82,
        dmg: 40 + this.stage * 8,
        attackCooldownMs: 950,
        hitFlashMs: 0,
        freezeMs: 0,
        burnMs: 0,
        burnTickMs: 0,
        burnDmg: 0,
        orbHitCdMs: 0,
        phase: Math.random() * 6,
        swoopMs: 0,
        bossTimerMs: 0,
        bossNextAction: 'dash',
        slamTelegraphMs: 0,
        slamMaxTelegraphMs: 750,
        dashTelegraphMs: 0,
        dashMaxTelegraphMs: 700,
        dashActiveMs: 0,
        dashDir: 1,
        dashHitPlayer: false,
        bossEnragedTriggered: false,
        teleportMs: 0,
        teleportCooldownMs: 0,
      });
    } else if (r < 0.55) {
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: 'hound',
        x: sx,
        y: GROUND_Y,
        kx: 0,
        w: 48,
        h: 30,
        hp: 180,
        maxHp: 180,
        speed: 195,
        dmg: 45 + this.stage * 8,
        attackCooldownMs: 0,
        hitFlashMs: 0,
        freezeMs: 0,
        burnMs: 0,
        burnTickMs: 0,
        burnDmg: 0,
        orbHitCdMs: 0,
        phase: Math.random() * 6,
        swoopMs: 0,
        bossTimerMs: 0,
        bossNextAction: 'dash',
        slamTelegraphMs: 0,
        slamMaxTelegraphMs: 750,
        dashTelegraphMs: 0,
        dashMaxTelegraphMs: 700,
        dashActiveMs: 0,
        dashDir: 1,
        dashHitPlayer: false,
        bossEnragedTriggered: false,
        teleportMs: 0,
        teleportCooldownMs: 0,
      });
    } else {
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: 'fiend',
        x: sx,
        y: GROUND_Y,
        kx: 0,
        w: 32,
        h: 56,
        hp: 240,
        maxHp: 240,
        speed: 78 + this.stage * 10,
        dmg: 50 + this.stage * 10,
        attackCooldownMs: 0,
        hitFlashMs: 0,
        freezeMs: 0,
        burnMs: 0,
        burnTickMs: 0,
        burnDmg: 0,
        orbHitCdMs: 0,
        phase: Math.random() * 6,
        swoopMs: 0,
        bossTimerMs: 0,
        bossNextAction: 'dash',
        slamTelegraphMs: 0,
        slamMaxTelegraphMs: 750,
        dashTelegraphMs: 0,
        dashMaxTelegraphMs: 700,
        dashActiveMs: 0,
        dashDir: 1,
        dashHitPlayer: false,
        bossEnragedTriggered: false,
        teleportMs: 0,
        teleportCooldownMs: 0,
      });
    }
  }

  private spawnBoss() {
    const isBig = this.stage % 5 === 0;
    const bx =
      this.player.x + 420 < WORLD_W - 70
        ? this.player.x + 420
        : this.player.x - 420;
    const hp = 3000 + this.stage * 1500 + (isBig ? 2500 : 0);
    const boss: Enemy = {
      id: this.nextEnemyId++,
      kind: 'boss',
      x: bx,
      y: GROUND_Y,
      kx: 0,
      w: isBig ? 114 : 96,
      h: isBig ? 174 : 140,
      hp,
      maxHp: hp,
      speed: Math.min(135, 64 + this.stage * 6),
      dmg: 100 + this.stage * 20,
      attackCooldownMs: 0,
      hitFlashMs: 0,
      freezeMs: 0,
      burnMs: 0,
      burnTickMs: 0,
      burnDmg: 0,
      orbHitCdMs: 0,
      phase: 0,
      swoopMs: 0,
      bossTimerMs: 1450,
      bossNextAction: 'dash',
      slamTelegraphMs: 0,
      slamMaxTelegraphMs: 750,
      dashTelegraphMs: 0,
      dashMaxTelegraphMs: 700,
      dashActiveMs: 0,
      dashDir: 1,
      dashHitPlayer: false,
      bossEnragedTriggered: false,
      teleportMs: 0,
      teleportCooldownMs: 2600,
    };
    this.bossId = boss.id;
    this.enemies.push(boss);
    this.stageBannerTimerMs = 2200;
    this.sound.playBossSpawn();
    this.shakeIntensity = isBig ? 16 : 12;
    this.emitHud(true);
  }

  private performBossSlam(e: Enemy, enraged: boolean) {
    const isBig = this.stage % 5 === 0;
    const maxR = isBig ? 280 : 215;
    let slamHit = false;
    if (Math.abs(this.player.x - e.x) < e.w * 0.72 && this.player.y > GROUND_Y - 78) {
      this.hurtPlayer(Math.round(e.dmg * 1.4));
      slamHit = true;
    }

    this.fx.push({
      kind: 'ering',
      x: e.x,
      y: GROUND_Y,
      face: 1,
      radius: 24,
      maxRadius: maxR,
      dmg: Math.round(e.dmg * 1.2),
      color: enraged ? '#ff2a2a' : '#ff6611',
      lifeMs: 440,
      maxLifeMs: 440,
      tickAccumMs: 0,
      done: slamHit,
    });
    this.spawnBurst(e.x - 42, GROUND_Y - 6, enraged ? '#ff2a2a' : '#ff7722', 10);
    this.spawnBurst(e.x + 42, GROUND_Y - 6, enraged ? '#ff2a2a' : '#ff7722', 10);
    this.shakeIntensity = Math.max(this.shakeIntensity, isBig ? 19 : 15);
    this.sound.playSlam();
    this.vibrate(70);
  }

  private updateEnemies(dt: number, dtMs: number) {
    const p = this.player;

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;

      if (e.attackCooldownMs > 0) e.attackCooldownMs = Math.max(0, e.attackCooldownMs - dtMs);
      if (e.hitFlashMs > 0) e.hitFlashMs = Math.max(0, e.hitFlashMs - dtMs);
      if (e.orbHitCdMs > 0) e.orbHitCdMs = Math.max(0, e.orbHitCdMs - dtMs);
      if (e.burnMs > 0) {
        e.burnMs = Math.max(0, e.burnMs - dtMs);
        e.burnTickMs += dtMs;
        if (Math.random() < 0.35) {
          const bcy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          this.spawnBurst(
            e.x + (Math.random() - 0.5) * e.w * 0.7,
            bcy + (Math.random() - 0.5) * e.h * 0.5,
            '#ff551a',
            1
          );
        }
        if (e.burnTickMs >= 500) {
          e.burnTickMs -= 500;
          const bcy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          e.hp -= e.burnDmg;
          this.spawnBurst(e.x, bcy, '#ff551a', 4);
          this.damageNumbers.push({
            x: e.x + (Math.random() * 12 - 6),
            y: bcy - e.h * 0.45 - 6,
            text: `${Math.round(e.burnDmg)}`,
            color: '#ff6a1a',
            lifeMs: 460,
            maxLifeMs: 460,
          });
          if (e.hp <= 0) continue;
        }
      }
      if (e.freezeMs > 0) {
        e.freezeMs = Math.max(0, e.freezeMs - dtMs);
        continue;
      }

      if (Math.abs(e.kx) > 2) {
        e.x += e.kx * dt;
        e.kx *= Math.pow(0.002, dt);
      } else {
        e.kx = 0;
      }

      const d = p.x - e.x;
      const ad = Math.abs(d);
      const dir = d >= 0 ? 1 : -1;

      if (e.kind === 'bat') {
        e.x += dir * Math.min(e.speed * dt, ad);
        const targetY =
          e.swoopMs > 0
            ? p.y - 30
            : 155 + Math.sin(this.ambientTimeSec * 3 + e.phase) * 48;
        if (e.swoopMs > 0) e.swoopMs = Math.max(0, e.swoopMs - dtMs);
        e.y += (targetY - e.y) * Math.min(1, dt * 4.8);
        if (ad < 165 && e.attackCooldownMs <= 0 && e.swoopMs <= 0 && Math.random() < 0.04) {
          e.swoopMs = 750;
        }
        if (ad < 26 && Math.abs(e.y - (p.y - 30)) < 32 && e.attackCooldownMs <= 0) {
          this.hurtPlayer(e.dmg);
          e.attackCooldownMs = 1300;
        }
      } else if (e.kind === 'archer') {
        if (ad > 360) e.x += dir * e.speed * dt;
        else if (ad < 250) e.x -= dir * e.speed * dt;
        if (e.attackCooldownMs <= 0 && ad < 500) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            fromPlayer: false,
            x: e.x,
            y: GROUND_Y - 34,
            vx: dir * 420,
            vy: 0,
            dmg: e.dmg,
            color: '#f80',
            lifeMs: 2000,
          });
          e.attackCooldownMs = 1800;
          this.sound.playShoot();
        }
      } else if (e.kind === 'boss') {
        const isBig = this.stage % 5 === 0;
        const enraged = e.hp <= e.maxHp * 0.5;
        if (enraged && !e.bossEnragedTriggered) {
          e.bossEnragedTriggered = true;
          this.shakeIntensity = Math.max(this.shakeIntensity, 16);
          this.hitstopMs = Math.max(this.hitstopMs, 60);
          this.sound.playBossEnrage();
          this.vibrate(75);
          this.spawnBurst(e.x, GROUND_Y - e.h * 0.5, '#ff2222', 24);
          this.showToast(`${this.getBossTitle(this.stage)} ENRAGED!`, '#ff3333');
          this.emitHud(true);
        }

        if (enraged && Math.random() < 0.35) {
          this.spawnBurst(
            e.x + (Math.random() - 0.5) * e.w * 0.8,
            GROUND_Y - Math.random() * e.h * 0.8,
            '#ff2222',
            1
          );
        }

        if (e.teleportMs > 0) {
          e.teleportMs -= dtMs;
          if (e.teleportMs <= 0) {
            e.teleportMs = 0;
            this.spawnBurst(e.x, GROUND_Y - e.h * 0.45, enraged ? '#ff2222' : '#aa55ff', 14);
            const warpDir = Math.random() < 0.5 ? -1 : 1;
            e.x = Math.max(60, Math.min(WORLD_W - 60, p.x + warpDir * 240));
            this.spawnBurst(e.x, GROUND_Y - e.h * 0.45, enraged ? '#ff2222' : '#aa55ff', 14);
            this.sound.playTeleport();
          }
        } else if (e.dashTelegraphMs > 0) {
          e.dashTelegraphMs -= dtMs;
          if (e.dashTelegraphMs <= 0) {
            e.dashTelegraphMs = 0;
            e.dashActiveMs = enraged ? 380 : 450;
            e.dashHitPlayer = false;
            this.sound.playBossDash();
            this.shakeIntensity = Math.max(this.shakeIntensity, 8);
          }
        } else if (e.dashActiveMs > 0) {
          e.dashActiveMs = Math.max(0, e.dashActiveMs - dtMs);
          const dashSpeed = (enraged ? 1160 : 900) * (isBig ? 1.1 : 1);
          e.x += e.dashDir * dashSpeed * dt;
          if (Math.random() < 0.7) {
            this.spawnBurst(
              e.x - e.dashDir * e.w * 0.45,
              GROUND_Y - e.h * 0.35,
              enraged ? '#ff2222' : this.getBossColor(this.stage),
              2
            );
          }
          if (
            !e.dashHitPlayer &&
            Math.abs(p.x - e.x) < e.w * 0.5 + 22 &&
            p.y > GROUND_Y - e.h * 0.85
          ) {
            e.dashHitPlayer = true;
            this.hurtPlayer(Math.round(e.dmg * 1.25));
            this.shakeIntensity = Math.max(this.shakeIntensity, 15);
          }
          if (e.x <= 60 || e.x >= WORLD_W - 60) {
            e.x = Math.max(60, Math.min(WORLD_W - 60, e.x));
            e.dashActiveMs = 0;
            this.shakeIntensity = Math.max(this.shakeIntensity, 10);
          }
        } else if (e.slamTelegraphMs > 0) {
          e.slamTelegraphMs -= dtMs;
          if (e.slamTelegraphMs <= 0) {
            e.slamTelegraphMs = 0;
            this.performBossSlam(e, enraged);
          }
        } else {
          if (ad > 76) e.x += dir * e.speed * (enraged ? 1.55 : 1) * dt;
          e.bossTimerMs -= dtMs;
          if (e.bossTimerMs <= 0) {
            e.bossTimerMs = enraged ? 950 : 1550;
            if (e.bossNextAction === 'dash') {
              e.dashDir = p.x >= e.x ? 1 : -1;
              e.dashMaxTelegraphMs = enraged ? 480 : 700;
              e.dashTelegraphMs = e.dashMaxTelegraphMs;
              e.bossNextAction = 'slam';
              this.sound.playTelegraph(true);
            } else if (e.bossNextAction === 'slam') {
              e.slamMaxTelegraphMs = enraged ? 520 : 750;
              e.slamTelegraphMs = e.slamMaxTelegraphMs;
              e.bossNextAction = 'volley';
              this.sound.playTelegraph(true);
            } else {
              const burstCount = (isBig ? 5 : 3) + (enraged ? 2 : 0);
              const projSpeed = (enraged ? 450 : 360) + (isBig ? 30 : 0);
              const originY = GROUND_Y - e.h * 0.42;
              const baseAngle = dir > 0 ? -0.08 : Math.PI + 0.08;
              const spreadStep = 0.16;
              for (let i = 0; i < burstCount; i++) {
                const ang = baseAngle + (i - (burstCount - 1) * 0.5) * spreadStep;
                this.projectiles.push({
                  id: this.nextProjectileId++,
                  fromPlayer: false,
                  x: e.x + dir * (e.w * 0.35),
                  y: originY,
                  vx: Math.cos(ang) * projSpeed,
                  vy: Math.sin(ang) * projSpeed,
                  dmg: Math.round(e.dmg * 0.62),
                  color: enraged ? '#ff3333' : this.getBossColor(this.stage),
                  lifeMs: 2400,
                });
              }
              if (this.stage >= 3 && this.enemies.length < 10) {
                [-56, 56].forEach((offset) => {
                  this.enemies.push({
                    id: this.nextEnemyId++,
                    kind: 'hound',
                    x: Math.max(20, Math.min(WORLD_W - 20, e.x + offset)),
                    y: GROUND_Y,
                    kx: 0,
                    w: 48,
                    h: 30,
                    hp: 180,
                    maxHp: 180,
                    speed: 195,
                    dmg: 45 + this.stage * 8,
                    attackCooldownMs: 400,
                    hitFlashMs: 0,
                    freezeMs: 0,
                    burnMs: 0,
                    burnTickMs: 0,
                    burnDmg: 0,
                    orbHitCdMs: 0,
                    phase: Math.random() * 6,
                    swoopMs: 0,
                    bossTimerMs: 0,
                    bossNextAction: 'dash',
                    slamTelegraphMs: 0,
                    slamMaxTelegraphMs: 750,
                    dashTelegraphMs: 0,
                    dashMaxTelegraphMs: 700,
                    dashActiveMs: 0,
                    dashDir: 1,
                    dashHitPlayer: false,
                    bossEnragedTriggered: false,
                    teleportMs: 0,
                    teleportCooldownMs: 0,
                  });
                });
              }
              this.sound.playShoot();
              this.shakeIntensity = Math.max(this.shakeIntensity, 6);
              e.bossNextAction = 'dash';
            }
          }

          if ([2, 4, 0].includes(this.stage % 5)) {
            e.teleportCooldownMs -= dtMs;
            if (e.teleportCooldownMs <= 0) {
              e.teleportCooldownMs = enraged ? 3400 : 4600;
              e.teleportMs = 450;
              this.spawnBurst(e.x, GROUND_Y - e.h * 0.45, enraged ? '#ff2222' : '#aa55ff', 12);
            }
          }

          if (ad < e.w * 0.5 + 26 && e.attackCooldownMs <= 0 && p.y > GROUND_Y - 45) {
            this.hurtPlayer(e.dmg);
            e.attackCooldownMs = 1150;
          }
        }
      } else {
        if (ad > e.w * 0.5 + 16) e.x += dir * e.speed * dt;
        if (ad < e.w * 0.5 + 32 && e.attackCooldownMs <= 0 && p.y > GROUND_Y - 45) {
          this.hurtPlayer(e.dmg);
          e.attackCooldownMs = e.kind === 'hound' ? 920 : 1150;
        }
      }

      e.x = Math.max(-40, Math.min(WORLD_W + 40, e.x));
    }

    let bossDead = false;
    let killedThisStep = 0;
    this.enemies = this.enemies.filter((e) => {
      if (e.hp <= 0) {
        this.kills += 1;
        this.totalKills += 1;
        killedThisStep += 1;
        const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
        this.spawnBurst(e.x, cy, this.hero.color, e.kind === 'boss' ? 28 : 12);
        this.sound.playHit(true, true);

        const isBoss = e.id === this.bossId;
        const count = isBoss ? 18 : 3;
        const val = isBoss ? 4 : 1;
        for (let i = 0; i < count; i++) {
          this.coins.push({
            kind: 'gold',
            x: e.x,
            y: cy,
            vx: (Math.random() * 2 - 1) * 240,
            vy: -140 - Math.random() * 260,
            ageMs: 0,
            value: val,
          });
        }
        if (!isBoss && Math.random() < 0.18) {
          this.coins.push({
            kind: 'heal',
            x: e.x,
            y: cy,
            vx: (Math.random() * 2 - 1) * 140,
            vy: -240,
            ageMs: 0,
            value: 150,
          });
        }
        if (isBoss) {
          this.spawnLootDrop(e.x, cy, true);
          if (this.stage % 5 === 0) {
            this.spawnLootDrop(e.x, cy, true);
          }
        } else if (Math.random() < 0.04 + this.stage * 0.002) {
          this.spawnLootDrop(e.x, cy, false);
        }

        if (isBoss) bossDead = true;
        return false;
      }
      return true;
    });

    if (killedThisStep > 0) {
      this.recordMissionProgress('kills', killedThisStep);
    }

    if (bossDead) {
      this.bossId = null;
      this.hitstopMs = 0;
      this.shakeIntensity = 20;
      this.projectiles = [];
      this.addGold(50);
      this.bankProgress();
      this.awardSkillPoint(this.hero.id);
      this.recordMissionProgress('bosses', 1);
      this.recordMissionProgress('stages', 1);
      this.showToast(`+1 Skill Point (${this.hero.name})!`, this.hero.color);
      this.sound.playVictory();
      this.pendingBossVictoryMs = 1500;
      this.victoryFlashAlpha = 0.95;
      this.emitHud(true);
    }
  }

  private updateCoins(dt: number, dtMs: number) {
    const p = this.player;
    const kept: CoinDrop[] = [];
    for (const c of this.coins) {
      c.ageMs += dtMs;
      const dx = p.x - c.x;
      const dy = p.y - 30 - c.y;
      const dist = Math.hypot(dx, dy);

      if (c.ageMs < 400 || dist > 220) {
        c.vy += 880 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y > GROUND_Y - 5) {
          c.y = GROUND_Y - 5;
          c.vy *= -0.4;
          c.vx *= 0.78;
        }
      } else {
        const ang = Math.atan2(dy, dx);
        c.x += Math.cos(ang) * 560 * dt;
        c.y += Math.sin(ang) * 560 * dt;
      }

      if (dist < 26 && c.ageMs > 160) {
        if (c.kind === 'heal') {
          p.hp = Math.min(p.maxHp, p.hp + c.value);
          this.sound.playHealOrb();
        } else if (c.kind === 'item' && c.item) {
          this.itemsFound += 1;
          if (this.saveData.inventory.length < BAG_CAPACITY) {
            this.saveData = {
              ...this.saveData,
              inventory: [...this.saveData.inventory, c.item],
            };
            this.persistSaveData();
            this.showToast(
              `Found: ${c.item.name} (${formatGearStat(c.item)})`,
              RARITY_COLORS[c.item.rarity]
            );
            this.sound.playLoot(c.item.rarity);
          } else {
            const price = GEAR_SELL_PRICES[c.item.rarity] ?? 10;
            this.gold += price;
            this.goldEarned += price;
            this.recordMissionProgress('gold', price);
            this.showToast(`Bag full! Auto-sold ${c.item.name} +${price}g`, '#ffcc33');
            this.sound.playCoin();
          }
        } else {
          this.addGold(c.value);
          this.sound.playCoin();
        }
      } else {
        kept.push(c);
      }
    }
    this.coins = kept;
  }

  private spawnLootDrop(x: number, y: number, isBoss: boolean) {
    this.coins.push({
      kind: 'item',
      item: rollGearItem(this.stage, isBoss),
      x,
      y,
      vx: (Math.random() * 2 - 1) * 130,
      vy: -280,
      ageMs: 0,
      value: 0,
    });
  }

  private showToast(text: string, color: string) {
    this.toastText = text;
    this.toastColor = color;
    this.toastTimerMs = 2500;
  }

  private updateProjectiles(dt: number, dtMs: number) {
    const p = this.player;
    const alive: Projectile[] = [];

    for (const proj of this.projectiles) {
      if (proj.delayMs && proj.delayMs > 0) {
        proj.delayMs = Math.max(0, proj.delayMs - dtMs);
        alive.push(proj);
        continue;
      }

      if (proj.homing) {
        let best: Enemy | null = null;
        let bestDist = Infinity;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          const dist = Math.hypot(e.x - proj.x, cy - proj.y);
          if (dist < bestDist) {
            bestDist = dist;
            best = e;
          }
        }
        if (best) {
          const cy = best.kind === 'bat' ? best.y : GROUND_Y - best.h * 0.5;
          const dx = best.x - proj.x;
          const dy = cy - proj.y;
          const d = Math.hypot(dx, dy) || 1;
          const blend = Math.min(1, dt * 7);
          proj.vx += ((dx / d) * 480 - proj.vx) * blend;
          proj.vy += ((dy / d) * 480 - proj.vy) * blend;
        }
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.lifeMs -= dtMs;

      if (proj.lifeMs <= 0) continue;
      if (proj.meteor && proj.y >= GROUND_Y - 10) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 15);
        this.hitstopMs = Math.max(this.hitstopMs, 65);
        this.sound.playSlam();
        this.spawnBurst(proj.x, GROUND_Y - 12, '#ff6a1a', 22);
        this.fx.push({
          kind: 'ring',
          x: proj.x,
          y: GROUND_Y - 18,
          face: 1,
          radius: 0,
          maxRadius: 210,
          dmg: proj.dmg,
          color: '#ff6a1a',
          lifeMs: 360,
          maxLifeMs: 360,
          tickAccumMs: 0,
          done: false,
        });
        continue;
      }
      if (proj.rain && proj.y > GROUND_Y) continue;

      if (proj.fromPlayer) {
        let hitSingle = false;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
          if (
            Math.abs(proj.x - e.x) < e.w * 0.5 + (proj.meteor ? 32 : 10) &&
            Math.abs(proj.y - cy) < e.h * 0.5 + (proj.meteor ? 32 : 12)
          ) {
            if (proj.meteor) {
              this.shakeIntensity = Math.max(this.shakeIntensity, 15);
              this.hitstopMs = Math.max(this.hitstopMs, 65);
              this.sound.playSlam();
              this.spawnBurst(proj.x, cy, '#ff6a1a', 22);
              this.fx.push({
                kind: 'ring',
                x: proj.x,
                y: GROUND_Y - 18,
                face: 1,
                radius: 0,
                maxRadius: 210,
                dmg: proj.dmg,
                color: '#ff6a1a',
                lifeMs: 360,
                maxLifeMs: 360,
                tickAccumMs: 0,
                done: false,
              });
              hitSingle = true;
              break;
            } else if (proj.pierce) {
              if (!proj.hitIds) proj.hitIds = new Set<number>();
              if (!proj.hitIds.has(e.id)) {
                this.damageEnemy(e, proj.dmg, proj.color, false, Boolean(proj.isSkill));
                if (proj.freezeHit) {
                  e.freezeMs = Math.max(e.freezeMs, e.kind === 'boss' ? 450 : 1200);
                }
                proj.hitIds.add(e.id);
              }
            } else {
              this.damageEnemy(e, proj.dmg, proj.color, false, Boolean(proj.isSkill));
              hitSingle = true;
              break;
            }
          }
        }
        if (hitSingle) continue;
      } else {
        if (
          p.guardMs > 0 &&
          Math.abs(proj.x - p.x) < 72 &&
          Math.abs(proj.y - (p.y - 28)) < 54
        ) {
          proj.fromPlayer = true;
          proj.isSkill = true;
          proj.vx *= -1.5;
          proj.dmg *= 2;
          proj.color = this.hero.color;
          proj.lifeMs = 1600;
          this.spawnBurst(proj.x, proj.y, this.hero.color, 8);
          this.sound.playParry();
          alive.push(proj);
          continue;
        }

        if (
          p.atkTimerMs > 0 &&
          (proj.x - p.x) * p.face > -10 &&
          Math.abs(proj.x - p.x) < 88 &&
          Math.abs(proj.y - (p.y - 30)) < 54
        ) {
          this.spawnBurst(proj.x, proj.y, '#fbbf24', 7);
          this.sound.playParry();
          continue;
        }

        if (Math.abs(proj.x - p.x) < 18 && Math.abs(proj.y - (p.y - 30)) < 34) {
          this.hurtPlayer(proj.dmg);
          continue;
        }
      }

      alive.push(proj);
    }

    this.projectiles = alive;
  }

  private updateFx(dt: number, dtMs: number) {
    const p = this.player;
    const alive: VisualEffect[] = [];

    for (const q of this.fx) {
      q.lifeMs -= dtMs;
      if (q.kind === 'beam') {
        q.x = p.x;
        q.y = p.y - 32;
        q.tickAccumMs += dtMs;
        if (q.tickAccumMs >= 80) {
          q.tickAccumMs -= 80;
          const th = q.thickness ?? 36;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const dx = (e.x - p.x) * q.face;
            const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
            if (dx > -10 && dx < 450 && Math.abs(cy - q.y) < e.h * 0.5 + th * 0.8) {
              this.damageEnemy(e, q.dmg ?? 120, this.hero.color, false, true);
              if (q.freeze) {
                e.freezeMs = Math.max(e.freezeMs, e.kind === 'boss' ? 670 : 2000);
              }
            }
          }
        }
      } else if (q.kind === 'ring') {
        const maxR = q.maxRadius ?? 210;
        if (!q.done) {
          q.done = true;
          this.hitstopMs = Math.max(this.hitstopMs, 75);
          if (q.healPct && q.healPct > 0) {
            p.hp = Math.min(p.maxHp, p.hp + p.maxHp * q.healPct);
            this.sound.playHealOrb();
            this.damageNumbers.push({
              x: p.x,
              y: p.y - 96,
              text: '+HP',
              color: '#44ff88',
              lifeMs: 650,
              maxLifeMs: 650,
            });
          }
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
            if (Math.hypot(e.x - p.x, cy - (p.y - 20)) < maxR) {
              this.damageEnemy(e, q.dmg ?? 380, this.hero.color, false, true);
              if (q.freeze) {
                e.freezeMs = Math.max(e.freezeMs, e.kind === 'boss' ? 670 : 2500);
              } else {
                e.kx = (e.x > p.x ? 1 : -1) * (e.kind === 'boss' ? 140 : 620);
              }
            }
          }
        }
        q.radius += (maxR / (q.maxLifeMs / 1000)) * dt;
      } else if (q.kind === 'ering') {
        const maxR = q.maxRadius ?? 220;
        q.radius += (maxR / (q.maxLifeMs / 1000)) * dt;
        if (!q.done && q.dmg) {
          if (Math.abs(Math.abs(p.x - q.x) - q.radius) < 38 && p.y > GROUND_Y - 58) {
            this.hurtPlayer(q.dmg);
            q.done = true;
          }
        }
      } else if (q.kind === 'spikes') {
        q.tickAccumMs += dtMs;
        while (q.tickAccumMs >= 50 && (q.spikeIndex ?? 0) < 9) {
          q.tickAccumMs -= 50;
          const idx = q.spikeIndex ?? 0;
          q.spikeIndex = idx + 1;
          const sx = q.x + q.face * (52 + idx * 46);
          this.fx.push({
            kind: 'spike',
            x: sx,
            y: GROUND_Y,
            face: q.face,
            radius: 0,
            lifeMs: 360,
            maxLifeMs: 360,
            tickAccumMs: 0,
            done: false,
          });
          for (const e of this.enemies) {
            if (e.hp <= 0 || e.kind === 'bat') continue;
            if (Math.abs(e.x - sx) < e.w * 0.5 + 32) {
              this.damageEnemy(e, 220, this.hero.color, false, true);
            }
          }
        }
      } else if (q.kind === 'pull') {
        q.x = p.x;
        q.y = p.y - 20;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = p.x - e.x;
          if (Math.abs(dx) < 340 && Math.abs(dx) > 45) {
            e.x += Math.sign(dx) * (e.kind === 'boss' ? 75 : 360) * dt;
          }
        }
        if (q.lifeMs <= 0 && !q.done) {
          q.done = true;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.abs(e.x - p.x) < 140) {
              this.damageEnemy(e, 300, this.hero.color, false, true);
            }
          }
        }
      } else if (q.kind === 'orbs') {
        q.orbAngle = (q.orbAngle ?? 0) + dt * 7.2;
        for (let i = 0; i < 3; i++) {
          const ang = q.orbAngle + i * ((Math.PI * 2) / 3);
          const ox = p.x + Math.cos(ang) * 68;
          const oy = p.y - 30 + Math.sin(ang) * 36;
          for (const e of this.enemies) {
            if (e.hp <= 0 || e.orbHitCdMs > 0) continue;
            const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
            if (Math.abs(ox - e.x) < e.w * 0.5 + 16 && Math.abs(oy - cy) < e.h * 0.5 + 16) {
              this.damageEnemy(e, 110, this.hero.color, false, true);
              e.orbHitCdMs = 300;
            }
          }
        }
      } else if (q.kind === 'inferno') {
        q.x = p.x;
        q.y = p.y - 26;
        q.tickAccumMs += dtMs;
        if (Math.random() < 0.55) {
          this.spawnBurst(
            q.x + (Math.random() * 2 - 1) * q.radius * 0.85,
            GROUND_Y - 12,
            '#ff6a1a',
            1
          );
        }
        if (q.tickAccumMs >= 260) {
          q.tickAccumMs -= 260;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
            if (Math.hypot(e.x - q.x, cy - q.y) < q.radius + e.w * 0.4) {
              this.damageEnemy(e, q.dmg ?? 135, '#ff6a1a', false, true);
            }
          }
        }
      } else if (q.kind === 'blizzard') {
        q.tickAccumMs += dtMs;
        if (Math.random() < 0.7) {
          this.spawnBurst(
            q.x + (Math.random() * 2 - 1) * q.radius * 0.9,
            GROUND_Y - 120 - Math.random() * 80,
            '#66e0ff',
            1
          );
        }
        if (q.tickAccumMs >= 280) {
          q.tickAccumMs -= 280;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            if (Math.abs(e.x - q.x) < q.radius + e.w * 0.4) {
              this.damageEnemy(e, q.dmg ?? 115, '#66e0ff', false, true);
              e.freezeMs = Math.max(e.freezeMs, e.kind === 'boss' ? 450 : 1200);
            }
          }
        }
      } else if (q.kind === 'dragon') {
        q.x += q.face * 540 * dt;
        q.tickAccumMs += dtMs;
        if (Math.random() < 0.7) {
          this.spawnBurst(q.x, q.y + (Math.random() - 0.5) * 40, '#ffd24d', 1);
        }
        if (q.tickAccumMs >= 160) {
          q.tickAccumMs -= 160;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const cy = e.kind === 'bat' ? e.y : GROUND_Y - e.h * 0.5;
            if (Math.abs(e.x - q.x) < q.radius + e.w * 0.5 && Math.abs(cy - q.y) < 105) {
              this.damageEnemy(e, q.dmg ?? 220, '#72eb5b', false, true);
            }
          }
        }
      }

      if (q.lifeMs > 0) alive.push(q);
    }

    this.fx = alive;
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    let spawned = 0;
    for (const pt of this.particles) {
      if (!pt.active) {
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = (Math.random() * 2 - 1) * 260;
        pt.vy = -Math.random() * 340;
        pt.gravityScale = 1;
        pt.size = 3;
        pt.maxLifeMs = 420;
        pt.lifeMs = 420;
        pt.color = color;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private spawnAuraParticle(x: number, y: number, color: string) {
    for (const pt of this.particles) {
      if (!pt.active) {
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = (Math.random() * 2 - 1) * 44;
        pt.vy = -120 - Math.random() * 140;
        pt.gravityScale = -0.25;
        pt.size = 3 + Math.random() * 3;
        pt.maxLifeMs = 460;
        pt.lifeMs = 460;
        pt.color = Math.random() < 0.25 ? '#ffffff' : color;
        break;
      }
    }
  }

  private updateParticles(dt: number, dtMs: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 900 * (pt.gravityScale ?? 1) * dt;
      pt.lifeMs -= dtMs;
      if (pt.lifeMs <= 0) pt.active = false;
    }
  }

  private updateDamageNumbers(dt: number, dtMs: number) {
    for (const d of this.damageNumbers) {
      d.y -= 48 * dt;
      d.lifeMs -= dtMs;
    }
    this.damageNumbers = this.damageNumbers.filter((d) => d.lifeMs > 0);
  }

  private collectRemainingDrops() {
    const p = this.player;
    for (const c of this.coins) {
      if (c.kind === 'heal') {
        p.hp = Math.min(p.maxHp, p.hp + c.value);
      } else if (c.kind === 'item' && c.item) {
        this.itemsFound += 1;
        if (this.saveData.inventory.length < BAG_CAPACITY) {
          this.saveData = {
            ...this.saveData,
            inventory: [...this.saveData.inventory, c.item],
          };
          this.persistSaveData();
        } else {
          const price = GEAR_SELL_PRICES[c.item.rarity] ?? 10;
          this.addGold(price);
        }
      } else {
        this.addGold(c.value);
      }
    }
    this.coins = [];
  }

  private computeVictoryStars(hpRatio: number, stageTimeMs: number): 1 | 2 | 3 {
    let stars = 1;
    if (hpRatio >= 0.45) stars += 1;
    if (stageTimeMs <= 95000) stars += 1;
    return Math.max(1, Math.min(3, stars)) as 1 | 2 | 3;
  }

  private buildSummaryPayload(
    outcome: 'VICTORY' | 'GAME_OVER',
    isFinalVictory: boolean,
    isNewBest: boolean,
    bestTimeMs: number | null
  ): RunSummary {
    const hpRemaining = Math.max(0, Math.ceil(this.player.hp));
    const hpMax = Math.max(1, this.player.maxHp);
    const hpRatio = Math.max(0, Math.min(1, hpRemaining / hpMax));
    const stageTimeMs = Math.max(0, Math.round(this.elapsedMs - this.stageStartElapsedMs));
    const stageKills = Math.max(0, this.totalKills - this.stageStartKills);
    const stageGold = Math.max(0, this.goldEarned - this.stageStartGoldEarned);

    return {
      outcome,
      isFinalVictory,
      heroId: this.hero.id,
      heroName: this.hero.name,
      heroColor: this.hero.color,
      elapsedMs: Math.round(this.elapsedMs),
      stageTimeMs,
      stageReached: this.stage,
      maxStage: MAX_STAGE,
      mode: this.saveData.mode,
      totalKills: this.totalKills,
      stageKills,
      goldEarned: this.goldEarned,
      stageGold,
      bankTotal: this.saveData.bank,
      bestStage: this.saveData.bestStage,
      bestEndlessStage: this.saveData.bestEndlessStage,
      itemsFound: this.itemsFound,
      maxHits: this.maxHits,
      hpRemaining,
      hpMax,
      hpLeftPct: Math.round(hpRatio * 100),
      stars: this.computeVictoryStars(hpRatio, stageTimeMs),
      isNewBest,
      bestTimeMs,
    };
  }

  private finalizeStageVictory() {
    this.status = 'VICTORY';
    this.clearHeldInputs();
    this.bankProgress();
    const bestTimeMs = this.getBestTimeMs(this.hero.id);
    this.callbacks.onRunEnd(
      this.buildSummaryPayload('VICTORY', false, false, bestTimeMs)
    );
  }

  private finalizeRun(outcome: 'VICTORY' | 'GAME_OVER') {
    this.status = outcome;
    this.clearHeldInputs();
    this.bankProgress();
    let isNewBest = false;
    let bestTimeMs = this.getBestTimeMs(this.hero.id);
    if (outcome === 'VICTORY') {
      const saved = this.saveBestTimeIfFaster(this.hero.id, this.elapsedMs);
      isNewBest = saved.isNewBest;
      bestTimeMs = saved.bestTimeMs;
    }
    this.callbacks.onRunEnd(
      this.buildSummaryPayload(outcome, outcome === 'VICTORY', isNewBest, bestTimeMs)
    );
  }

  private buildHudSnapshot(): HudSnapshot {
    const boss = this.enemies.find((e) => e.id === this.bossId);
    const p = this.player;
    const mapDef = this.getActiveMapDef();
    return {
      heroId: this.hero.id,
      heroName: this.hero.name,
      heroColor: this.hero.color,
      skills: this.hero.skills,
      hp: Math.max(0, Math.ceil(p.hp)),
      maxHp: p.maxHp,
      rage: Math.round(p.rage),
      ultTimerMs: Math.round(p.ultTimerMs),
      ultMaxMs: ULT_TRANSFORM_DURATION_MS,
      gold: this.gold,
      upgrades: { ...this.upgrades },
      stage: this.stage,
      maxStage: MAX_STAGE,
      mode: this.saveData.mode,
      mapId: mapDef.id,
      mapName: mapDef.name,
      mapHazard: mapDef.hazardLabel,
      kills: this.kills,
      targetKills: this.targetKills,
      totalKills: this.totalKills,
      hits: this.hits,
      maxHits: this.maxHits,
      elapsedMs: Math.round(this.elapsedMs),
      dashCdMs: Math.round(p.dashCooldownMs),
      dashMaxCdMs: this.getEffectiveDashMaxCd(),
      skillCdsMs: [
        Math.round(p.skillCdsMs[0]),
        Math.round(p.skillCdsMs[1]),
        Math.round(p.skillCdsMs[2]),
      ],
      skillMaxCdsMs: this.getEffectiveSkillMaxCds(),
      bossActive: Boolean(boss),
      bossIsEpic: Boolean(boss && this.stage % 5 === 0),
      bossName: this.getBossTitle(this.stage),
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 3000 + this.stage * 1500,
      bossEnraged: Boolean(boss && boss.hp <= boss.maxHp * 0.5),
      stageBannerTimerMs: this.stageBannerTimerMs,
      itemsFound: this.itemsFound,
      toastText: this.toastText,
      toastColor: this.toastColor,
    };
  }

  private emitHud(force: boolean) {
    if (!force && this.status !== 'PLAYING') return;
    this.callbacks.onHudUpdate(this.buildHudSnapshot());
  }

  // -------------------- RENDERING --------------------

  private render() {
    const ctx = this.ctx;
    const mapDef = this.getActiveMapDef();
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const scaleX = this.cssWidth / LOGICAL_W;
    const scaleY = this.cssHeight / LOGICAL_H;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (this.cssWidth - LOGICAL_W * scale) * 0.5;
    const offsetY = (this.cssHeight - LOGICAL_H * scale) * 0.5;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.cssHeight);
    bgGrad.addColorStop(0, mapDef.skyTop);
    bgGrad.addColorStop(0.75, mapDef.skyBottom);
    bgGrad.addColorStop(0.76, mapDef.groundColor);
    bgGrad.addColorStop(1, '#020204');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    this.drawSkyBackdrop(ctx, mapDef);

    if (this.status !== 'SELECT') {
      ctx.save();
      const sx = this.shakeIntensity > 0.2 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
      const sy = this.shakeIntensity > 0.2 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
      ctx.translate(-this.camX + sx, sy);
      this.drawWorld(ctx, mapDef);
      ctx.restore();

      if (mapDef.id === 'dark-forest') {
        const pxScreen = this.player.x - this.camX + sx;
        const pyScreen = this.player.y - 34 + sy;
        const fogGrad = ctx.createRadialGradient(
          pxScreen,
          pyScreen,
          175,
          pxScreen,
          pyScreen,
          395
        );
        fogGrad.addColorStop(0, 'rgba(3, 10, 6, 0)');
        fogGrad.addColorStop(0.55, 'rgba(3, 12, 7, 0.58)');
        fogGrad.addColorStop(1, 'rgba(2, 8, 5, 0.93)');
        ctx.save();
        ctx.fillStyle = fogGrad;
        ctx.fillRect(-140, -140, LOGICAL_W + 280, LOGICAL_H + 280);
        ctx.restore();
      }

      for (const q of this.fx) {
        if (q.kind === 'ult') {
          const alpha = Math.max(0, q.lifeMs / q.maxLifeMs);
          ctx.save();
          ctx.globalAlpha = alpha * 0.65;
          ctx.fillStyle = this.hero.color;
          ctx.fillRect(-100, -100, LOGICAL_W + 200, LOGICAL_H + 200);
          ctx.globalAlpha = alpha * 0.45;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-100, -100, LOGICAL_W + 200, LOGICAL_H + 200);
          ctx.restore();
        }
      }

      if (this.victoryFlashAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.victoryFlashAlpha * 0.88);
        ctx.fillStyle = '#fff3cf';
        ctx.fillRect(-120, -120, LOGICAL_W + 240, LOGICAL_H + 240);
        ctx.globalAlpha = Math.min(1, this.victoryFlashAlpha * 0.55);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-120, -120, LOGICAL_W + 240, LOGICAL_H + 240);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.translate(-this.camX, 0);
      this.drawBridgeArches(ctx, mapDef);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawSkyBackdrop(ctx: CanvasRenderingContext2D, mapDef: BattleMapDef) {
    const sky = ctx.createLinearGradient(0, -120, 0, GROUND_Y);
    sky.addColorStop(0, mapDef.skyTop);
    sky.addColorStop(1, mapDef.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-200, -140, LOGICAL_W + 400, GROUND_Y + 140);

    // Subtle parallax celestial orb
    const moonX = 740 - this.camX * 0.04;
    const moonY = 110;
    ctx.fillStyle = mapDef.moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mapDef.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 40, 0, Math.PI * 2);
    ctx.fill();
    if (mapDef.id === 'dragon-castle') {
      ctx.fillStyle = mapDef.skyTop;
      ctx.beginPath();
      ctx.arc(moonX - 9, moonY - 4, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax Layers: Far (0.14x), Mid (0.30x), Near (0.50x)
    const layers = [
      { speed: 0.14, segW: 240, color: mapDef.farColor, scale: 1.0 },
      { speed: 0.3, segW: 180, color: mapDef.midColor, scale: 0.8 },
      { speed: 0.5, segW: 150, color: mapDef.nearColor, scale: 0.62 },
    ];

    for (let lIdx = 0; lIdx < layers.length; lIdx++) {
      const layer = layers[lIdx];
      const off = this.camX * layer.speed;
      const i0 = Math.floor(off / layer.segW);
      ctx.fillStyle = layer.color;

      for (let i = i0 - 2; i <= i0 + LOGICAL_W / layer.segW + 3; i++) {
        const bx = i * layer.segW - off;
        const seed = Math.abs((i * 53 + lIdx * 19) % 7);

        if (mapDef.id === 'lava-world') {
          const peakH = (115 + seed * 18) * layer.scale;
          const baseW = layer.segW * 0.95;
          ctx.beginPath();
          ctx.moveTo(bx - 12, GROUND_Y);
          ctx.lineTo(bx + baseW * 0.34, GROUND_Y - peakH);
          ctx.lineTo(bx + baseW * 0.56, GROUND_Y - peakH * 0.9);
          ctx.lineTo(bx + baseW + 12, GROUND_Y);
          ctx.closePath();
          ctx.fill();
          if (lIdx === 1 && seed % 2 === 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 95, 25, 0.38)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx + baseW * 0.45, GROUND_Y - peakH * 0.88);
            ctx.lineTo(bx + baseW * 0.48, GROUND_Y - 12);
            ctx.stroke();
            ctx.restore();
          }
        } else if (mapDef.id === 'ice-kingdom') {
          const spireH = (125 + seed * 20) * layer.scale;
          const ww = 42 * layer.scale + 16;
          ctx.beginPath();
          ctx.moveTo(bx, GROUND_Y);
          ctx.lineTo(bx + ww * 0.48, GROUND_Y - spireH);
          ctx.lineTo(bx + ww, GROUND_Y);
          ctx.closePath();
          ctx.fill();
          if (lIdx >= 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(180, 240, 255, 0.2)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        } else if (mapDef.id === 'dark-forest') {
          const trunkW = 14 * layer.scale + 5;
          const treeH = (135 + seed * 16) * layer.scale;
          ctx.fillRect(bx + 26, GROUND_Y - treeH, trunkW, treeH);
          ctx.beginPath();
          ctx.arc(bx + 26 + trunkW * 0.5, GROUND_Y - treeH, 38 * layer.scale + 10, 0, Math.PI * 2);
          ctx.arc(bx + 12, GROUND_Y - treeH * 0.82, 26 * layer.scale + 8, 0, Math.PI * 2);
          ctx.arc(bx + 42 + trunkW, GROUND_Y - treeH * 0.8, 28 * layer.scale + 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // dragon-castle
          const hh = (135 + seed * 16) * layer.scale;
          const ww = 46 * layer.scale + 22;
          ctx.fillRect(bx, GROUND_Y - hh, ww, hh);
          ctx.beginPath();
          ctx.moveTo(bx - 5, GROUND_Y - hh);
          ctx.lineTo(bx + ww * 0.5, GROUND_Y - hh - 46 * layer.scale);
          ctx.lineTo(bx + ww + 5, GROUND_Y - hh);
          ctx.closePath();
          ctx.fill();
          if (lIdx === 0) {
            ctx.fillRect(bx + ww, GROUND_Y - hh * 0.58, layer.segW - ww, hh * 0.58);
          } else if (lIdx === 1 && seed % 2 === 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 210, 77, 0.35)';
            ctx.fillRect(bx + ww * 0.42, GROUND_Y - hh * 0.72, 6, 14);
            ctx.restore();
          }
        }
      }
    }

    // Horizon mist band
    const fog = ctx.createLinearGradient(0, GROUND_Y - 95, 0, GROUND_Y);
    fog.addColorStop(0, 'rgba(255, 255, 255, 0)');
    fog.addColorStop(
      1,
      mapDef.id === 'lava-world'
        ? 'rgba(255, 85, 25, 0.22)'
        : mapDef.id === 'ice-kingdom'
        ? 'rgba(180, 235, 255, 0.25)'
        : mapDef.id === 'dark-forest'
        ? 'rgba(40, 140, 85, 0.24)'
        : 'rgba(170, 110, 230, 0.2)'
    );
    ctx.fillStyle = fog;
    ctx.fillRect(-200, GROUND_Y - 95, LOGICAL_W + 400, 95);

    // Map atmospheric particles
    const fr = this.ambientTimeSec * 60;
    if (mapDef.id === 'ice-kingdom') {
      ctx.save();
      ctx.fillStyle = 'rgba(230, 248, 255, 0.72)';
      for (let i = 0; i < 64; i++) {
        const sx = (((i * 79 - fr * 1.4 - this.camX * 0.25) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const sy = ((i * 47 + fr * (2.4 + (i % 3) * 0.6)) % LOGICAL_H);
        const r = 1.4 + (i % 3) * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (mapDef.id === 'lava-world') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 130, 40, 0.55)';
      for (let i = 0; i < 34; i++) {
        const ex = (((i * 97 + Math.sin(this.ambientTimeSec * 2 + i) * 18 - this.camX * 0.35) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const ey = LOGICAL_H - ((i * 43 + fr * 2.1) % LOGICAL_H);
        ctx.fillRect(ex, ey, 2.5, 2.5);
      }
      ctx.restore();
    } else if (mapDef.id === 'dark-forest') {
      ctx.save();
      ctx.fillStyle = 'rgba(110, 255, 170, 0.45)';
      for (let i = 0; i < 28; i++) {
        const fx = (((i * 89 + Math.sin(this.ambientTimeSec + i) * 24 - this.camX * 0.3) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const fy = 120 + ((i * 37 + Math.cos(this.ambientTimeSec * 1.3 + i) * 18) % (GROUND_Y - 130));
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 210, 77, 0.42)';
      for (let i = 0; i < 24; i++) {
        const gx = (((i * 103 + fr * 0.6 - this.camX * 0.25) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const gy = LOGICAL_H - ((i * 53 + fr * 1.4) % LOGICAL_H);
        ctx.fillRect(gx, gy, 2, 2);
      }
      ctx.restore();
    }
  }

  private drawBridgeArches(ctx: CanvasRenderingContext2D, mapDef: BattleMapDef) {
    ctx.fillStyle = mapDef.groundColor;
    ctx.fillRect(this.camX - 180, GROUND_Y, LOGICAL_W + 360, LOGICAL_H - GROUND_Y + 120);

    const startArch = Math.floor((this.camX - 160) / 180) * 180;
    const endArch = this.camX + LOGICAL_W + 240;
    for (let ax = startArch; ax < endArch; ax += 180) {
      ctx.strokeStyle = mapDef.archColor;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(ax + 90, LOGICAL_H + 10, 68, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = mapDef.pillarColor;
      ctx.fillRect(ax - 8, GROUND_Y + 32, 16, LOGICAL_H - GROUND_Y + 80);
    }

    if (mapDef.id === 'ice-kingdom') {
      ctx.save();
      ctx.fillStyle = 'rgba(140, 235, 255, 0.42)';
      ctx.fillRect(this.camX - 180, GROUND_Y, LOGICAL_W + 360, 4);
      ctx.restore();
    }

    if (mapDef.id === 'lava-world') {
      for (const cx of LAVA_PIT_CENTERS) {
        const left = cx - LAVA_PIT_HALF_W;
        const width = LAVA_PIT_HALF_W * 2;
        ctx.save();
        const glow = ctx.createLinearGradient(0, GROUND_Y - 24, 0, GROUND_Y + 16);
        glow.addColorStop(0, 'rgba(255, 85, 20, 0)');
        glow.addColorStop(1, 'rgba(255, 95, 20, 0.55)');
        ctx.fillStyle = glow;
        ctx.fillRect(left - 8, GROUND_Y - 24, width + 16, 26);

        ctx.fillStyle = '#ff4500';
        ctx.fillRect(left, GROUND_Y - 2, width, 16);
        ctx.fillStyle = '#ffae33';
        const wave = Math.sin(this.ambientTimeSec * 6 + cx) * 2;
        ctx.fillRect(left + 6, GROUND_Y + 1 + wave * 0.4, width - 12, 5);
        ctx.strokeStyle = '#ff7722';
        ctx.lineWidth = 2;
        ctx.strokeRect(left, GROUND_Y - 2, width, 16);
        ctx.restore();
      }
    }
  }

  private drawWorld(ctx: CanvasRenderingContext2D, mapDef: BattleMapDef) {
    this.drawBridgeArches(ctx, mapDef);

    if (mapDef.id === 'dragon-castle' && this.fallingRocks.length > 0) {
      for (const rock of this.fallingRocks) {
        if (rock.telegraphMs > 0) {
          const prog = 1 - rock.telegraphMs / rock.maxTelegraphMs;
          const r = rock.radius * (0.45 + prog * 0.75);
          ctx.save();
          ctx.fillStyle = `rgba(10, 4, 20, ${0.4 + prog * 0.45})`;
          ctx.beginPath();
          ctx.ellipse(rock.x, GROUND_Y + 2, r * 1.25, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 210, 77, ${0.45 + prog * 0.5})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.strokeStyle = `rgba(190, 90, 255, ${0.18 + prog * 0.35})`;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(rock.x, 0);
          ctx.lineTo(rock.x, GROUND_Y);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.fillStyle = '#090412';
          ctx.strokeStyle = '#ffd24d';
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(rock.x, rock.y - rock.radius);
          ctx.lineTo(rock.x + rock.radius * 0.9, rock.y - rock.radius * 0.2);
          ctx.lineTo(rock.x + rock.radius * 0.65, rock.y + rock.radius * 0.85);
          ctx.lineTo(rock.x - rock.radius * 0.75, rock.y + rock.radius * 0.8);
          ctx.lineTo(rock.x - rock.radius * 0.95, rock.y - rock.radius * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    for (const e of this.enemies) {
      this.drawEnemy(ctx, e);
    }

    const weaponGlowColor = getLegendaryWeapon(this.saveData.equippedWeapon)?.glowColor ?? null;
    const heroCustom = this.saveData.customizations[this.hero.id]?.equipped ?? null;

    const p = this.player;
    const isTransformed = p.ultTimerMs > 0;
    const heroScale = isTransformed ? 1.3 : 1;

    for (const tr of p.trail) {
      ctx.save();
      if (heroScale !== 1) {
        ctx.translate(tr.x, tr.y);
        ctx.scale(heroScale, heroScale);
        ctx.translate(-tr.x, -tr.y);
      }
      drawHeroSilhouette(
        ctx,
        tr.x,
        tr.y,
        tr.face,
        this.hero.color,
        (tr.lifeMs / tr.maxLifeMs) * 0.5,
        0,
        this.ambientTimeSec,
        0,
        false,
        this.hero.weapon,
        weaponGlowColor,
        heroCustom
      );
      ctx.restore();
    }

    if (isTransformed) {
      const pulse = 0.92 + Math.sin(this.ambientTimeSec * 16) * 0.08;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const auraGrad = ctx.createRadialGradient(
        p.x,
        p.y - 44,
        8,
        p.x,
        p.y - 44,
        78 * pulse
      );
      auraGrad.addColorStop(0, `${this.hero.color}aa`);
      auraGrad.addColorStop(0.55, `${this.hero.color}44`);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 44, 78 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rising fiery aura tongues around the hero
      for (let i = 0; i < 6; i++) {
        const phase = this.ambientTimeSec * 11 + i * 1.15;
        const ox = (i - 2.5) * 11 + Math.sin(phase) * 4;
        const h = 44 + ((Math.sin(phase * 1.4) + 1) * 0.5) * 34;
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = this.hero.color;
        ctx.beginPath();
        ctx.moveTo(p.x + ox - 11, p.y - 4);
        ctx.quadraticCurveTo(
          p.x + ox + Math.cos(phase) * 9,
          p.y - h * 0.65,
          p.x + ox + Math.sin(phase * 1.3) * 5,
          p.y - 26 - h
        );
        ctx.quadraticCurveTo(
          p.x + ox - Math.cos(phase) * 7,
          p.y - h * 0.55,
          p.x + ox + 11,
          p.y - 4
        );
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    const blinkAlpha =
      p.invulnMs > 0 &&
      p.dashTimerMs <= 0 &&
      p.guardMs <= 0 &&
      Math.floor(p.invulnMs / 55) % 2 === 1
        ? 0.45
        : 1;
    const atkProgress = p.atkTimerMs > 0 ? 1 - p.atkTimerMs / p.atkDurationMs : 0;

    ctx.save();
    if (heroScale !== 1) {
      ctx.translate(p.x, p.y);
      ctx.scale(heroScale, heroScale);
      ctx.translate(-p.x, -p.y);
    }
    drawHeroSilhouette(
      ctx,
      p.x,
      p.y,
      p.face,
      this.hero.color,
      blinkAlpha,
      p.walkPhase,
      this.ambientTimeSec,
      atkProgress,
      p.atkTimerMs > 0,
      this.hero.weapon,
      weaponGlowColor,
      heroCustom
    );

    if (p.guardMs > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(this.ambientTimeSec * 18);
      ctx.fillStyle = this.hero.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 28, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = this.hero.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    for (const q of this.fx) {
      if (q.kind === 'ult') continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (q.kind === 'beam') {
        const a = Math.min(1, q.lifeMs / 160);
        const hh = (q.thickness ?? 36) * Math.min(1, q.lifeMs / 120);
        const sx = q.face > 0 ? q.x + 12 : q.x - 450;
        ctx.globalAlpha = a * 0.8;
        ctx.fillStyle = q.color ?? this.hero.color;
        ctx.fillRect(sx, q.y - hh * 0.5, 440, hh);
        ctx.globalAlpha = a;
        ctx.fillStyle = q.secondaryColor ?? '#ffffff';
        ctx.fillRect(sx, q.y - hh / 6, 440, hh / 3);
      } else if (q.kind === 'ring') {
        const alpha = Math.max(0, q.lifeMs / q.maxLifeMs);
        const col = q.color ?? this.hero.color;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.25;
        ctx.fillStyle = col;
        ctx.fill();
      } else if (q.kind === 'ering') {
        const alpha = Math.max(0, q.lifeMs / q.maxLifeMs);
        const col = q.color ?? '#ff4400';
        ctx.globalAlpha = alpha * 0.25;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, q.radius * 1.1, q.radius * 0.17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, q.radius * 1.1, q.radius * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, q.radius * 1.02, q.radius * 0.13, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (q.kind === 'spike') {
        const h = 76 * Math.sin(Math.PI * (1 - q.lifeMs / q.maxLifeMs));
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = this.hero.color;
        ctx.beginPath();
        ctx.moveTo(q.x - 15, GROUND_Y);
        ctx.lineTo(q.x, GROUND_Y - h);
        ctx.lineTo(q.x + 15, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      } else if (q.kind === 'pull') {
        ctx.strokeStyle = this.hero.color;
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const frac = ((q.lifeMs + i * 280) % q.maxLifeMs) / q.maxLifeMs;
          const rr = 340 * frac;
          ctx.globalAlpha = 0.5 * frac;
          ctx.beginPath();
          ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (q.kind === 'orbs') {
        ctx.globalAlpha = Math.min(1, q.lifeMs / 450);
        const baseAngle = q.orbAngle ?? 0;
        for (let i = 0; i < 3; i++) {
          const ang = baseAngle + i * ((Math.PI * 2) / 3);
          const ox = p.x + Math.cos(ang) * 68;
          const oy = p.y - 30 + Math.sin(ang) * 36;
          ctx.fillStyle = this.hero.color;
          ctx.beginPath();
          ctx.arc(ox, oy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ox, oy, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (q.kind === 'inferno') {
        const pulse = 0.88 + Math.sin(this.ambientTimeSec * 16) * 0.12;
        const alpha = Math.min(1, q.lifeMs / 450);
        ctx.globalAlpha = alpha * 0.22;
        ctx.fillStyle = '#ff6a1a';
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = '#ff8c2a';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (q.kind === 'blizzard') {
        const alpha = Math.min(1, q.lifeMs / 450);
        ctx.globalAlpha = alpha * 0.18;
        ctx.fillStyle = '#66e0ff';
        ctx.fillRect(q.x - q.radius, GROUND_Y - 220, q.radius * 2, 220);
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = '#a8f0ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(q.x, GROUND_Y - 4, q.radius, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (q.kind === 'lightning') {
        const alpha = Math.max(0, q.lifeMs / q.maxLifeMs);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffd726';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(q.x - 10, 0);
        ctx.lineTo(q.x + 14, 130);
        ctx.lineTo(q.x - 12, 250);
        ctx.lineTo(q.x + 8, 340);
        ctx.lineTo(q.x, GROUND_Y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (q.kind === 'chain' && q.points && q.points.length >= 2) {
        const alpha = Math.max(0, q.lifeMs / q.maxLifeMs);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffd726';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(q.points[0].x, q.points[0].y);
        for (let i = 1; i < q.points.length; i++) {
          const prev = q.points[i - 1];
          const curr = q.points[i];
          const mx = (prev.x + curr.x) * 0.5;
          const my = (prev.y + curr.y) * 0.5 + (i % 2 === 0 ? -18 : 18);
          ctx.lineTo(mx, my);
          ctx.lineTo(curr.x, curr.y);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (q.kind === 'dragon') {
        const alpha = Math.min(1, q.lifeMs / 320);
        const bob = Math.sin(this.ambientTimeSec * 20) * 20;
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = q.color ?? '#72eb5b';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(q.x - q.face * 95, q.y - bob);
        ctx.quadraticCurveTo(q.x - q.face * 45, q.y + bob * 1.4, q.x, q.y + bob * 0.3);
        ctx.stroke();
        ctx.strokeStyle = q.secondaryColor ?? '#ffd24d';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = q.secondaryColor ?? '#ffd24d';
        ctx.beginPath();
        ctx.moveTo(q.x + q.face * 24, q.y + bob * 0.3);
        ctx.lineTo(q.x - q.face * 10, q.y + bob * 0.3 - 14);
        ctx.lineTo(q.x - q.face * 10, q.y + bob * 0.3 + 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (const proj of this.projectiles) {
      if (proj.delayMs && proj.delayMs > 0) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = proj.color;
      if (proj.wave) {
        const s = Math.sign(proj.vx) || 1;
        ctx.lineWidth = 10;
        ctx.beginPath();
        if (s > 0) {
          ctx.arc(proj.x - 22, proj.y, 40, -1, 1);
        } else {
          ctx.arc(proj.x + 22, proj.y, 40, Math.PI - 1, Math.PI + 1);
        }
        ctx.stroke();
      } else if (proj.meteor) {
        ctx.fillStyle = '#ff6a1a';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd24d';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (proj.shuriken) {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(this.ambientTimeSec * 22);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 9);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(proj.x, proj.y);
        ctx.lineTo(proj.x - proj.vx * 0.045, proj.y - proj.vy * 0.045);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Gold coins, green health orbs & glowing gear gems
    for (const coin of this.coins) {
      if (coin.kind === 'heal') {
        ctx.fillStyle = '#22ee66';
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(coin.x - 4, coin.y - 1.2, 8, 2.4);
        ctx.fillRect(coin.x - 1.2, coin.y - 4, 2.4, 8);
      } else if (coin.kind === 'item' && coin.item) {
        const col = RARITY_COLORS[coin.item.rarity];
        const bob = Math.sin(this.ambientTimeSec * 7 + coin.x) * 2.5;
        if (coin.item.rarity >= 2) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = col;
          ctx.fillRect(coin.x - 3, coin.y - 96, 6, 96);
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(coin.x, coin.y - 12 + bob);
        ctx.lineTo(coin.x + 9, coin.y + bob);
        ctx.lineTo(coin.x, coin.y + 12 + bob);
        ctx.lineTo(coin.x - 9, coin.y + bob);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(SLOT_ICONS[coin.item.slot], coin.x, coin.y + 3.5 + bob);
      } else {
        ctx.fillStyle = '#ffcc33';
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, coin.value > 1 ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffee99';
        ctx.beginPath();
        ctx.arc(coin.x - 1.5, coin.y - 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const pt of this.particles) {
      if (!pt.active) continue;
      ctx.globalAlpha = Math.max(0, pt.lifeMs / pt.maxLifeMs);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.textAlign = 'center';
    for (const d of this.damageNumbers) {
      ctx.font = d.big
        ? '800 20px "JetBrains Mono", monospace'
        : '700 14px "JetBrains Mono", monospace';
      ctx.globalAlpha = Math.min(1, d.lifeMs / 240);
      ctx.fillStyle = '#050508';
      ctx.fillText(d.text, d.x + 1, d.y + 1);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, d.x, d.y);
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    const face = e.x < this.player.x ? 1 : -1;
    const fr = this.ambientTimeSec * 60;
    const isHit = e.hitFlashMs > 0;

    ctx.save();
    ctx.fillStyle = isHit ? '#5a1616' : '#04040a';
    ctx.strokeStyle = isHit ? '#fca5a5' : '#04040a';

    if (e.kind === 'bat') {
      const wing = Math.sin(fr / 3) * 14;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - 26, e.y - 12 + wing);
      ctx.lineTo(e.x - 12, e.y + 4);
      ctx.lineTo(e.x - 4, e.y + 10);
      ctx.lineTo(e.x + 4, e.y + 10);
      ctx.lineTo(e.x + 12, e.y + 4);
      ctx.lineTo(e.x + 26, e.y - 12 + wing);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.x, e.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff3333';
      ctx.fillRect(e.x + face * 2 - 4, e.y - 3, 3, 3);
      ctx.fillRect(e.x + face * 2 + 2, e.y - 3, 3, 3);
    } else if (e.kind === 'archer') {
      ctx.translate(e.x, GROUND_Y);
      ctx.scale(face, 1);
      ctx.fillRect(-9, -44, 18, 32);
      ctx.beginPath();
      ctx.arc(2, -50, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.lineTo(-3, 0);
      ctx.moveTo(5, -12);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(14, -34, 16, -1.2, 1.2);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14 + 16 * Math.cos(-1.2), -34 + 16 * Math.sin(-1.2));
      ctx.lineTo(14 + 16 * Math.cos(1.2), -34 + 16 * Math.sin(1.2));
      ctx.stroke();
      ctx.fillStyle = '#fa2';
      ctx.fillRect(4, -52, 4, 3);
    } else if (e.kind === 'hound') {
      const s = Math.sin(fr / 2 + e.x) * 5;
      ctx.translate(e.x, GROUND_Y);
      ctx.scale(face, 1);
      ctx.fillRect(-20, -26, 34, 16);
      ctx.beginPath();
      ctx.moveTo(12, -28);
      ctx.lineTo(28, -20);
      ctx.lineTo(12, -12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -28);
      ctx.lineTo(18, -38);
      ctx.lineTo(20, -27);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-14 + s, 0);
      ctx.moveTo(8, -12);
      ctx.lineTo(8 - s, 0);
      ctx.moveTo(-20, -24);
      ctx.lineTo(-34, -34);
      ctx.stroke();
      ctx.fillStyle = '#ff3333';
      ctx.fillRect(18, -24, 4, 3);
    } else if (e.kind === 'boss') {
      const enraged = e.hp <= e.maxHp * 0.5;
      const bossScale = e.h / 145;
      const bc = enraged ? '#ff2222' : this.getBossColor(this.stage);
      if (e.teleportMs > 0) {
        ctx.globalAlpha = 0.3;
      }
      ctx.translate(e.x, GROUND_Y);
      if (e.dashActiveMs > 0) {
        ctx.transform(1, 0, e.dashDir * -0.18, 1, 0, 0);
      }
      ctx.scale(face * bossScale, bossScale);

      if (enraged) {
        const pulse = 24 + Math.sin(this.ambientTimeSec * 14) * 8;
        ctx.shadowColor = '#ff1a1a';
        ctx.shadowBlur = pulse;
        ctx.strokeStyle = 'rgba(255, 40, 40, 0.85)';
        ctx.lineWidth = 4;
      }

      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-50, -80);
      ctx.lineTo(-26, -128);
      ctx.lineTo(26, -128);
      ctx.lineTo(50, -80);
      ctx.lineTo(42, 0);
      ctx.closePath();
      ctx.fill();
      if (enraged) ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-22, -124);
      ctx.lineTo(-44, -160);
      ctx.lineTo(-10, -128);
      ctx.fill();
      if (enraged) ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(22, -124);
      ctx.lineTo(44, -160);
      ctx.lineTo(10, -128);
      ctx.fill();
      if (enraged) ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-50, -90);
      ctx.lineTo(-72, -122);
      ctx.lineTo(-38, -100);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(50, -90);
      ctx.lineTo(72, -122);
      ctx.lineTo(38, -100);
      ctx.fill();
      ctx.fillRect(46, -100, 16, 70);
      ctx.fillRect(-62, -100, 16, 70);

      ctx.strokeStyle = bc;
      ctx.lineWidth = 3;
      ctx.shadowColor = bc;
      ctx.shadowBlur = enraged ? 28 : 12;
      ctx.beginPath();
      ctx.moveTo(-10, -100);
      ctx.lineTo(0, -70);
      ctx.lineTo(-12, -40);
      ctx.moveTo(14, -90);
      ctx.lineTo(8, -60);
      ctx.stroke();
      ctx.fillStyle = bc;
      ctx.fillRect(4, -112, 10, 5);
      ctx.fillRect(-14, -112, 10, 5);
    } else {
      const s = Math.sin(fr / 6 + e.x) * 4;
      ctx.translate(e.x, GROUND_Y);
      ctx.scale(face, 1);
      ctx.fillRect(-12, -40, 24, 30);
      ctx.beginPath();
      ctx.arc(6, -46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.lineTo(-2, -64);
      ctx.lineTo(6, -54);
      ctx.moveTo(10, -52);
      ctx.lineTo(14, -62);
      ctx.lineTo(14, -50);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-5, -12);
      ctx.lineTo(-5 + s, 0);
      ctx.moveTo(6, -12);
      ctx.lineTo(6 - s, 0);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(8, -34);
      ctx.lineTo(26, -26 + s);
      ctx.lineTo(32, -20 + s);
      ctx.stroke();
      ctx.fillStyle = '#ff3333';
      ctx.fillRect(8, -48, 4, 3);
      ctx.fillRect(13, -48, 3, 3);
    }
    ctx.restore();

    if (e.freezeMs > 0) {
      ctx.fillStyle = 'rgba(120, 220, 255, 0.42)';
      if (e.kind === 'bat') {
        ctx.fillRect(e.x - e.w * 0.5 - 3, e.y - 14, e.w + 6, 28);
      } else {
        ctx.fillRect(e.x - e.w * 0.5 - 3, GROUND_Y - e.h - 3, e.w + 6, e.h + 3);
      }
    }

    if (e.kind !== 'boss') {
      const by = e.kind === 'bat' ? e.y - 24 : GROUND_Y - e.h - 12;
      ctx.fillStyle = '#500';
      ctx.fillRect(e.x - 16, by, 32, 3.5);
      ctx.fillStyle = '#f33';
      ctx.fillRect(e.x - 16, by, 32 * Math.max(0, e.hp) / e.maxHp, 3.5);
    }

    if (e.dashTelegraphMs > 0) {
      const isBig = this.stage % 5 === 0;
      const dashLen = isBig ? 540 : 430;
      const progress = 1 - e.dashTelegraphMs / e.dashMaxTelegraphMs;
      const lineY = GROUND_Y - e.h * 0.4;
      const startX = e.x;
      const endX = Math.max(40, Math.min(WORLD_W - 40, e.x + e.dashDir * dashLen));
      ctx.save();
      ctx.fillStyle = `rgba(255, 30, 30, ${0.1 + progress * 0.16})`;
      const laneLeft = Math.min(startX, endX);
      const laneW = Math.abs(endX - startX);
      ctx.fillRect(laneLeft, GROUND_Y - e.h * 0.72, laneW, e.h * 0.72);
      ctx.strokeStyle = '#ff2222';
      ctx.shadowColor = '#ff2222';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3 + progress * 4;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(startX, lineY);
      ctx.lineTo(endX, lineY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(startX, GROUND_Y - 3);
      ctx.lineTo(endX, GROUND_Y - 3);
      ctx.stroke();
      // Warning chevron tips
      ctx.fillStyle = '#ff4444';
      const step = 95;
      const steps = Math.max(1, Math.floor(laneW / step));
      for (let i = 1; i <= steps; i++) {
        const cx = startX + e.dashDir * (i * step - (progress * 30) % step);
        if ((e.dashDir > 0 && cx < endX - 12) || (e.dashDir < 0 && cx > endX + 12)) {
          ctx.beginPath();
          ctx.moveTo(cx + e.dashDir * 12, lineY);
          ctx.lineTo(cx - e.dashDir * 6, lineY - 9);
          ctx.lineTo(cx - e.dashDir * 6, lineY + 9);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (e.slamTelegraphMs > 0) {
      const isBig = this.stage % 5 === 0;
      const slamR = isBig ? 280 : 215;
      const progress = 1 - e.slamTelegraphMs / e.slamMaxTelegraphMs;
      ctx.save();
      ctx.strokeStyle = '#ff3333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, GROUND_Y + 2, slamR, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 40, 40, 0.28)';
      ctx.beginPath();
      ctx.ellipse(e.x, GROUND_Y + 2, slamR * progress, 13 * progress, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
