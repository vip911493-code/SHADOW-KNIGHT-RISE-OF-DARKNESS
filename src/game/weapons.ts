export type LegendaryWeaponId = 'sword' | 'katana' | 'fire-blade' | 'thunder-blade';

export interface LegendaryWeaponDef {
  id: LegendaryWeaponId;
  name: string;
  cost: number;
  effectLabel: string;
  description: string;
  glowColor: string;
  icon: string;
}

export const LEGENDARY_WEAPONS: readonly LegendaryWeaponDef[] = [
  {
    id: 'sword',
    name: 'Sword',
    cost: 300,
    effectLabel: '+15% Attack',
    description: 'Boosts all primary, skill, and ultimate damage by +15%.',
    glowColor: '#e2e8f0',
    icon: '⚔',
  },
  {
    id: 'katana',
    name: 'Katana',
    cost: 450,
    effectLabel: '+20% Attack Speed',
    description: 'Increases primary attack speed by +20% on every hero.',
    glowColor: '#38bdf8',
    icon: '🗡',
  },
  {
    id: 'fire-blade',
    name: 'Fire Blade',
    cost: 650,
    effectLabel: 'Burn Enemies',
    description: 'Attacks ignite foes, dealing fire damage over time.',
    glowColor: '#ff551a',
    icon: '🔥',
  },
  {
    id: 'thunder-blade',
    name: 'Thunder Blade',
    cost: 850,
    effectLabel: '10% Chain Lightning',
    description: '10% chance on hit to arc lightning to nearby enemies.',
    glowColor: '#ffe033',
    icon: '⚡',
  },
];

export function isLegendaryWeaponId(val: unknown): val is LegendaryWeaponId {
  return (
    val === 'sword' ||
    val === 'katana' ||
    val === 'fire-blade' ||
    val === 'thunder-blade'
  );
}

export function getLegendaryWeapon(
  id: LegendaryWeaponId | null | undefined
): LegendaryWeaponDef | null {
  if (!id) return null;
  return LEGENDARY_WEAPONS.find((w) => w.id === id) ?? null;
}
