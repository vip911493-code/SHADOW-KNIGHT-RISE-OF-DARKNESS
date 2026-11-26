import React, { useEffect, useRef } from 'react';
import { Lock, Settings, Volume2, VolumeX } from 'lucide-react';
import { HeroEquippedCustom } from '../game/customization';
import { BAG_CAPACITY, getGearBonus } from '../game/gear';
import { HEROES, drawHeroSilhouette } from '../game/heroes';
import { BATTLE_MAPS, BattleMapId } from '../game/maps';
import { countClaimableMissions } from '../game/missions';
import { getEmptySkillTreeState } from '../game/skillTree';
import { GameMode, HeroDef, SaveData } from '../game/types';
import { getLegendaryWeapon } from '../game/weapons';
import { formatTimeMs } from './GameHud';

interface HeroCardPreviewProps {
  hero: HeroDef;
  active: boolean;
  locked: boolean;
  weaponGlowColor?: string | null;
  customization?: HeroEquippedCustom | null;
}

const HeroCardPreview: React.FC<HeroCardPreviewProps> = ({
  hero,
  active,
  locked,
  weaponGlowColor = null,
  customization = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const renderPreview = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 156;
      const h = 112;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, hero.bgTop);
      bg.addColorStop(1, hero.bgBottom);
      ctx.globalAlpha = locked ? 0.22 : active ? 0.55 : 0.35;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;

      drawHeroSilhouette(
        ctx,
        w * 0.52,
        h - 14,
        1,
        hero.color,
        locked ? 0.3 : 1,
        t * (active && !locked ? 4.2 : 2.0),
        t,
        0,
        false,
        hero.weapon,
        locked ? null : weaponGlowColor,
        customization
      );
      ctx.restore();

      rafId = requestAnimationFrame(renderPreview);
    };

    rafId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(rafId);
  }, [active, customization, hero, locked, weaponGlowColor]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[112px] rounded-md block"
      aria-hidden="true"
    />
  );
};

interface HeroSelectProps {
  selectedHero: HeroDef;
  saveData: SaveData;
  bestTimes: Record<string, number | null>;
  unlockFeedback: string | null;
  muted: boolean;
  showTouchHint?: boolean;
  onFocusHero: (hero: HeroDef) => void;
  onSelectOrUnlockHero: (hero: HeroDef) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectEndlessMap: (mapId: BattleMapId) => void;
  onOpenGear: () => void;
  onOpenWeapons: () => void;
  onOpenMissions: () => void;
  onOpenSkillTree: (hero: HeroDef) => void;
  onOpenCustomize: (hero: HeroDef) => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export const HeroSelect: React.FC<HeroSelectProps> = ({
  selectedHero,
  saveData,
  bestTimes,
  unlockFeedback,
  muted,
  showTouchHint = false,
  onFocusHero,
  onSelectOrUnlockHero,
  onSelectMode,
  onSelectEndlessMap,
  onOpenGear,
  onOpenWeapons,
  onOpenMissions,
  onOpenSkillTree,
  onOpenCustomize,
  onOpenSettings,
  onToggleMute,
}) => {
  const gearBonus = getGearBonus(saveData.equipped);
  const equippedWeapon = getLegendaryWeapon(saveData.equippedWeapon);
  const claimableMissions = countClaimableMissions(saveData.missions);
  const bestLabel =
    saveData.mode === 'endless'
      ? `Endless Best: Stage ${saveData.bestEndlessStage}`
      : `Best Stage ${saveData.bestStage}/5`;

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-10 pointer-events-none overflow-y-auto">
      {/* Top Row: Brand Crest + Progression Bank, Settings & Audio Toggle */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 pointer-events-auto">
          <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="18" cy="18" r="15" stroke={selectedHero.color} strokeWidth="2" />
            <path
              d="M12 24L24 12M24 12L18 12.5M24 12L23.5 18"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-zinc-50 whitespace-nowrap">
            Shadow Knight
          </h1>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-3 mr-1 text-xs text-zinc-300">
            <span className="font-mono-tabular">{bestLabel}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-amber-300">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" fill="#f59e0b" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="1.6" />
                <circle cx="8" cy="8" r="2.6" fill="#fde68a" />
              </svg>
              <span>{saveData.bank}g</span>
            </span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-cyan-300">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <polygon points="8,1.5 14,6 11.2,14 4.8,14 2,6" fill="#22d3ee" fillOpacity="0.28" stroke="#22d3ee" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              <span>{saveData.gems} Gems</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-zinc-200 hover:border-white/40 focus-visible:outline-2 focus-visible:outline-white transition-colors cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-zinc-200 hover:border-white/40 focus-visible:outline-2 focus-visible:outline-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Center Hero Selection Grid */}
      <div className="my-auto py-3 max-w-6xl w-full mx-auto pointer-events-auto">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-white/15 bg-black/60 p-0.5">
              <button
                type="button"
                onClick={() => onSelectMode('story')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  saveData.mode === 'story'
                    ? 'bg-red-900/80 text-white border border-red-400/70'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                Story
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('endless')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  saveData.mode === 'endless'
                    ? 'bg-red-900/80 text-white border border-red-400/70'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                Endless ∞
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenGear}
              className="rounded-lg border border-indigo-400/60 bg-[#202248] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-indigo-300 transition-colors cursor-pointer whitespace-nowrap font-mono-tabular"
            >
              Gear {saveData.inventory.length}/{BAG_CAPACITY}
            </button>
            <button
              type="button"
              onClick={onOpenWeapons}
              className="rounded-lg border border-amber-400/60 bg-[#241b12] px-3.5 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              style={
                equippedWeapon
                  ? {
                      borderColor: `${equippedWeapon.glowColor}aa`,
                      color: equippedWeapon.glowColor,
                    }
                  : undefined
              }
            >
              {equippedWeapon ? `Weapons · ${equippedWeapon.name}` : 'Weapons'}
            </button>
            <button
              type="button"
              onClick={onOpenMissions}
              className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                borderColor:
                  claimableMissions.total > 0 ? selectedHero.color : 'rgba(103,232,249,0.55)',
                backgroundColor:
                  claimableMissions.total > 0 ? `${selectedHero.color}24` : '#0d1d24',
                color: claimableMissions.total > 0 ? '#ffffff' : '#a5f3fc',
                boxShadow:
                  claimableMissions.total > 0 ? `0 0 12px ${selectedHero.color}44` : 'none',
              }}
            >
              {claimableMissions.total > 0
                ? `Missions · ${claimableMissions.total} Ready`
                : 'Missions'}
            </button>
            <p className="text-xs sm:text-sm text-zinc-300">
              {saveData.mode === 'endless'
                ? 'Endless: choose a battle realm & survive as many stages as you can'
                : 'Story: battle across 4 realms & 5 bosses to win'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono-tabular">
            <span className="sm:hidden inline-flex items-center gap-2 font-semibold">
              <span className="text-amber-300">{saveData.bank}g</span>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="text-cyan-300">{saveData.gems} Gems</span>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="text-zinc-300">{bestLabel}</span>
            </span>
            <span className="hidden sm:inline">Keys 1–9 or Click Hero</span>
          </div>
        </div>

        {saveData.mode === 'endless' && (
          <div className="mb-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BATTLE_MAPS.map((map) => {
              const activeMap = saveData.endlessMap === map.id;
              return (
                <button
                  key={map.id}
                  type="button"
                  onClick={() => onSelectEndlessMap(map.id)}
                  className="flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-all cursor-pointer"
                  style={{
                    background: `linear-gradient(135deg, ${map.skyTop}dd, ${map.skyBottom}cc)`,
                    borderColor: activeMap ? map.accent : 'rgba(255,255,255,0.16)',
                    boxShadow: activeMap ? `0 0 14px ${map.accent}44` : 'none',
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="font-display text-xs sm:text-sm font-bold truncate"
                      style={{ color: activeMap ? map.accent : '#f4f4f5' }}
                    >
                      {map.name}
                    </span>
                    {activeMap && (
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: map.accent, boxShadow: `0 0 8px ${map.accent}` }}
                      />
                    )}
                  </div>
                  <span className="mt-0.5 text-[11px] text-zinc-200/85 truncate w-full">
                    {map.hazardLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {HEROES.map((h, idx) => {
            const isSelected = h.id === selectedHero.id;
            const unlocked = saveData.unlockedIds.includes(h.id);
            const canAfford = saveData.bank >= h.unlockCost;
            const bestMs = bestTimes[h.id] ?? null;
            const treeState = saveData.skillTrees[h.id] ?? getEmptySkillTreeState();
            const heroCustom = saveData.customizations[h.id]?.equipped ?? null;

            return (
              <div
                key={h.id}
                role="button"
                tabIndex={0}
                onMouseEnter={() => onFocusHero(h)}
                onFocus={() => onFocusHero(h)}
                onClick={() => onSelectOrUnlockHero(h)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOrUnlockHero(h);
                  }
                }}
                className="group flex flex-col justify-between rounded-xl border bg-[#0c0c14]/90 p-3 text-left transition-transform duration-150 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
                style={{
                  borderColor: !unlocked
                    ? isSelected
                      ? 'rgba(255,255,255,0.35)'
                      : 'rgba(255,255,255,0.12)'
                    : isSelected
                    ? h.color
                    : 'rgba(255,255,255,0.16)',
                  boxShadow: unlocked && isSelected ? `0 0 22px ${h.color}33` : 'none',
                }}
              >
                <div>
                  <HeroCardPreview
                    hero={h}
                    active={isSelected}
                    locked={!unlocked}
                    weaponGlowColor={equippedWeapon?.glowColor ?? null}
                    customization={heroCustom}
                  />
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span
                      className="font-display text-base font-bold truncate"
                      style={{ color: unlocked ? h.color : '#a1a1aa' }}
                    >
                      {h.name}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-zinc-500">
                      {idx + 1}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">{h.roleHint}</div>

                  {unlocked ? (
                    <div className="mt-2.5 flex flex-col gap-0.5 text-[11px] text-zinc-300 border-t border-white/10 pt-2">
                      {h.skills.map((skill, sIdx) => (
                        <div key={skill.name} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            {skill.icon} {skill.name}
                          </span>
                          <span className="font-mono-tabular text-zinc-500">
                            {['U', 'I', 'O'][sIdx]}
                          </span>
                        </div>
                      ))}
                      <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/5 pt-1 text-[10px]">
                        <span className="text-zinc-500">Weapon</span>
                        <span
                          className="font-semibold truncate"
                          style={{
                            color: equippedWeapon ? equippedWeapon.glowColor : '#71717a',
                          }}
                        >
                          {equippedWeapon
                            ? `${equippedWeapon.icon} ${equippedWeapon.name}`
                            : 'Default'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex items-center justify-center gap-1.5 border-t border-white/10 pt-4 pb-2 text-sm font-mono-tabular font-semibold text-amber-300">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{h.unlockCost}g</span>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusHero(h);
                        onOpenSkillTree(h);
                      }}
                      className="flex items-center justify-between rounded-md border px-2 py-1 text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer bg-black/50 hover:bg-white/5 whitespace-nowrap"
                      style={{
                        borderColor:
                          treeState.points > 0 ? `${h.color}aa` : 'rgba(255,255,255,0.14)',
                        color: treeState.points > 0 ? h.color : '#d4d4d8',
                        boxShadow: treeState.points > 0 ? `0 0 10px ${h.color}33` : 'none',
                      }}
                    >
                      <span>Skills</span>
                      <span className="font-mono-tabular text-[10px]">
                        {treeState.points > 0
                          ? `+${treeState.points}`
                          : `${treeState.unlocked.length}/12`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusHero(h);
                        onOpenCustomize(h);
                      }}
                      className="flex items-center justify-center rounded-md border border-white/15 px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer bg-black/50 hover:border-white/40 hover:bg-white/5 whitespace-nowrap"
                    >
                      Customize
                    </button>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                    {unlocked ? (
                      <>
                        <span className="font-mono-tabular text-zinc-400">
                          {bestMs !== null ? `Best ${formatTimeMs(bestMs)}` : 'No clear yet'}
                        </span>
                        <span
                          className="font-semibold group-hover:underline"
                          style={{ color: h.color }}
                        >
                          Play
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-zinc-500">
                          {canAfford ? 'Ready' : 'Locked'}
                        </span>
                        <span
                          className={`font-semibold ${
                            canAfford ? 'text-amber-300 group-hover:underline' : 'text-zinc-500'
                          }`}
                        >
                          Unlock
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 h-5 text-center text-xs font-medium text-amber-300">
          {unlockFeedback ?? ''}
        </div>
        <div className="mt-1 text-center font-mono-tabular text-xs font-medium text-emerald-400">
          Gear: ATK +{gearBonus.atkPct}% · HP +{gearBonus.hpPct}% · CRIT {gearBonus.critPct}%
        </div>
      </div>

      {/* Bottom single flat control-hint line */}
      <div className="text-center text-xs text-zinc-300/80 tracking-wide">
        {showTouchHint
          ? 'Tap a hero to begin · First tap switches to fullscreen landscape'
          : 'A / D Move · W / Space Jump · J / Click Slash · L / Shift Dash · U / I / O Skills · M Ultimate · P / Esc Pause'}
      </div>
    </div>
  );
};
