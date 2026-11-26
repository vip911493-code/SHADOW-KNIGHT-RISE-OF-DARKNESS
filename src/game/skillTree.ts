export type SkillBranchId = 'offense' | 'defense' | 'utility';

export type SkillNodeId =
  | 'offense-1'
  | 'offense-2'
  | 'offense-3'
  | 'offense-4'
  | 'defense-1'
  | 'defense-2'
  | 'defense-3'
  | 'defense-4'
  | 'utility-1'
  | 'utility-2'
  | 'utility-3'
  | 'utility-4';

export interface SkillNodeDef {
  id: SkillNodeId;
  branch: SkillBranchId;
  tier: 0 | 1 | 2 | 3;
  name: string;
  effectLabel: string;
  description: string;
  icon: string;
}

export interface SkillBranchDef {
  id: SkillBranchId;
  label: string;
  icon: string;
  nodes: [SkillNodeDef, SkillNodeDef, SkillNodeDef, SkillNodeDef];
}

export interface HeroSkillTreeState {
  points: number;
  unlocked: SkillNodeId[];
}

export interface SkillTreeBonus {
  dmgPct: number;
  critChancePct: number;
  critDmgPct: number;
  skillDmgPct: number;
  maxHpPct: number;
  dmgReductionPct: number;
  lifestealPct: number;
  reviveOnce: boolean;
  cooldownPct: number;
  moveSpeedPct: number;
  goldGainPct: number;
  rageGainPct: number;
}

export const SKILL_RESET_COST = 200;

export const SKILL_BRANCHES: [SkillBranchDef, SkillBranchDef, SkillBranchDef] = [
  {
    id: 'offense',
    label: 'Offense',
    icon: '⚔',
    nodes: [
      {
        id: 'offense-1',
        branch: 'offense',
        tier: 0,
        name: 'Battle Might',
        effectLabel: '+15% Damage',
        description: 'Increases all attack and skill damage by 15%.',
        icon: '⚔',
      },
      {
        id: 'offense-2',
        branch: 'offense',
        tier: 1,
        name: 'Keen Eye',
        effectLabel: '+12% Crit Chance',
        description: 'Adds 12% critical strike chance to all hits.',
        icon: '✦',
      },
      {
        id: 'offense-3',
        branch: 'offense',
        tier: 2,
        name: 'Lethal Edge',
        effectLabel: '+50% Crit Damage',
        description: 'Critical hits deal 250% damage instead of 200%.',
        icon: '✸',
      },
      {
        id: 'offense-4',
        branch: 'offense',
        tier: 3,
        name: 'Arcane Mastery',
        effectLabel: '+30% Skill Damage',
        description: 'Boosts all active skills and Ultimate damage by 30%.',
        icon: '✹',
      },
    ],
  },
  {
    id: 'defense',
    label: 'Defense',
    icon: '🛡',
    nodes: [
      {
        id: 'defense-1',
        branch: 'defense',
        tier: 0,
        name: 'Iron Vitality',
        effectLabel: '+20% Max HP',
        description: 'Increases maximum health by 20% at the start of each run.',
        icon: '♥',
      },
      {
        id: 'defense-2',
        branch: 'defense',
        tier: 1,
        name: 'Shadow Armor',
        effectLabel: '15% Dmg Reduction',
        description: 'Reduces all incoming enemy damage by 15%.',
        icon: '◈',
      },
      {
        id: 'defense-3',
        branch: 'defense',
        tier: 2,
        name: 'Blood Siphon',
        effectLabel: '4% Lifesteal',
        description: 'Restores HP equal to 4% of damage dealt on hits.',
        icon: '✚',
      },
      {
        id: 'defense-4',
        branch: 'defense',
        tier: 3,
        name: 'Undying Will',
        effectLabel: 'Revive Once',
        description: 'Once per run, survive fatal damage and revive with 50% HP.',
        icon: '❖',
      },
    ],
  },
  {
    id: 'utility',
    label: 'Utility',
    icon: '⚡',
    nodes: [
      {
        id: 'utility-1',
        branch: 'utility',
        tier: 0,
        name: 'Quick Flow',
        effectLabel: '-15% Cooldown',
        description: 'Reduces dash and skill cooldowns by 15%.',
        icon: '⧗',
      },
      {
        id: 'utility-2',
        branch: 'utility',
        tier: 1,
        name: 'Wind Stride',
        effectLabel: '+15% Move Speed',
        description: 'Increases movement speed by 15% in battle.',
        icon: '»',
      },
      {
        id: 'utility-3',
        branch: 'utility',
        tier: 2,
        name: 'Fortune Seeker',
        effectLabel: '+25% Gold Gain',
        description: 'Increases gold earned from coins and stage clears by 25%.',
        icon: '◉',
      },
      {
        id: 'utility-4',
        branch: 'utility',
        tier: 3,
        name: 'Fury Surge',
        effectLabel: '+35% Rage Gain',
        description: 'Builds Ultimate Rage 35% faster on every hit.',
        icon: '☀',
      },
    ],
  },
];

const ALL_NODES: SkillNodeDef[] = SKILL_BRANCHES.flatMap((b) => b.nodes);
const VALID_NODE_IDS = new Set<string>(ALL_NODES.map((n) => n.id));

export function isSkillNodeId(value: unknown): value is SkillNodeId {
  return typeof value === 'string' && VALID_NODE_IDS.has(value);
}

export function getSkillNodeDef(id: SkillNodeId): SkillNodeDef | undefined {
  return ALL_NODES.find((n) => n.id === id);
}

export function getPreviousNodeInBranch(id: SkillNodeId): SkillNodeId | null {
  for (const branch of SKILL_BRANCHES) {
    const idx = branch.nodes.findIndex((n) => n.id === id);
    if (idx > 0) return branch.nodes[idx - 1].id;
    if (idx === 0) return null;
  }
  return null;
}

export function canUnlockSkillNode(
  unlocked: SkillNodeId[],
  nodeId: SkillNodeId
): boolean {
  if (unlocked.includes(nodeId)) return false;
  const prev = getPreviousNodeInBranch(nodeId);
  if (!prev) return true;
  return unlocked.includes(prev);
}

export function getEmptySkillTreeState(): HeroSkillTreeState {
  return { points: 0, unlocked: [] };
}

export function sanitizeSkillTreeState(raw: unknown): HeroSkillTreeState {
  if (!raw || typeof raw !== 'object') return getEmptySkillTreeState();
  const obj = raw as { points?: unknown; unlocked?: unknown };
  const points =
    typeof obj.points === 'number' && Number.isFinite(obj.points) && obj.points >= 0
      ? Math.floor(obj.points)
      : 0;
  const rawUnlocked = Array.isArray(obj.unlocked)
    ? Array.from(new Set(obj.unlocked.filter(isSkillNodeId)))
    : [];

  // Enforce sequential branch prerequisite integrity
  const validUnlocked: SkillNodeId[] = [];
  for (const branch of SKILL_BRANCHES) {
    for (const node of branch.nodes) {
      if (rawUnlocked.includes(node.id)) {
        validUnlocked.push(node.id);
      } else {
        break;
      }
    }
  }

  return { points, unlocked: validUnlocked };
}

export function getSkillTreeBonus(state?: HeroSkillTreeState): SkillTreeBonus {
  const unlocked = new Set(state?.unlocked ?? []);
  return {
    dmgPct: unlocked.has('offense-1') ? 15 : 0,
    critChancePct: unlocked.has('offense-2') ? 12 : 0,
    critDmgPct: unlocked.has('offense-3') ? 50 : 0,
    skillDmgPct: unlocked.has('offense-4') ? 30 : 0,
    maxHpPct: unlocked.has('defense-1') ? 20 : 0,
    dmgReductionPct: unlocked.has('defense-2') ? 15 : 0,
    lifestealPct: unlocked.has('defense-3') ? 4 : 0,
    reviveOnce: unlocked.has('defense-4'),
    cooldownPct: unlocked.has('utility-1') ? 15 : 0,
    moveSpeedPct: unlocked.has('utility-2') ? 15 : 0,
    goldGainPct: unlocked.has('utility-3') ? 25 : 0,
    rageGainPct: unlocked.has('utility-4') ? 35 : 0,
  };
}
