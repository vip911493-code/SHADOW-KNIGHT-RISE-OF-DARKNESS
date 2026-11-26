export type BattleMapId =
  | 'dark-forest'
  | 'ice-kingdom'
  | 'lava-world'
  | 'dragon-castle';

export interface BattleMapDef {
  id: BattleMapId;
  name: string;
  hazardLabel: string;
  skyTop: string;
  skyBottom: string;
  accent: string;
  moonColor: string;
  moonGlow: string;
  farColor: string;
  midColor: string;
  nearColor: string;
  groundColor: string;
  archColor: string;
  pillarColor: string;
}

export const BATTLE_MAPS: BattleMapDef[] = [
  {
    id: 'lava-world',
    name: 'Lava World',
    hazardLabel: 'Molten Lava Pits',
    skyTop: '#240705',
    skyBottom: '#78220c',
    accent: '#ff551a',
    moonColor: 'rgba(255, 130, 50, 0.5)',
    moonGlow: 'rgba(255, 70, 20, 0.22)',
    farColor: 'rgba(26, 6, 5, 0.45)',
    midColor: 'rgba(18, 4, 4, 0.68)',
    nearColor: 'rgba(10, 2, 2, 0.86)',
    groundColor: '#050203',
    archColor: '#4a231c',
    pillarColor: '#361914',
  },
  {
    id: 'ice-kingdom',
    name: 'Ice Kingdom',
    hazardLabel: 'Slippery Ice & Snow',
    skyTop: '#0b1d36',
    skyBottom: '#3b73a3',
    accent: '#7ee8ff',
    moonColor: 'rgba(225, 246, 255, 0.52)',
    moonGlow: 'rgba(126, 232, 255, 0.2)',
    farColor: 'rgba(12, 26, 48, 0.42)',
    midColor: 'rgba(9, 19, 36, 0.65)',
    nearColor: 'rgba(6, 12, 24, 0.84)',
    groundColor: '#040812',
    archColor: '#3d5875',
    pillarColor: '#2c4159',
  },
  {
    id: 'dark-forest',
    name: 'Dark Forest',
    hazardLabel: 'Dense Vision Fog',
    skyTop: '#05140c',
    skyBottom: '#163d28',
    accent: '#38e882',
    moonColor: 'rgba(185, 255, 210, 0.36)',
    moonGlow: 'rgba(56, 232, 130, 0.16)',
    farColor: 'rgba(5, 16, 10, 0.48)',
    midColor: 'rgba(4, 12, 8, 0.72)',
    nearColor: 'rgba(3, 8, 5, 0.88)',
    groundColor: '#020604',
    archColor: '#233b2d',
    pillarColor: '#192b21',
  },
  {
    id: 'dragon-castle',
    name: 'Dragon Castle',
    hazardLabel: 'Falling Boulders',
    skyTop: '#190a2e',
    skyBottom: '#4e2766',
    accent: '#ffd24d',
    moonColor: 'rgba(255, 214, 92, 0.45)',
    moonGlow: 'rgba(190, 90, 255, 0.2)',
    farColor: 'rgba(22, 9, 36, 0.46)',
    midColor: 'rgba(15, 6, 26, 0.7)',
    nearColor: 'rgba(9, 4, 16, 0.88)',
    groundColor: '#050208',
    archColor: '#48305c',
    pillarColor: '#332145',
  },
];

export const LAVA_PIT_CENTERS = [580, 1020, 1460, 1900];
export const LAVA_PIT_HALF_W = 54;

export function isBattleMapId(value: unknown): value is BattleMapId {
  return (
    value === 'lava-world' ||
    value === 'ice-kingdom' ||
    value === 'dark-forest' ||
    value === 'dragon-castle'
  );
}

export function getBattleMapDef(id: BattleMapId): BattleMapDef {
  return BATTLE_MAPS.find((m) => m.id === id) ?? BATTLE_MAPS[0];
}

export function getStoryMapForStage(stage: number): BattleMapId {
  if (stage <= 1) return 'dark-forest';
  if (stage === 2) return 'ice-kingdom';
  if (stage === 3) return 'lava-world';
  return 'dragon-castle';
}
