export type GearSlot = 'w' | 'a' | 'r';
export type GearRarity = 0 | 1 | 2 | 3;

export interface GearItem {
  id: string;
  slot: GearSlot;
  rarity: GearRarity;
  value: number;
  name: string;
}

export interface EquippedGear {
  w: GearItem | null;
  a: GearItem | null;
  r: GearItem | null;
}

export interface GearBonus {
  atkPct: number;
  hpPct: number;
  critPct: number;
}

export const BAG_CAPACITY = 12;

export const RARITY_COLORS: readonly string[] = [
  '#aaaaaa',
  '#44aaff',
  '#bb55ff',
  '#ffbb22',
];

export const RARITY_NAMES: readonly string[] = [
  'Common',
  'Rare',
  'Epic',
  'Legend',
];

export const SLOT_ICONS: Record<GearSlot, string> = {
  w: '⚔',
  a: '◆',
  r: '◉',
};

export const SLOT_LABELS: Record<GearSlot, string> = {
  w: 'WEAPON',
  a: 'ARMOR',
  r: 'RING',
};

export const GEAR_SELL_PRICES: readonly number[] = [10, 30, 80, 200];

const SLOT_NAMES: Record<GearSlot, readonly string[]> = {
  w: ['Rusty Blade', 'Steel Blade', 'Shadow Blade', 'Dragon Fang'],
  a: ['Cloth Cloak', 'Iron Plate', 'Void Armor', 'Titan Aegis'],
  r: ['Bronze Ring', 'Silver Ring', 'Soul Ring', 'Eclipse Ring'],
};

const SLOT_BASES: Record<GearSlot, readonly number[]> = {
  w: [8, 15, 25, 40],
  a: [10, 20, 35, 55],
  r: [5, 9, 14, 20],
};

let nextGearUid = 1;

function createUid(): string {
  nextGearUid += 1;
  return `g_${Date.now().toString(36)}_${nextGearUid}`;
}

export function makeGearItem(rarity: GearRarity, forcedSlot?: GearSlot): GearItem {
  const slots: GearSlot[] = ['w', 'a', 'r'];
  const slot = forcedSlot ?? slots[Math.floor(Math.random() * slots.length)];
  return {
    id: createUid(),
    slot,
    rarity,
    value: SLOT_BASES[slot][rarity] + Math.floor(Math.random() * 4),
    name: SLOT_NAMES[slot][rarity],
  };
}

export function rollGearItem(stage: number, isBoss: boolean): GearItem {
  const q = Math.random() * 0.9 + (isBoss ? 0.4 + stage * 0.05 : stage * 0.02);
  const rarity: GearRarity = q > 1.4 ? 3 : q > 1.1 ? 2 : q > 0.8 ? 1 : 0;
  return makeGearItem(rarity);
}

export function formatGearStat(item: GearItem): string {
  if (item.slot === 'w') return `ATK +${item.value}%`;
  if (item.slot === 'a') return `HP +${item.value}%`;
  return `CRIT ${item.value}%`;
}

export function getGearBonus(eq: EquippedGear): GearBonus {
  return {
    atkPct: eq.w ? eq.w.value : 0,
    hpPct: eq.a ? eq.a.value : 0,
    critPct: eq.r ? eq.r.value : 0,
  };
}

export function sanitizeGearItem(raw: unknown): GearItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const slot = obj.slot;
  const rarity = obj.rarity;
  const value = obj.value;
  const name = obj.name;
  if (slot !== 'w' && slot !== 'a' && slot !== 'r') return null;
  if (rarity !== 0 && rarity !== 1 && rarity !== 2 && rarity !== 3) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  if (typeof name !== 'string' || !name) return null;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : createUid(),
    slot,
    rarity,
    value: Math.round(value),
    name,
  };
}
