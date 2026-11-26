import React, { useEffect, useRef, useState } from 'react';
import { getEmptyHeroCustomState } from '../game/customization';
import { HEROES, drawHeroSilhouette } from '../game/heroes';
import { RunSummary, SaveData } from '../game/types';
import { getLegendaryWeapon } from '../game/weapons';
import { formatTimeMs } from './GameHud';

interface VictoryDefeatModalProps {
  outcome: 'VICTORY' | 'GAME_OVER';
  summary: RunSummary;
  saveData: SaveData;
  onContinueVictory: () => void;
  onRetry: () => void;
  onMainMenu: () => void;
}

export const VictoryDefeatModal: React.FC<VictoryDefeatModalProps> = ({
  outcome,
  summary,
  saveData,
  onContinueVictory,
  onRetry,
  onMainMenu,
}) => {
  const hero = HEROES.find((h) => h.id === summary.heroId) ?? HEROES[0];
  const customState =
    saveData.customizations[hero.id] ?? getEmptyHeroCustomState();
  const equippedWeapon = getLegendaryWeapon(saveData.equippedWeapon);

  const isVictory = outcome === 'VICTORY';
  const targetGold = isVictory
    ? summary.isFinalVictory
      ? summary.goldEarned
      : summary.stageGold
    : summary.goldEarned;
  const targetKills = isVictory
    ? summary.isFinalVictory
      ? summary.totalKills
      : summary.stageKills
    : summary.totalKills;
  const targetTimeMs = isVictory
    ? summary.isFinalVictory
      ? summary.elapsedMs
      : summary.stageTimeMs
    : summary.elapsedMs;

  const [displayGold, setDisplayGold] = useState(0);
  const [displayKills, setDisplayKills] = useState(0);
  const [displayTimeMs, setDisplayTimeMs] = useState(0);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Count-up animation for Victory rewards & Defeat stats
  useEffect(() => {
    let rafId = 0;
    const durationMs = isVictory ? 950 : 650;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayGold(Math.round(targetGold * eased));
      setDisplayKills(Math.round(targetKills * eased));
      setDisplayTimeMs(Math.round(targetTimeMs * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isVictory, targetGold, targetKills, targetTimeMs]);

  // Animated hero victory pose with glowing aura
  useEffect(() => {
    if (!isVictory) return;
    const canvas = heroCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const drawPose = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 240;
      const h = 190;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Dramatic dark backdrop with hero-colored pedestal glow
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.55, 10, w * 0.5, h * 0.55, 120);
      bg.addColorStop(0, `${hero.color}38`);
      bg.addColorStop(0.55, `${hero.bgBottom}44`);
      bg.addColorStop(1, 'rgba(8, 6, 12, 0.95)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Floor silhouette & glowing rim
      ctx.fillStyle = '#07070d';
      ctx.fillRect(0, h - 26, w, 26);
      ctx.strokeStyle = '#f59e0b88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h - 26);
      ctx.lineTo(w, h - 26);
      ctx.stroke();

      // Rotating radiant aura halo behind hero
      const haloR = 52 + Math.sin(t * 3.5) * 4;
      ctx.save();
      ctx.strokeStyle = `${hero.color}88`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(w * 0.5, h - 86, haloR, t * 0.9, t * 0.9 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const anchorX = w * 0.5;
      const anchorY = h - 26;
      ctx.translate(anchorX, anchorY);
      ctx.scale(1.85, 1.85);
      ctx.translate(-anchorX, -anchorY);

      drawHeroSilhouette(
        ctx,
        anchorX,
        anchorY,
        1,
        hero.color,
        1,
        0.15,
        t,
        0,
        false,
        hero.weapon,
        equippedWeapon?.glowColor ?? null,
        customState.equipped,
        true
      );
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(drawPose);
    };

    rafId = requestAnimationFrame(drawPose);
    return () => cancelAnimationFrame(rafId);
  }, [customState.equipped, equippedWeapon?.glowColor, hero, isVictory]);

  if (isVictory) {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto">
        <div
          className="w-full max-w-xl rounded-2xl border bg-[#0c0a12]/95 p-5 sm:p-6 shadow-2xl"
          style={{
            borderColor: '#f59e0b66',
            boxShadow: `0 0 50px rgba(239, 68, 68, 0.22), 0 0 28px ${hero.color}24`,
          }}
        >
          {/* Animated Red-Gold VICTORY Title */}
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-300/80">
              {summary.heroName} ·{' '}
              {summary.mode === 'endless'
                ? `Endless Stage ${summary.stageReached} Cleared`
                : `Stage ${summary.stageReached}/${summary.maxStage} Cleared`}
              {summary.isNewBest ? ' · New Best Time!' : ''}
            </div>
            <h2
              className="mt-1 font-display text-4xl sm:text-5xl font-black tracking-wider bg-gradient-to-b from-yellow-200 via-amber-400 to-red-600 bg-clip-text text-transparent animate-[victoryTitleIn_0.55s_cubic-bezier(0.22,1,0.36,1)_forwards]"
              style={{
                filter: 'drop-shadow(0 0 18px rgba(239, 68, 68, 0.55))',
              }}
            >
              VICTORY
            </h2>
          </div>

          {/* Hero Victory Pose + Rewards Panel */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-center">
            <div className="flex flex-col items-center">
              <div
                className="relative overflow-hidden rounded-xl border border-amber-400/35 bg-[#08060c]"
                style={{
                  boxShadow: `0 0 28px ${hero.color}30`,
                }}
              >
                <canvas
                  ref={heroCanvasRef}
                  className="block w-[200px] h-[160px]"
                />
              </div>

              {/* 1 to 3 Stars */}
              <div className="mt-2.5 flex items-center gap-2" aria-label={`${summary.stars} out of 3 stars`}>
                {[1, 2, 3].map((starIdx) => {
                  const earned = starIdx <= summary.stars;
                  return (
                    <span
                      key={starIdx}
                      className={`inline-block text-2xl sm:text-3xl leading-none ${
                        earned
                          ? 'text-amber-300 animate-[starPopIn_0.45s_cubic-bezier(0.22,1,0.36,1)_both]'
                          : 'text-zinc-700'
                      }`}
                      style={
                        earned
                          ? {
                              animationDelay: `${180 + (starIdx - 1) * 160}ms`,
                              filter: 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.7))',
                            }
                          : undefined
                      }
                    >
                      ★
                    </span>
                  );
                })}
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-zinc-400">
                HP Left {summary.hpLeftPct}% · {summary.stars}/3 Stars
              </div>
            </div>

            {/* Count-up Rewards List */}
            <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-black/35 p-4">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300/80">
                {summary.isFinalVictory ? 'Campaign Rewards' : 'Stage Rewards'}
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-sm text-zinc-300">Gold Earned</span>
                <span className="font-mono-tabular text-lg font-extrabold text-amber-300">
                  +{displayGold}g
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-sm text-zinc-300">Enemies Defeated</span>
                <span className="font-mono-tabular text-lg font-extrabold text-zinc-100">
                  {displayKills}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-sm text-zinc-300">Time Taken</span>
                <span className="font-mono-tabular text-lg font-extrabold text-sky-300">
                  {formatTimeMs(displayTimeMs)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5 font-mono-tabular">
                <span>Bank Total: {summary.bankTotal}g</span>
                <span>
                  {summary.itemsFound > 0
                    ? `Loot Found: ${summary.itemsFound}`
                    : `Max Combo: ${summary.maxHits}`}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={onContinueVictory}
              className="flex-1 rounded-lg bg-gradient-to-r from-amber-400 via-amber-300 to-red-500 px-5 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // DEFEAT SCREEN
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/82 p-4 overflow-y-auto">
      <div
        className="w-full max-w-md rounded-2xl border border-red-500/45 bg-[#0e080c]/95 p-6 sm:p-7 shadow-2xl"
        style={{
          boxShadow: '0 0 48px rgba(239, 68, 68, 0.24)',
        }}
      >
        <div className="text-center">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-red-300/75">
            {summary.heroName} ·{' '}
            {summary.mode === 'endless'
              ? `Endless Stage ${summary.stageReached}`
              : `Stage ${summary.stageReached}/${summary.maxStage}`}
          </div>
          <h2
            className="mt-1 font-display text-4xl sm:text-5xl font-black tracking-wider text-red-500 animate-[defeatTitleIn_0.4s_ease-out_forwards]"
            style={{
              textShadow: '0 0 24px rgba(239, 68, 68, 0.55)',
            }}
          >
            DEFEAT
          </h2>
          <p className="mt-1.5 text-sm text-zinc-300">
            The shadow legion overwhelmed your stand.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-red-900/50 py-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Time</span>
            <span className="font-mono-tabular font-semibold text-zinc-100">
              {formatTimeMs(displayTimeMs)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Enemies</span>
            <span className="font-mono-tabular font-semibold text-zinc-100">
              {displayKills}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Gold Earned</span>
            <span className="font-mono-tabular font-semibold text-amber-300">
              +{displayGold}g
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Bank Total</span>
            <span className="font-mono-tabular font-semibold text-amber-300">
              {summary.bankTotal}g
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-red-500 transition-colors whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
