export type CustomizeTab = 'armor' | 'helmet' | 'skin' | 'aura';

export type ArmorId =
  | 'warden-plate'
  | 'phantom-cloak'
  | 'dragon-scale'
  | 'imperial-mail';

export type HelmetId =
  | 'horned-helm'
  | 'shadow-hood'
  | 'royal-crown'
  | 'oni-mask';

export type SkinId =
  | 'obsidian-ember'
  | 'frost-steel'
  | 'gilded-onyx'
  | 'astral-void';

export type AuraId =
  | 'fire-aura'
  | 'frost-aura'
  | 'shadow-aura'
  | 'lightning-aura';

export type CustomOptionId = ArmorId | HelmetId | SkinId | AuraId;

export interface HeroEquippedCustom {
  armor: ArmorId | null;
  helmet: HelmetId | null;
  skin: SkinId | null;
  aura: AuraId | null;
}

export interface HeroCustomState {
  unlocked: CustomOptionId[];
  equipped: HeroEquippedCustom;
}

export interface CustomOptionDef {
  id: CustomOptionId;
  category: CustomizeTab;
  name: string;
  description: string;
  cost: number;
  swatchColor: string;
  bodyTint?: string;
}

export const CUSTOMIZE_TABS: Array<{ id: CustomizeTab; label: string }> = [
  { id: 'armor', label: 'Armor' },
  { id: 'helmet', label: 'Helmet' },
  { id: 'skin', label: 'Skin' },
  { id: 'aura', label: 'Aura' },
];

export const CUSTOM_OPTIONS: CustomOptionDef[] = [
  // Armor (4)
  {
    id: 'warden-plate',
    category: 'armor',
    name: 'Warden Plate',
    description: 'Spiked pauldrons & heavy iron chestplate',
    cost: 120,
    swatchColor: '#94a3b8',
  },
  {
    id: 'phantom-cloak',
    category: 'armor',
    name: 'Phantom Cloak',
    description: 'Tattered reaper cape & glowing shoulder sigils',
    cost: 160,
    swatchColor: '#a78bfa',
  },
  {
    id: 'dragon-scale',
    category: 'armor',
    name: 'Dragon Scale',
    description: 'Winged drake pauldrons & ribbed chest scales',
    cost: 220,
    swatchColor: '#34d399',
  },
  {
    id: 'imperial-mail',
    category: 'armor',
    name: 'Imperial Mail',
    description: 'High warlord collar & twin royal chest chevrons',
    cost: 280,
    swatchColor: '#fbbf24',
  },

  // Helmet (4)
  {
    id: 'horned-helm',
    category: 'helmet',
    name: 'Horned Helmet',
    description: 'Twin curved demon horns over a war helm',
    cost: 100,
    swatchColor: '#f87171',
  },
  {
    id: 'shadow-hood',
    category: 'helmet',
    name: 'Hood',
    description: 'Deep pointed assassin cowl with trailing cloth',
    cost: 140,
    swatchColor: '#818cf8',
  },
  {
    id: 'royal-crown',
    category: 'helmet',
    name: 'Crown',
    description: 'Three-spired sovereign crown glowing above helm',
    cost: 200,
    swatchColor: '#fcd34d',
  },
  {
    id: 'oni-mask',
    category: 'helmet',
    name: 'Mask',
    description: 'Fanged oni half-mask with sharp glowing eyes',
    cost: 240,
    swatchColor: '#fb7185',
  },

  // Skin (4)
  {
    id: 'obsidian-ember',
    category: 'skin',
    name: 'Obsidian Ember',
    description: 'Charcoal-crimson silhouette with ember trim',
    cost: 100,
    swatchColor: '#ff4d4d',
    bodyTint: '#230b10',
  },
  {
    id: 'frost-steel',
    category: 'skin',
    name: 'Frost Steel',
    description: 'Midnight-cobalt silhouette with glacial rim',
    cost: 150,
    swatchColor: '#66e0ff',
    bodyTint: '#0e2238',
  },
  {
    id: 'gilded-onyx',
    category: 'skin',
    name: 'Gilded Onyx',
    description: 'Dark bronze-black silhouette with gold trim',
    cost: 200,
    swatchColor: '#ffd24d',
    bodyTint: '#241b09',
  },
  {
    id: 'astral-void',
    category: 'skin',
    name: 'Astral Void',
    description: 'Abyssal violet silhouette with cosmic trim',
    cost: 250,
    swatchColor: '#d46bff',
    bodyTint: '#1c0d33',
  },

  // Aura (4)
  {
    id: 'fire-aura',
    category: 'aura',
    name: 'Fire Aura',
    description: 'Rising flame wisps & blazing ember particles',
    cost: 180,
    swatchColor: '#ff5a1f',
  },
  {
    id: 'frost-aura',
    category: 'aura',
    name: 'Frost Aura',
    description: 'Orbiting ice crystals & cold snow motes',
    cost: 180,
    swatchColor: '#66e8ff',
  },
  {
    id: 'shadow-aura',
    category: 'aura',
    name: 'Shadow Aura',
    description: 'Swirling umbral orbs & dark void wisps',
    cost: 220,
    swatchColor: '#a84dff',
  },
  {
    id: 'lightning-aura',
    category: 'aura',
    name: 'Lightning Aura',
    description: 'Crackling storm arcs & electric sparks',
    cost: 260,
    swatchColor: '#ffe135',
  },
];

export function getEmptyHeroCustomState(): HeroCustomState {
  return {
    unlocked: [],
    equipped: {
      armor: null,
      helmet: null,
      skin: null,
      aura: null,
    },
  };
}

export function getCustomOptionsByTab(tab: CustomizeTab): CustomOptionDef[] {
  return CUSTOM_OPTIONS.filter((opt) => opt.category === tab);
}

export function getCustomOptionDef(id: string | null | undefined): CustomOptionDef | null {
  if (!id) return null;
  return CUSTOM_OPTIONS.find((opt) => opt.id === id) ?? null;
}

export function sanitizeHeroCustomState(raw: unknown): HeroCustomState {
  const empty = getEmptyHeroCustomState();
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<HeroCustomState>;

  const validIds = new Set<string>(CUSTOM_OPTIONS.map((o) => o.id));
  const unlocked: CustomOptionId[] = Array.isArray(r.unlocked)
    ? Array.from(
        new Set(
          r.unlocked.filter(
            (id): id is CustomOptionId => typeof id === 'string' && validIds.has(id)
          )
        )
      )
    : [];
  const unlockedSet = new Set<string>(unlocked);

  const rawEq = (r.equipped ?? {}) as Partial<Record<CustomizeTab, unknown>>;
  const pickEquipped = <T extends CustomOptionId>(
    val: unknown,
    cat: CustomizeTab
  ): T | null => {
    if (typeof val !== 'string' || !unlockedSet.has(val)) return null;
    const def = getCustomOptionDef(val);
    if (!def || def.category !== cat) return null;
    return val as T;
  };

  return {
    unlocked,
    equipped: {
      armor: pickEquipped<ArmorId>(rawEq.armor, 'armor'),
      helmet: pickEquipped<HelmetId>(rawEq.helmet, 'helmet'),
      skin: pickEquipped<SkinId>(rawEq.skin, 'skin'),
      aura: pickEquipped<AuraId>(rawEq.aura, 'aura'),
    },
  };
}

export function cloneHeroCustomState(state: HeroCustomState): HeroCustomState {
  return {
    unlocked: [...state.unlocked],
    equipped: { ...state.equipped },
  };
}
