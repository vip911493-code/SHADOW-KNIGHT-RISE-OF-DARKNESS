import React, { useEffect, useRef, useState } from 'react';
import {
  CHEST_RARITY_STYLES,
  ChestRewardCard,
  ChestRewardRoll,
} from '../game/chest';

interface TreasureChestModalProps {
  chest: ChestRewardRoll;
  heroColor: string;
  bankTotal: number;
  gemsTotal: number;
  chestFeedback: string | null;
  onOpenChest: () => void;
  onProceed: (action: 'continue' | 'replay' | 'menu') => void;
}

type ChestPhase = 'closed' | 'shaking' | 'opened';

interface ChestParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const CardIcon: React.FC<{ card: ChestRewardCard }> = ({ card }) => {
  if (card.kind === 'gold') {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12" fill="#f59e0b" fillOpacity="0.22" stroke="#fbbf24" strokeWidth="2.2" />
        <circle cx="16" cy="16" r="7.5" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 2" />
        <path d="M16 10.5V21.5M13.2 13.5H17.5C18.6 13.5 19.2 14.1 19.2 14.9C19.2 15.7 18.6 16.2 17.5 16.2H14.5C13.4 16.2 12.8 16.8 12.8 17.6C12.8 18.4 13.4 19 14.5 19H18.8" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (card.kind === 'gems') {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <polygon points="16,4 27,12 22,27 10,27 5,12" fill="#22d3ee" fillOpacity="0.22" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" />
        <polyline points="5,12 16,15 27,12" stroke="#a5f3fc" strokeWidth="1.5" strokeLinejoin="round" />
        <polyline points="16,4 16,15 16,27" stroke="#a5f3fc" strokeWidth="1.5" />
      </svg>
    );
  }
  if (card.itemKind === 'skin') {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M10 8L16 5L22 8L26 13L22 16V26H10V16L6 13L10 8Z" fill={card.accentColor} fillOpacity="0.24" stroke={card.accentColor} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="16" cy="14" r="2.5" fill={card.accentColor} />
      </svg>
    );
  }
  if (card.itemKind === 'aura') {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="11" stroke={card.accentColor} strokeWidth="2" strokeDasharray="4 3" />
        <path d="M16 7L18.5 13.5L25 16L18.5 18.5L16 25L13.5 18.5L7 16L13.5 13.5L16 7Z" fill={card.accentColor} fillOpacity="0.28" stroke={card.accentColor} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M24 6L26 8L14 20L12 18L24 6Z" fill={card.accentColor} fillOpacity="0.28" stroke={card.accentColor} strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 17L15 23M7 25L11 21" stroke={card.accentColor} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export const TreasureChestModal: React.FC<TreasureChestModalProps> = ({
  chest,
  heroColor,
  bankTotal,
  gemsTotal,
  chestFeedback,
  onOpenChest,
  onProceed,
}) => {
  const style = CHEST_RARITY_STYLES[chest.rarity];
  const [phase, setPhase] = useState<ChestPhase>('closed');
  const [cardsReady, setCardsReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<ChestPhase>('closed');
  const phaseStartRef = useRef<number>(performance.now());
  const burstFlashRef = useRef<number>(0);
  const particlesRef = useRef<ChestParticle[]>([]);
  const openedTriggeredRef = useRef(false);

  useEffect(() => {
    phaseRef.current = 'closed';
    phaseStartRef.current = performance.now();
    burstFlashRef.current = 0;
    particlesRef.current = [];
    openedTriggeredRef.current = false;
    setPhase('closed');
    setCardsReady(false);
  }, [chest]);

  const handleTapToOpen = () => {
    if (phaseRef.current !== 'closed') return;
    phaseRef.current = 'shaking';
    phaseStartRef.current = performance.now();
    setPhase('shaking');
  };

  // Trigger burst + claim rewards after shake crescendo
  useEffect(() => {
    if (phase !== 'shaking') return;

    const timer = window.setTimeout(() => {
      phaseRef.current = 'opened';
      phaseStartRef.current = performance.now();
      burstFlashRef.current = 1;
      setPhase('opened');

      // Spawn burst particles around chest center
      const parts: ChestParticle[] = [];
      for (let i = 0; i < 68; i++) {
        const ang = (Math.PI * 2 * i) / 68 + (Math.random() - 0.5) * 0.25;
        const speed = 90 + Math.random() * 240;
        parts.push({
          x: 150,
          y: 102,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 65,
          size: 2.2 + Math.random() * 4.2,
          life: 0.7 + Math.random() * 0.65,
          maxLife: 1.25,
          color:
            style.particleColors[
              Math.floor(Math.random() * style.particleColors.length)
            ],
        });
      }
      particlesRef.current = parts;

      if (!openedTriggeredRef.current) {
        openedTriggeredRef.current = true;
        onOpenChest();
      }
    }, 620);

    return () => window.clearTimeout(timer);
  }, [onOpenChest, phase, style.particleColors]);

  useEffect(() => {
    if (phase !== 'opened') return;
    const totalRevealMs = 240 + chest.cards.length * 220;
    const timer = window.setTimeout(() => setCardsReady(true), totalRevealMs);
    return () => window.clearTimeout(timer);
  }, [chest.cards.length, phase]);

  // Animated Treasure Chest Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let prevNow = performance.now();

    const drawChest = (now: number) => {
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      const elapsedSec = (now - phaseStartRef.current) / 1000;
      const curPhase = phaseRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 300;
      const h = 176;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Ambient rarity radial glow
      const glowRadius =
        curPhase === 'opened'
          ? 86 + Math.sin(elapsedSec * 4) * 6
          : curPhase === 'shaking'
          ? 64 + elapsedSec * 52
          : 58 + Math.sin(elapsedSec * 2.5) * 6;
      const aura = ctx.createRadialGradient(w * 0.5, 102, 8, w * 0.5, 102, glowRadius);
      aura.addColorStop(0, style.glowColor);
      aura.addColorStop(0.6, `${style.color}22`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Light rays when shaking (building up) or opened
      if (curPhase === 'shaking' || curPhase === 'opened') {
        const rayAlpha =
          curPhase === 'shaking'
            ? Math.min(0.75, elapsedSec * 1.15)
            : Math.max(0.28, 0.72 - elapsedSec * 0.15);
        ctx.save();
        ctx.translate(w * 0.5, 98);
        ctx.rotate(elapsedSec * 0.45);
        ctx.globalAlpha = rayAlpha;
        ctx.fillStyle = style.trimColor;
        for (let i = 0; i < 8; i++) {
          ctx.rotate((Math.PI * 2) / 8);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-10, -88);
          ctx.lineTo(10, -88);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 146, 56, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chest transform (bob when closed, shake violently when shaking, spring open when opened)
      let shakeX = 0;
      let shakeY = 0;
      let tilt = 0;
      if (curPhase === 'closed') {
        shakeY = Math.sin(elapsedSec * 3) * 2.5;
      } else if (curPhase === 'shaking') {
        const intensity = 2.5 + elapsedSec * 14;
        shakeX = Math.sin(elapsedSec * 62) * intensity;
        shakeY = Math.cos(elapsedSec * 51) * (intensity * 0.45);
        tilt = Math.sin(elapsedSec * 46) * 0.085;
      } else {
        const pop = Math.max(0, 1 - elapsedSec * 4);
        shakeY = -pop * 10;
      }

      ctx.save();
      ctx.translate(w * 0.5 + shakeX, 114 + shakeY);
      ctx.rotate(tilt);

      // Chest base
      const bw = 98;
      const bh = 50;
      ctx.fillStyle = '#14141f';
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = style.color;
      ctx.shadowBlur = curPhase === 'closed' ? 10 : 22;

      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -6, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      // Vertical reinforcement straps
      ctx.shadowBlur = 0;
      ctx.fillStyle = style.trimColor;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(-30, -5, 7, bh - 2);
      ctx.fillRect(23, -5, 7, bh - 2);
      ctx.globalAlpha = 1;

      if (curPhase === 'opened') {
        // Radiant interior treasure glow
        const inner = ctx.createLinearGradient(0, -26, 0, 10);
        inner.addColorStop(0, '#ffffff');
        inner.addColorStop(0.55, style.trimColor);
        inner.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = inner;
        ctx.fillRect(-bw * 0.44, -18, bw * 0.88, 22);

        // Lid flipped open backwards
        ctx.save();
        ctx.translate(0, -10);
        ctx.scale(1, 0.58);
        ctx.fillStyle = '#1c1c2b';
        ctx.strokeStyle = style.color;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.52, -48, bw * 1.04, 34, [14, 14, 4, 4]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // Closed arched lid
        ctx.fillStyle = '#1b1b29';
        ctx.strokeStyle = style.color;
        ctx.lineWidth = 2.8;
        ctx.shadowColor = style.color;
        ctx.shadowBlur = curPhase === 'shaking' ? 20 : 10;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.52, -34, bw * 1.04, 30, [16, 16, 4, 4]);
        ctx.fill();
        ctx.stroke();

        // Lid straps
        ctx.shadowBlur = 0;
        ctx.fillStyle = style.trimColor;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-30, -33, 7, 28);
        ctx.fillRect(23, -33, 7, 28);
        ctx.globalAlpha = 1;

        // Center glowing lock clasp
        ctx.fillStyle = '#09090f';
        ctx.strokeStyle = style.trimColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-10, -13, 20, 20, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = style.color;
        ctx.shadowColor = style.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, -3, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Particle burst simulation
      const nextParticles: ChestParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.life -= dt;
        if (pt.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          nextParticles.push(pt);
        }
      }
      particlesRef.current = nextParticles;

      // Ambient rising sparkles while closed/shaking
      if (curPhase !== 'opened' && Math.random() < (curPhase === 'shaking' ? 0.65 : 0.22)) {
        particlesRef.current.push({
          x: w * 0.5 + (Math.random() - 0.5) * 90,
          y: 120 + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 26,
          vy: -45 - Math.random() * 60,
          size: 1.6 + Math.random() * 2.2,
          life: 0.65,
          maxLife: 0.65,
          color: style.trimColor,
        });
      }

      // Bright burst flash overlay
      if (burstFlashRef.current > 0.01) {
        ctx.save();
        ctx.globalAlpha = burstFlashRef.current * 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        burstFlashRef.current = Math.max(0, burstFlashRef.current - dt * 2.8);
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawChest);
    };

    rafId = requestAnimationFrame(drawChest);
    return () => cancelAnimationFrame(rafId);
  }, [style]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
      <div
        className="w-full max-w-xl rounded-2xl border bg-[#0b0a12]/95 p-5 sm:p-6 shadow-2xl"
        style={{
          borderColor: `${style.color}77`,
          boxShadow: `0 0 46px ${style.glowColor}`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em]" style={{ color: style.color }}>
              STAGE {chest.stage} REWARD · {style.tierText}
            </div>
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-extrabold text-zinc-100">
              {style.label}
            </h2>
          </div>

          <div className="flex items-center gap-3 font-mono-tabular text-xs font-bold">
            <span className="text-amber-300">{bankTotal}g</span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <span className="text-cyan-300">{gemsTotal} Gems</span>
          </div>
        </div>

        {/* Interactive Chest Stage */}
        <div className="mt-4 flex flex-col items-center">
          <button
            type="button"
            onClick={handleTapToOpen}
            disabled={phase !== 'closed'}
            aria-label={phase === 'closed' ? `Tap to open ${style.label}` : style.label}
            className={`group relative rounded-xl border border-white/10 bg-[#07060b] px-4 py-1 transition-transform ${
              phase === 'closed'
                ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
                : 'cursor-default'
            }`}
          >
            <canvas ref={canvasRef} className="block w-[280px] h-[164px] sm:w-[300px] sm:h-[176px]" />
          </button>

          {phase === 'closed' && (
            <button
              type="button"
              onClick={handleTapToOpen}
              className="mt-3 rounded-lg px-7 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: style.color,
                boxShadow: `0 0 22px ${style.glowColor}`,
              }}
            >
              Tap to open
            </button>
          )}

          {phase === 'shaking' && (
            <div
              className="mt-3 py-2 text-sm font-bold tracking-wide"
              style={{ color: style.trimColor }}
            >
              Unlocking {style.tierText.toLowerCase()} chest...
            </div>
          )}
        </div>

        {/* Reward Cards Flying Out */}
        {phase === 'opened' && (
          <div className="mt-4">
            <div
              className={`grid gap-3 ${
                chest.cards.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {chest.cards.map((card, idx) => (
                <div
                  key={card.id}
                  className="flex flex-col items-center justify-between rounded-xl border bg-[#12111d] p-4 text-center animate-[chestCardFlyOut_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
                  style={{
                    animationDelay: `${idx * 220}ms`,
                    borderColor: `${card.accentColor}77`,
                    boxShadow: `0 0 18px ${card.accentColor}26`,
                  }}
                >
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-black/40">
                    <CardIcon card={card} />
                  </div>
                  <div
                    className="font-display text-base font-extrabold leading-tight"
                    style={{ color: card.accentColor }}
                  >
                    {card.title}
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-300 leading-snug">
                    {card.subtitle}
                  </div>
                </div>
              ))}
            </div>

            {chestFeedback && (
              <div className="mt-3 text-center text-xs font-medium text-amber-300">
                {chestFeedback}
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              {chest.isFinalStage ? (
                <>
                  <button
                    type="button"
                    disabled={!cardsReady}
                    onClick={() => onProceed('replay')}
                    className={`flex-1 rounded-lg px-5 py-2.5 text-sm font-extrabold text-zinc-950 transition-all whitespace-nowrap ${
                      cardsReady
                        ? 'opacity-100 hover:brightness-110 cursor-pointer'
                        : 'opacity-50 cursor-wait'
                    }`}
                    style={{ backgroundColor: heroColor }}
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    disabled={!cardsReady}
                    onClick={() => onProceed('menu')}
                    className={`rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap ${
                      cardsReady ? 'cursor-pointer' : 'opacity-50 cursor-wait'
                    }`}
                  >
                    Main Menu
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!cardsReady}
                    onClick={() => onProceed('continue')}
                    className={`flex-1 rounded-lg px-5 py-2.5 text-sm font-extrabold text-zinc-950 transition-all whitespace-nowrap ${
                      cardsReady
                        ? 'opacity-100 hover:brightness-110 cursor-pointer'
                        : 'opacity-50 cursor-wait'
                    }`}
                    style={{ backgroundColor: heroColor }}
                  >
                    Continue
                  </button>
                  <button
                    type="button"
                    disabled={!cardsReady}
                    onClick={() => onProceed('menu')}
                    className={`rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap ${
                      cardsReady ? 'cursor-pointer' : 'opacity-50 cursor-wait'
                    }`}
                  >
                    Main Menu
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
