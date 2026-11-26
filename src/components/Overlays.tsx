import React, { useEffect, useState } from 'react';
import {
  BAG_CAPACITY,
  GEAR_SELL_PRICES,
  GearSlot,
  RARITY_COLORS,
  RARITY_NAMES,
  SLOT_ICONS,
  SLOT_LABELS,
  formatGearStat,
  getGearBonus,
} from '../game/gear';
import { CustomOptionId, CustomizeTab } from '../game/customization';
import { SkillNodeId } from '../game/skillTree';
import {
  ButtonSizeTier,
  GameSettings,
  GameStatus,
  HeroDef,
  HudSnapshot,
  RunSummary,
  SaveData,
  ShopUpgradeKey,
} from '../game/types';
import {
  LEGENDARY_WEAPONS,
  LegendaryWeaponId,
  getLegendaryWeapon,
} from '../game/weapons';
import { ChestRewardRoll } from '../game/chest';
import { CustomizeModal } from './CustomizeModal';
import { MissionsModal } from './MissionsModal';
import { SkillTreeModal } from './SkillTreeModal';
import { TreasureChestModal } from './TreasureChestModal';
import { VictoryDefeatModal } from './VictoryDefeatModal';

interface OverlaysProps {
  status: GameStatus;
  heroColor: string;
  skillTreeHero: HeroDef;
  customizeHero: HeroDef;
  hud: HudSnapshot;
  chestRoll: ChestRewardRoll | null;
  chestFeedback: string | null;
  runSummary: RunSummary | null;
  saveData: SaveData;
  gearFeedback: string | null;
  weaponFeedback: string | null;
  skillTreeFeedback: string | null;
  missionFeedback: string | null;
  customizeFeedback: string | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onCloseSettings: () => void;
  onEquipItem: (index: number) => void;
  onUnequipSlot: (slot: GearSlot) => void;
  onSellItem: (index: number) => void;
  onCloseGear: () => void;
  onBuyOrEquipWeapon: (id: LegendaryWeaponId) => void;
  onCloseWeapons: () => void;
  onUnlockSkillNode: (heroId: string, nodeId: SkillNodeId) => void;
  onResetSkillTree: (heroId: string) => void;
  onCloseSkillTree: () => void;
  onClaimMission: (tab: 'daily' | 'weekly', missionId: string) => void;
  onRefreshMissions: () => void;
  onCloseMissions: () => void;
  onUnlockOrEquipCustom: (
    heroId: string,
    category: CustomizeTab,
    optionId: CustomOptionId
  ) => void;
  onCloseCustomize: () => void;
  onOpenChest: () => void;
  onProceedFromChest: (action: 'continue' | 'replay' | 'menu') => void;
  onBuyUpgrade: (key: ShopUpgradeKey) => void;
  onNextStage: () => void;
  onContinueVictory: () => void;
  onResumeGame: () => void;
  onRestartRun: () => void;
  onChooseHero: () => void;
}

const BUTTON_SIZE_LABELS: Record<ButtonSizeTier, string> = {
  0: 'Small',
  1: 'Medium',
  2: 'Large',
};

export const Overlays: React.FC<OverlaysProps> = ({
  status,
  heroColor,
  skillTreeHero,
  customizeHero,
  hud,
  chestRoll,
  chestFeedback,
  runSummary,
  saveData,
  gearFeedback,
  weaponFeedback,
  skillTreeFeedback,
  missionFeedback,
  customizeFeedback,
  settings,
  onUpdateSettings,
  onResetProgress,
  onCloseSettings,
  onEquipItem,
  onUnequipSlot,
  onSellItem,
  onCloseGear,
  onBuyOrEquipWeapon,
  onCloseWeapons,
  onUnlockSkillNode,
  onResetSkillTree,
  onCloseSkillTree,
  onClaimMission,
  onRefreshMissions,
  onCloseMissions,
  onUnlockOrEquipCustom,
  onCloseCustomize,
  onOpenChest,
  onProceedFromChest,
  onBuyUpgrade,
  onNextStage,
  onContinueVictory,
  onResumeGame,
  onRestartRun,
  onChooseHero,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [sellMode, setSellMode] = useState(false);

  useEffect(() => {
    if (status !== 'SETTINGS') {
      setConfirmReset(false);
    }
    if (status !== 'GEAR') {
      setSellMode(false);
    }
  }, [status]);

  if (status === 'SETTINGS') {
    const nextSize = ((settings.buttonSize + 1) % 3) as ButtonSizeTier;
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
        <div
          className="w-full max-w-md rounded-xl border bg-[#0c0c14] p-6 sm:p-7"
          style={{ borderColor: `${heroColor}66` }}
        >
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-center text-zinc-100">
            Settings
          </h2>

          <div className="mt-6 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-zinc-200">Sound</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onUpdateSettings({ sound: !settings.sound });
                }}
                className="w-40 rounded-lg border border-indigo-400/50 bg-[#202248] px-4 py-2.5 text-sm font-bold text-white hover:border-indigo-300 transition-colors cursor-pointer"
              >
                {settings.sound ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-zinc-200">Vibration</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onUpdateSettings({ vibration: !settings.vibration });
                }}
                className="w-40 rounded-lg border border-indigo-400/50 bg-[#202248] px-4 py-2.5 text-sm font-bold text-white hover:border-indigo-300 transition-colors cursor-pointer"
              >
                {settings.vibration ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-zinc-200">Button Size</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onUpdateSettings({ buttonSize: nextSize });
                }}
                className="w-40 rounded-lg border border-indigo-400/50 bg-[#202248] px-4 py-2.5 text-sm font-bold text-white hover:border-indigo-300 transition-colors cursor-pointer"
              >
                {BUTTON_SIZE_LABELS[settings.buttonSize]}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1 border-t border-zinc-800/80">
              <span className="text-sm font-semibold text-zinc-200">Reset Progress</span>
              <button
                type="button"
                onClick={() => {
                  if (confirmReset) {
                    setConfirmReset(false);
                    onResetProgress();
                  } else {
                    setConfirmReset(true);
                  }
                }}
                className={`w-40 rounded-lg border px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer ${
                  confirmReset
                    ? 'border-red-400 bg-red-800/90 hover:bg-red-700'
                    : 'border-red-500/60 bg-[#2c1520] hover:border-red-400'
                }`}
              >
                {confirmReset ? 'Tap again!' : 'Reset'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseSettings}
            className="mt-6 w-full rounded-lg px-5 py-2.5 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: heroColor }}
          >
            ◀ Back
          </button>
        </div>
      </div>
    );
  }

  if (status === 'GEAR') {
    const bonus = getGearBonus(saveData.equipped);
    const slots: GearSlot[] = ['w', 'a', 'r'];

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
        <div
          className="w-full max-w-4xl rounded-xl border bg-[#0c0c14] p-5 sm:p-6"
          style={{ borderColor: `${heroColor}66` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-zinc-100">Gear</h2>
              <div className="mt-0.5 font-mono-tabular text-xs font-semibold text-emerald-400">
                ATK +{bonus.atkPct}% · HP +{bonus.hpPct}% · CRIT {bonus.critPct}%
              </div>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-amber-300">
              Bank: {saveData.bank}g
            </div>
          </div>

          {/* Equipped Slots */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {slots.map((slot) => {
              const item = saveData.equipped[slot];
              const color = item ? RARITY_COLORS[item.rarity] : '#52525b';
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    if (item) onUnequipSlot(slot);
                  }}
                  disabled={!item}
                  className={`rounded-lg border bg-[#12121c] p-3 text-left transition-colors ${
                    item ? 'hover:bg-[#191928] cursor-pointer' : 'cursor-default opacity-70'
                  }`}
                  style={{ borderColor: color }}
                >
                  <div className="text-[10px] font-semibold tracking-wider text-zinc-400">
                    {SLOT_LABELS[slot]}
                  </div>
                  {item ? (
                    <>
                      <div className="mt-1 text-sm font-bold truncate" style={{ color }}>
                        {SLOT_ICONS[slot]} {item.name}
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-300 font-mono-tabular">
                        {formatGearStat(item)} · {RARITY_NAMES[item.rarity]}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 text-xs text-zinc-500 text-center py-1">— empty —</div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bag Grid */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider text-zinc-400 font-mono-tabular">
                BAG {saveData.inventory.length}/{BAG_CAPACITY}
              </span>
              <span className="text-zinc-400">
                {gearFeedback ??
                  (sellMode
                    ? 'Sell Mode: tap an item to sell it'
                    : 'Tap bag item to equip · Tap equipped slot to remove')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {Array.from({ length: BAG_CAPACITY }).map((_, idx) => {
                const item = saveData.inventory[idx];
                if (!item) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-20 rounded-lg border border-dashed border-zinc-800 bg-black/20"
                    />
                  );
                }
                const color = RARITY_COLORS[item.rarity];
                const price = GEAR_SELL_PRICES[item.rarity] ?? 10;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (sellMode ? onSellItem(idx) : onEquipItem(idx))}
                    className="flex h-20 flex-col justify-between rounded-lg border bg-[#12121c] p-2.5 text-left hover:bg-[#1a1a28] transition-colors cursor-pointer"
                    style={{ borderColor: color }}
                  >
                    <div className="flex items-start gap-1.5 min-w-0">
                      <span className="text-base leading-none shrink-0" style={{ color }}>
                        {SLOT_ICONS[item.slot]}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color }}>
                          {item.name}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {RARITY_NAMES[item.rarity]}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between font-mono-tabular text-[11px] font-semibold">
                      <span className="text-zinc-100">{formatGearStat(item)}</span>
                      {sellMode && <span className="text-amber-300">+{price}g</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSellMode((prev) => !prev)}
              className={`rounded-lg border px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer ${
                sellMode
                  ? 'border-red-400 bg-red-900/80 hover:bg-red-800'
                  : 'border-indigo-400/50 bg-[#202248] hover:border-indigo-300'
              }`}
            >
              {sellMode ? 'Sell Mode: ON' : 'Sell Mode: OFF'}
            </button>
            <button
              type="button"
              onClick={onCloseGear}
              className="rounded-lg px-6 py-2 text-xs sm:text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: heroColor }}
            >
              ◀ Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'WEAPONS') {
    const equippedWeapon = getLegendaryWeapon(saveData.equippedWeapon);

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
        <div
          className="w-full max-w-3xl rounded-xl border bg-[#0c0c14] p-5 sm:p-6"
          style={{ borderColor: `${heroColor}66` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-zinc-100">
                Legendary Weapons
              </h2>
              <div className="mt-0.5 text-xs font-semibold">
                {equippedWeapon ? (
                  <span style={{ color: equippedWeapon.glowColor }}>
                    Equipped: {equippedWeapon.icon} {equippedWeapon.name} ({equippedWeapon.effectLabel})
                  </span>
                ) : (
                  <span className="text-zinc-400">
                    Equip on any hero · Glows on your weapon in battle
                  </span>
                )}
              </div>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-amber-300">
              Bank: {saveData.bank}g
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEGENDARY_WEAPONS.map((weapon) => {
              const owned = saveData.ownedWeapons.includes(weapon.id);
              const equipped = saveData.equippedWeapon === weapon.id;
              const affordable = saveData.bank >= weapon.cost;

              return (
                <button
                  key={weapon.id}
                  type="button"
                  onClick={() => onBuyOrEquipWeapon(weapon.id)}
                  className="flex flex-col justify-between rounded-xl border bg-[#12121c] p-4 text-left transition-colors hover:bg-[#181826] cursor-pointer"
                  style={{
                    borderColor: equipped
                      ? weapon.glowColor
                      : owned
                      ? `${weapon.glowColor}66`
                      : 'rgba(255,255,255,0.14)',
                    boxShadow: equipped ? `0 0 22px ${weapon.glowColor}33` : 'none',
                  }}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="font-display text-lg font-extrabold"
                        style={{ color: weapon.glowColor }}
                      >
                        {weapon.icon} {weapon.name}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-zinc-200">
                        {weapon.effectLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                      {weapon.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs font-semibold">
                    <span className="text-zinc-400">
                      {equipped ? 'Active on all heroes' : owned ? 'Owned' : `${weapon.cost}g`}
                    </span>
                    <span
                      className="font-mono-tabular"
                      style={{
                        color: equipped
                          ? weapon.glowColor
                          : owned
                          ? '#a7f3d0'
                          : affordable
                          ? '#fcd34d'
                          : '#71717a',
                      }}
                    >
                      {equipped
                        ? 'Equipped (Unequip)'
                        : owned
                        ? 'Equip'
                        : `Buy ${weapon.cost}g`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-amber-300">
              {weaponFeedback ?? ''}
            </span>
            <button
              type="button"
              onClick={onCloseWeapons}
              className="rounded-lg px-6 py-2 text-xs sm:text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: heroColor }}
            >
              ◀ Back
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (status === 'SKILL_TREE') {
    return (
      <SkillTreeModal
        hero={skillTreeHero}
        saveData={saveData}
        feedback={skillTreeFeedback}
        onUnlockNode={onUnlockSkillNode}
        onResetTree={onResetSkillTree}
        onClose={onCloseSkillTree}
      />
    );
  }

  if (status === 'MISSIONS') {
    return (
      <MissionsModal
        heroColor={heroColor}
        saveData={saveData}
        feedback={missionFeedback}
        onClaimMission={onClaimMission}
        onCheckReset={onRefreshMissions}
        onClose={onCloseMissions}
      />
    );
  }

  if (status === 'CUSTOMIZE') {
    return (
      <CustomizeModal
        hero={customizeHero}
        saveData={saveData}
        feedback={customizeFeedback}
        onUnlockOrEquip={onUnlockOrEquipCustom}
        onClose={onCloseCustomize}
      />
    );
  }

  if (status === 'CHEST' && chestRoll) {
    return (
      <TreasureChestModal
        chest={chestRoll}
        heroColor={heroColor}
        bankTotal={saveData.bank}
        gemsTotal={saveData.gems}
        chestFeedback={chestFeedback}
        onOpenChest={onOpenChest}
        onProceed={onProceedFromChest}
      />
    );
  }

  if (status === 'SHOP') {
    const shopItems: Array<{
      key: ShopUpgradeKey;
      label: string;
      detail: string;
      cost: number;
      rankText: string;
      disabled: boolean;
      maxed: boolean;
    }> = [
      {
        key: 'damage',
        label: 'Attack +20%',
        detail: 'Boosts melee, skill, and ultimate damage',
        cost: 40 + hud.upgrades.damage * 30,
        rankText: `Lv ${hud.upgrades.damage}/5`,
        maxed: hud.upgrades.damage >= 5,
        disabled:
          hud.upgrades.damage >= 5 || hud.gold < 40 + hud.upgrades.damage * 30,
      },
      {
        key: 'health',
        label: 'Max HP +400',
        detail: 'Increases max health and heals +400 HP',
        cost: 40 + hud.upgrades.health * 30,
        rankText: `Lv ${hud.upgrades.health}/5`,
        maxed: hud.upgrades.health >= 5,
        disabled:
          hud.upgrades.health >= 5 || hud.gold < 40 + hud.upgrades.health * 30,
      },
      {
        key: 'cooldown',
        label: 'Cooldown -10%',
        detail: 'Reduces all active skill cooldowns',
        cost: 50 + hud.upgrades.cooldown * 40,
        rankText: `Lv ${hud.upgrades.cooldown}/5`,
        maxed: hud.upgrades.cooldown >= 5,
        disabled:
          hud.upgrades.cooldown >= 5 || hud.gold < 50 + hud.upgrades.cooldown * 40,
      },
      {
        key: 'heal',
        label: 'Full Heal',
        detail: 'Restores health completely before next stage',
        cost: 40,
        rankText: hud.hp >= hud.maxHp ? 'Full' : `${hud.hp}/${hud.maxHp}`,
        maxed: hud.hp >= hud.maxHp,
        disabled: hud.hp >= hud.maxHp || hud.gold < 40,
      },
    ];

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
        <div
          className="w-full max-w-2xl rounded-xl border bg-[#0c0c14] p-5 sm:p-7"
          style={{ borderColor: `${heroColor}66` }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-zinc-800/80 pb-4">
            <div>
              <div className="text-xs font-medium tracking-widest text-zinc-400">
                {hud.heroName} · Preparing for Stage {hud.stage + 1}
                {hud.mode === 'story' ? `/${hud.maxStage}` : ' · Endless ∞'}
              </div>
              <h2
                className="mt-1 font-display text-2xl sm:text-3xl font-extrabold"
                style={{ color: heroColor }}
              >
                Stage {hud.stage} Clear!
              </h2>
            </div>

            <div className="flex items-center gap-4 text-sm">
              <div className="font-mono-tabular text-zinc-300">
                HP <span className="font-semibold text-zinc-100">{hud.hp}/{hud.maxHp}</span>
              </div>
              <div className="font-mono-tabular text-zinc-300">
                Gold <span className="font-bold text-amber-300">{hud.gold}g</span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {shopItems.map((item) => {
              const affordable = hud.gold >= item.cost;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onBuyUpgrade(item.key)}
                  disabled={item.disabled}
                  className={`flex flex-col justify-between rounded-lg border p-3.5 text-left transition-colors ${
                    item.disabled
                      ? 'border-zinc-800 bg-zinc-950/60 opacity-60 cursor-not-allowed'
                      : 'border-zinc-700 bg-zinc-900/80 hover:border-amber-300/70 cursor-pointer'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-bold text-zinc-100">
                      {item.label}
                    </span>
                    <span className="font-mono-tabular text-xs font-medium text-zinc-400">
                      {item.rankText}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{item.detail}</p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {item.maxed
                        ? item.key === 'heal'
                          ? 'Health full'
                          : 'Max rank'
                        : 'Click to purchase'}
                    </span>
                    <span
                      className={`font-mono-tabular font-bold ${
                        item.maxed
                          ? 'text-zinc-500'
                          : affordable
                          ? 'text-amber-300'
                          : 'text-red-400'
                      }`}
                    >
                      {item.maxed && item.key !== 'heal' ? 'MAX' : `${item.cost}g`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">
              Advancing restores +500 HP.
            </span>
            <button
              type="button"
              onClick={onNextStage}
              className="rounded-lg px-6 py-2.5 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: heroColor }}
            >
              Next Stage ▶
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'PAUSED') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
        <div
          className="w-full max-w-sm rounded-xl border bg-[#0c0c14] p-6 text-center"
          style={{ borderColor: `${heroColor}66` }}
        >
          <h2 className="font-display text-2xl font-bold text-zinc-100">Paused</h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            The gauntlet awaits your return.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResumeGame}
              className="w-full rounded-lg px-4 py-2.5 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: heroColor }}
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestartRun}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-100 hover:border-zinc-500 transition-colors whitespace-nowrap cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onChooseHero}
              className="w-full rounded-lg border border-transparent px-4 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              Choose Hero
            </button>
          </div>
        </div>
      </div>
    );
  }

  if ((status === 'VICTORY' || status === 'GAME_OVER') && runSummary) {
    return (
      <VictoryDefeatModal
        outcome={status}
        summary={runSummary}
        saveData={saveData}
        onContinueVictory={onContinueVictory}
        onRetry={onRestartRun}
        onMainMenu={onChooseHero}
      />
    );
  }

  return null;
};
