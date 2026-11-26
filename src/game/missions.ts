export type MissionMetric =
  | 'kills'
  | 'stages'
  | 'ultimates'
  | 'gold'
  | 'bosses'
  | 'skills';

export type MissionRewardType = 'gold' | 'gems';

export interface MissionEntry {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  progress: number;
  target: number;
  rewardType: MissionRewardType;
  rewardAmount: number;
  claimed: boolean;
}

export interface MissionsState {
  lastDailyReset: string;
  lastWeeklyReset: string;
  daily: MissionEntry[];
  weekly: MissionEntry[];
}

interface MissionTemplate {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  rewardType: MissionRewardType;
  rewardAmount: number;
}

const DAILY_POOL: MissionTemplate[] = [
  {
    id: 'daily-kills-50',
    title: 'Shadow Slayer',
    description: 'Defeat 50 enemies in battle',
    metric: 'kills',
    target: 50,
    rewardType: 'gold',
    rewardAmount: 250,
  },
  {
    id: 'daily-stages-3',
    title: 'Realm Conqueror',
    description: 'Clear 3 stages in any mode',
    metric: 'stages',
    target: 3,
    rewardType: 'gems',
    rewardAmount: 15,
  },
  {
    id: 'daily-ult-5',
    title: 'Awakened Power',
    description: 'Use Ultimate transformation 5 times',
    metric: 'ultimates',
    target: 5,
    rewardType: 'gold',
    rewardAmount: 300,
  },
  {
    id: 'daily-gold-500',
    title: 'Treasure Hunter',
    description: 'Earn 500 gold in battle',
    metric: 'gold',
    target: 500,
    rewardType: 'gems',
    rewardAmount: 20,
  },
  {
    id: 'daily-boss-1',
    title: 'Boss Executioner',
    description: 'Defeat 1 stage boss',
    metric: 'bosses',
    target: 1,
    rewardType: 'gold',
    rewardAmount: 200,
  },
  {
    id: 'daily-skills-20',
    title: 'Arcane Combo',
    description: 'Cast 20 active skills in combat',
    metric: 'skills',
    target: 20,
    rewardType: 'gems',
    rewardAmount: 12,
  },
];

const WEEKLY_POOL: MissionTemplate[] = [
  {
    id: 'weekly-kills-250',
    title: 'Legion Vanquisher',
    description: 'Defeat 250 enemies across runs',
    metric: 'kills',
    target: 250,
    rewardType: 'gold',
    rewardAmount: 1200,
  },
  {
    id: 'weekly-stages-12',
    title: 'Warlord March',
    description: 'Clear 12 stages in Story or Endless',
    metric: 'stages',
    target: 12,
    rewardType: 'gems',
    rewardAmount: 60,
  },
  {
    id: 'weekly-ult-15',
    title: 'Endless Fury',
    description: 'Use Ultimate transformation 15 times',
    metric: 'ultimates',
    target: 15,
    rewardType: 'gems',
    rewardAmount: 55,
  },
  {
    id: 'weekly-gold-2500',
    title: 'Royal Vault',
    description: 'Earn 2,500 gold in battle',
    metric: 'gold',
    target: 2500,
    rewardType: 'gems',
    rewardAmount: 75,
  },
  {
    id: 'weekly-boss-8',
    title: 'Titan Bane',
    description: 'Defeat 8 stage bosses',
    metric: 'bosses',
    target: 8,
    rewardType: 'gold',
    rewardAmount: 1500,
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getLocalDateKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getLocalWeekKey(now: Date = new Date()): string {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = (monday.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  monday.setDate(monday.getDate() - dayOfWeek);
  return getLocalDateKey(monday);
}

export function getMsUntilMidnightLocal(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function getMsUntilNextWeeklyResetLocal(now: Date = new Date()): number {
  const dayOfWeek = (now.getDay() + 6) % 7;
  const daysUntilMonday = 7 - dayOfWeek;
  const nextMonday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilMonday,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMonday.getTime() - now.getTime());
}

export function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hms = `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
  return days > 0 ? `${days}d ${hms}` : hms;
}

function pickRandomMissions(pool: MissionTemplate[], count: number): MissionEntry[] {
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count).map((tpl) => ({
    id: tpl.id,
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    progress: 0,
    target: tpl.target,
    rewardType: tpl.rewardType,
    rewardAmount: tpl.rewardAmount,
    claimed: false,
  }));
}

export function createFreshMissionsState(now: Date = new Date()): MissionsState {
  return {
    lastDailyReset: getLocalDateKey(now),
    lastWeeklyReset: getLocalWeekKey(now),
    daily: pickRandomMissions(DAILY_POOL, 3),
    weekly: pickRandomMissions(WEEKLY_POOL, 2),
  };
}

function sanitizeMissionEntry(raw: unknown, pool: MissionTemplate[]): MissionEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<MissionEntry>;
  if (typeof r.id !== 'string') return null;
  const tpl = pool.find((item) => item.id === r.id);
  if (!tpl) return null;
  const progress =
    typeof r.progress === 'number' && Number.isFinite(r.progress)
      ? Math.max(0, Math.min(tpl.target, Math.floor(r.progress)))
      : 0;
  return {
    id: tpl.id,
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    progress,
    target: tpl.target,
    rewardType: tpl.rewardType,
    rewardAmount: tpl.rewardAmount,
    claimed: Boolean(r.claimed),
  };
}

export function ensureMissionsReset(
  state: MissionsState | undefined,
  now: Date = new Date()
): { state: MissionsState; changed: boolean } {
  const todayKey = getLocalDateKey(now);
  const weekKey = getLocalWeekKey(now);

  if (!state) {
    return { state: createFreshMissionsState(now), changed: true };
  }

  let changed = false;
  let nextDaily = state.daily;
  let lastDailyReset = state.lastDailyReset;
  if (lastDailyReset !== todayKey || nextDaily.length !== 3) {
    nextDaily = pickRandomMissions(DAILY_POOL, 3);
    lastDailyReset = todayKey;
    changed = true;
  }

  let nextWeekly = state.weekly;
  let lastWeeklyReset = state.lastWeeklyReset;
  if (lastWeeklyReset !== weekKey || nextWeekly.length !== 2) {
    nextWeekly = pickRandomMissions(WEEKLY_POOL, 2);
    lastWeeklyReset = weekKey;
    changed = true;
  }

  if (!changed) {
    return { state, changed: false };
  }

  return {
    state: {
      lastDailyReset,
      lastWeeklyReset,
      daily: nextDaily,
      weekly: nextWeekly,
    },
    changed: true,
  };
}

export function sanitizeMissionsState(raw: unknown, now: Date = new Date()): MissionsState {
  if (!raw || typeof raw !== 'object') {
    return createFreshMissionsState(now);
  }
  const r = raw as Partial<MissionsState>;
  const todayKey = getLocalDateKey(now);
  const weekKey = getLocalWeekKey(now);

  const rawDaily = Array.isArray(r.daily) ? r.daily : [];
  const daily: MissionEntry[] = [];
  for (const item of rawDaily) {
    const clean = sanitizeMissionEntry(item, DAILY_POOL);
    if (clean && !daily.some((d) => d.id === clean.id)) {
      daily.push(clean);
    }
  }

  const rawWeekly = Array.isArray(r.weekly) ? r.weekly : [];
  const weekly: MissionEntry[] = [];
  for (const item of rawWeekly) {
    const clean = sanitizeMissionEntry(item, WEEKLY_POOL);
    if (clean && !weekly.some((w) => w.id === clean.id)) {
      weekly.push(clean);
    }
  }

  const candidate: MissionsState = {
    lastDailyReset: typeof r.lastDailyReset === 'string' ? r.lastDailyReset : '',
    lastWeeklyReset: typeof r.lastWeeklyReset === 'string' ? r.lastWeeklyReset : '',
    daily: daily.length === 3 && r.lastDailyReset === todayKey ? daily : [],
    weekly: weekly.length === 2 && r.lastWeeklyReset === weekKey ? weekly : [],
  };

  return ensureMissionsReset(candidate, now).state;
}

export function cloneMissionsState(state: MissionsState): MissionsState {
  return {
    lastDailyReset: state.lastDailyReset,
    lastWeeklyReset: state.lastWeeklyReset,
    daily: state.daily.map((m) => ({ ...m })),
    weekly: state.weekly.map((m) => ({ ...m })),
  };
}

export function countClaimableMissions(state: MissionsState): {
  daily: number;
  weekly: number;
  total: number;
} {
  const daily = state.daily.filter((m) => !m.claimed && m.progress >= m.target).length;
  const weekly = state.weekly.filter((m) => !m.claimed && m.progress >= m.target).length;
  return { daily, weekly, total: daily + weekly };
}
