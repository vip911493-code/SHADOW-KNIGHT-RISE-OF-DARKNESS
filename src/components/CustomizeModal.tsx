import React, { useEffect, useRef, useState } from 'react';
import {
  CUSTOMIZE_TABS,
  CustomOptionId,
  CustomizeTab,
  getCustomOptionDef,
  getCustomOptionsByTab,
  getEmptyHeroCustomState,
} from '../game/customization';
import { drawHeroSilhouette } from '../game/heroes';
import { HeroDef, SaveData } from '../game/types';
import { getLegendaryWeapon } from '../game/weapons';

interface CustomizeModalProps {
  hero: HeroDef;
  saveData: SaveData;
  feedback: string | null;
  onUnlockOrEquip: (
    heroId: string,
    category: CustomizeTab,
    optionId: CustomOptionId
  ) => void;
  onClose: () => void;
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  hero,
  saveData,
  feedback,
  onUnlockOrEquip,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizeTab>('armor');
  const [slashBurstUntil, setSlashBurstUntil] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const customState =
    saveData.customizations[hero.id] ?? getEmptyHeroCustomState();
  const equippedWeapon = getLegendaryWeapon(saveData.equippedWeapon);
  const options = getCustomOptionsByTab(activeTab);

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
      const w = 320;
      const h = 250;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, hero.bgTop);
      bg.addColorStop(0.82, hero.bgBottom);
      bg.addColorStop(1, '#06060b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ground pedestal silhouette
      ctx.fillStyle = '#07070d';
      ctx.fillRect(0, h - 38, w, 38);
      ctx.strokeStyle = `${hero.color}66`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h - 38);
      ctx.lineTo(w, h - 38);
      ctx.stroke();

      const slashing = now < slashBurstUntil;
      const atkProgress = slashing ? ((slashBurstUntil - now) % 280) / 280 : 0;

      ctx.save();
      const anchorX = w * 0.5;
      const anchorY = h - 38;
      ctx.translate(anchorX, anchorY);
      ctx.scale(2.15, 2.15);
      ctx.translate(-anchorX, -anchorY);

      drawHeroSilhouette(
        ctx,
        anchorX,
        anchorY,
        1,
        hero.color,
        1,
        t * 2.8,
        t,
        slashing ? 1 - atkProgress : 0,
        slashing,
        hero.weapon,
        equippedWeapon?.glowColor ?? null,
        customState.equipped
      );
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(renderPreview);
    };

    rafId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(rafId);
  }, [
    customState.equipped,
    equippedWeapon?.glowColor,
    hero,
    slashBurstUntil,
  ]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
      <div
        className="w-full max-w-4xl rounded-xl border bg-[#0c0c14] p-5 sm:p-6"
        style={{ borderColor: `${hero.color}66` }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
          <div>
            <h2
              className="font-display text-2xl font-extrabold"
              style={{ color: hero.color }}
            >
              {hero.name} · Customize
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Unlock looks with banked gold · Saved per hero
            </p>
          </div>
          <div className="font-mono-tabular text-sm font-bold text-amber-300">
            Bank {saveData.bank}g
          </div>
        </div>

        {/* Body: Large Preview + 4 Tabs & 4 Options */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-5 items-stretch">
          {/* Large Animated Preview */}
          <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#08080e] p-3">
            <canvas
              ref={canvasRef}
              className="w-full h-[230px] sm:h-[250px] rounded-lg block"
              aria-label={`${hero.name} live appearance preview`}
            />
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <div className="text-zinc-400 truncate">
                {CUSTOMIZE_TABS.map((tab) => {
                  const opt = getCustomOptionDef(customState.equipped[tab.id]);
                  return `${tab.label}: ${opt ? opt.name : 'Default'}`;
                }).join(' · ')}
              </div>
              <button
                type="button"
                onClick={() => setSlashBurstUntil(performance.now() + 560)}
                className="shrink-0 rounded-md border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Preview Slash
              </button>
            </div>
          </div>

          {/* 4 Tabs + 4 Options */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="inline-flex flex-wrap rounded-lg border border-white/15 bg-black/60 p-1 gap-1">
                {CUSTOMIZE_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-zinc-950 font-bold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                      style={active ? { backgroundColor: hero.color } : undefined}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {options.map((opt) => {
                  const unlocked = customState.unlocked.includes(opt.id);
                  const equipped = customState.equipped[opt.category] === opt.id;
                  const affordable = saveData.bank >= opt.cost;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUnlockOrEquip(hero.id, opt.category, opt.id)
                      }
                      className="flex flex-col justify-between rounded-xl border bg-[#12121c] p-3.5 text-left transition-colors hover:bg-[#191928] cursor-pointer"
                      style={{
                        borderColor: equipped
                          ? hero.color
                          : unlocked
                          ? `${opt.swatchColor}66`
                          : 'rgba(255,255,255,0.14)',
                        boxShadow: equipped ? `0 0 18px ${hero.color}33` : 'none',
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-base font-bold truncate"
                            style={{ color: opt.swatchColor }}
                          >
                            {opt.name}
                          </span>
                          <span
                            className="h-3 w-3 rounded-full shrink-0 border border-white/25"
                            style={{
                              backgroundColor: opt.bodyTint ?? opt.swatchColor,
                              boxShadow: `0 0 8px ${opt.swatchColor}`,
                            }}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                          {opt.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-xs font-semibold">
                        <span className="text-zinc-400">
                          {equipped
                            ? 'Active'
                            : unlocked
                            ? 'Owned'
                            : `${opt.cost}g`}
                        </span>
                        <span
                          className="font-mono-tabular"
                          style={{
                            color: equipped
                              ? hero.color
                              : unlocked
                              ? '#a7f3d0'
                              : affordable
                              ? '#fcd34d'
                              : '#71717a',
                          }}
                        >
                          {equipped
                            ? 'Equipped (Unequip)'
                            : unlocked
                            ? 'Equip'
                            : `Unlock ${opt.cost}g`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/70">
              <span className="text-xs font-medium text-amber-300">
                {feedback ?? ''}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-6 py-2 text-xs sm:text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: hero.color }}
              >
                ◀ Back
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
