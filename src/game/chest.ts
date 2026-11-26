import {
  CUSTOM_OPTIONS,
  CustomOptionId,
  getEmptyHeroCustomState,
} from './customization';
import {
  GearItem,
  GearRarity,
  RARITY_COLORS,
  RARITY_NAMES,
  formatGearStat,
  makeGearItem,
} from './gear';
import { HEROES } from './heroes';
import { SaveData } from './types';
import { LEGENDARY_WEAPONS, LegendaryWeaponId } from './weapons';

export type ChestRarity = 'common' | 'rare' | 'legendary';

export interface ChestRarityStyle {
  label: string;
  tierText: string;
  color: string;
  trimColor: string;
  glowColor: string;
  particleColors: string[];
}

export const CHEST_RARITY_STYLES: Record<ChestRarity, ChestRarityStyle> = {
  common: {
    label: 'Common Chest',
    tierText: 'COMMON',
    color: '#9ca3af',
    trimColor: '#d1d5db',
    glowColor: 'rgba(156, 163, 175, 0.5)',
    particleColors: ['#e5e7eb', '#9ca3af', '#ffffff'],
  },
  rare: {
    label: 'Rare Chest',
    tierText: 'RARE',
    color: '#38bdf8',
    trimColor: '#7dd3fc',
    glowColor: 'rgba(56, 189, 248, 0.65)',
    particleColors: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff'],
  },
  legendary: {
    label: 'Legendary Chest',
    tierText: 'LEGENDARY',
    color: '#fbbf24',
    trimColor: '#fde68a',
    glowColor: 'rgba(251, 191, 36, 0.8)',
    particleColors: ['#fbbf24', '#fde047', '#ff8c24', '#ffffff'],
  },
};

export type ChestRewardCard =
  | {
      id: string;
      kind: 'gold';
      title: string;
      subtitle: string;
      amount: number;
      accentColor: string;
    }
  | {
      id: string;
      kind: 'gems';
      title: string;
      subtitle: string;
      amount: number;
      accentColor: string;
    }
  | {
      id: string;
      kind: 'item';
      itemKind: 'skin' | 'aura' | 'legendary-weapon' | 'gear-weapon';
      title: string;
      subtitle: string;
      accentColor: string;
      customId?: CustomOptionId;
      heroId?: string;
      legendaryWeaponId?: LegendaryWeaponId;
      gearItem?: GearItem;
    };

export interface ChestRewardRoll {
  rarity: ChestRarity;
  stage: number;
  isFinalStage: boolean;
  cards: ChestRewardCard[];
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function rollChestRarity(roll = Math.random()): ChestRarity {
  if (roll < 0.7) return 'common';
  if (roll < 0.95) return 'rare';
  return 'legendary';
}

function pickCustomUnlock(
  category: 'skin' | 'aura',
  activeHeroId: string,
  saveData: SaveData
): { heroId: string; heroName: string; optionId: CustomOptionId; name: string; color: string } | null {
  const pool = CUSTOM_OPTIONS.filter((opt) => opt.category === category);
  const candidateHeroes = [
    activeHeroId,
    ...saveData.unlockedIds.filter((id) => id !== activeHeroId),
  ];

  for (const hId of candidateHeroes) {
    const heroDef = HEROES.find((h) => h.id === hId);
    if (!heroDef) continue;
    const customState = saveData.customizations[hId] ?? getEmptyHeroCustomState();
    const lockedOpts = pool.filter((opt) => !customState.unlocked.includes(opt.id));
    if (lockedOpts.length > 0) {
      const picked = lockedOpts[Math.floor(Math.random() * lockedOpts.length)];
      return {
        heroId: hId,
        heroName: heroDef.name,
        optionId: picked.id,
        name: picked.name,
        color: picked.swatchColor,
      };
    }
  }

  return null;
}

function pickChestItemReward(
  rarity: ChestRarity,
  activeHeroId: string,
  saveData: SaveData
): ChestRewardCard {
  const roll = Math.random();
  const preferredOrder: Array<'skin' | 'aura' | 'weapon'> =
    roll < 0.34
      ? ['skin', 'aura', 'weapon']
      : roll < 0.68
      ? ['aura', 'skin', 'weapon']
      : ['weapon', 'skin', 'aura'];

  for (const branch of preferredOrder) {
    if (branch === 'skin' || branch === 'aura') {
      const found = pickCustomUnlock(branch, activeHeroId, saveData);
      if (found) {
        return {
          id: `item-${branch}-${found.optionId}`,
          kind: 'item',
          itemKind: branch,
          title: found.name,
          subtitle: `${found.heroName} ${branch === 'skin' ? 'Skin' : 'Aura'} Unlocked`,
          accentColor: found.color,
          customId: found.optionId,
          heroId: found.heroId,
        };
      }
    } else {
      const unownedLegendary = LEGENDARY_WEAPONS.filter(
        (w) => !saveData.ownedWeapons.includes(w.id)
      );
      const tryLegendaryChance =
        rarity === 'legendary' ? 0.85 : rarity === 'rare' ? 0.45 : 0.15;
      if (unownedLegendary.length > 0 && Math.random() < tryLegendaryChance) {
        const picked =
          unownedLegendary[Math.floor(Math.random() * unownedLegendary.length)];
        return {
          id: `item-lweapon-${picked.id}`,
          kind: 'item',
          itemKind: 'legendary-weapon',
          title: picked.name,
          subtitle: `Legendary Weapon · ${picked.effectLabel}`,
          accentColor: picked.glowColor,
          legendaryWeaponId: picked.id,
        };
      }

      const gearRarity: GearRarity =
        rarity === 'legendary'
          ? Math.random() < 0.65
            ? 3
            : 2
          : rarity === 'rare'
          ? Math.random() < 0.45
            ? 2
            : 1
          : Math.random() < 0.25
          ? 1
          : 0;
      const gearItem = makeGearItem(gearRarity, 'w');
      return {
        id: `item-gweapon-${gearItem.id}`,
        kind: 'item',
        itemKind: 'gear-weapon',
        title: gearItem.name,
        subtitle: `${RARITY_NAMES[gearItem.rarity]} Weapon · ${formatGearStat(gearItem)}`,
        accentColor: RARITY_COLORS[gearItem.rarity],
        gearItem,
      };
    }
  }

  // Fallback weapon piece if everything custom is already unlocked
  const fallbackRarity: GearRarity =
    rarity === 'legendary' ? 3 : rarity === 'rare' ? 2 : 1;
  const fallbackWeapon = makeGearItem(fallbackRarity, 'w');
  return {
    id: `item-gweapon-${fallbackWeapon.id}`,
    kind: 'item',
    itemKind: 'gear-weapon',
    title: fallbackWeapon.name,
    subtitle: `${RARITY_NAMES[fallbackWeapon.rarity]} Weapon · ${formatGearStat(fallbackWeapon)}`,
    accentColor: RARITY_COLORS[fallbackWeapon.rarity],
    gearItem: fallbackWeapon,
  };
}

export function rollChestRewards(
  stage: number,
  isFinalStage: boolean,
  activeHeroId: string,
  saveData: SaveData
): ChestRewardRoll {
  const rarity = rollChestRarity();

  let goldAmount = 0;
  let gemsAmount = 0;
  let itemChance = 0;

  if (rarity === 'common') {
    goldAmount = randInt(40, 65) + stage * 5;
    gemsAmount = randInt(2, 5);
    itemChance = 0.25;
  } else if (rarity === 'rare') {
    goldAmount = randInt(95, 150) + stage * 10;
    gemsAmount = randInt(8, 15);
    itemChance = 0.6;
  } else {
    goldAmount = randInt(220, 340) + stage * 20;
    gemsAmount = randInt(25, 42);
    itemChance = 1.0;
  }

  const cards: ChestRewardCard[] = [
    {
      id: 'reward-gold',
      kind: 'gold',
      title: `+${goldAmount} Gold`,
      subtitle: 'Added to Bank & Run Gold',
      amount: goldAmount,
      accentColor: '#fbbf24',
    },
    {
      id: 'reward-gems',
      kind: 'gems',
      title: `+${gemsAmount} Gems`,
      subtitle: 'Saved to Treasury',
      amount: gemsAmount,
      accentColor: '#22d3ee',
    },
  ];

  if (Math.random() < itemChance) {
    cards.push(pickChestItemReward(rarity, activeHeroId, saveData));
  }

  return {
    rarity,
    stage,
    isFinalStage,
    cards,
  };
}
