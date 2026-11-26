import React, { useRef, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { ButtonSizeTier, HudSnapshot, SkillSlot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  rotated?: boolean;
  buttonSize?: ButtonSizeTier;
  onToggleMute: () => void;
  onPause: () => void;
  onTriggerSkill: (slot: SkillSlot) => void;
  onTriggerDash: () => void;
  onTriggerUlt: () => void;
  onTouchJoystick: (dx: number, dy: number) => void;
  onTouchJump: (held: boolean, justPressed: boolean) => void;
  onTouchAttack: (held: boolean, justPressed: boolean) => void;
}

export function formatTimeMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  showTouchControls,
  rotated = false,
  buttonSize = 1,
  onToggleMute,
  onPause,
  onTriggerSkill,
  onTriggerDash,
  onTriggerUlt,
  onTouchJoystick,
  onTouchJump,
  onTouchAttack,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ragePct = Math.max(0, Math.min(100, hud.rage));
  const ultActive = hud.ultTimerMs > 0;
  const ultReady = ragePct >= 100 && !ultActive;
  const ultFrac =
    ultActive && hud.ultMaxMs > 0
      ? Math.max(0, Math.min(1, hud.ultTimerMs / hud.ultMaxMs))
      : 0;
  const touchRingR = 25;
  const touchRingCirc = 2 * Math.PI * touchRingR;
  const deskRingR = 14;
  const deskRingCirc = 2 * Math.PI * deskRingR;
  const dashPct =
    hud.dashMaxCdMs > 0
      ? Math.max(0, Math.min(100, (1 - hud.dashCdMs / hud.dashMaxCdMs) * 100))
      : 100;
  const progressPct = hud.bossActive
    ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))
    : Math.max(0, Math.min(100, (hud.kills / hud.targetKills) * 100));
  const touchScale = [0.85, 1, 1.2][buttonSize];

  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginClientRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{
    ox: number | null;
    oy: number | null;
    x: number;
    y: number;
    active: boolean;
  }>({
    ox: null,
    oy: null,
    x: 0,
    y: 0,
    active: false,
  });

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    let localX = e.clientX - rect.left;
    let localY = e.clientY - rect.top;
    if (rotated) {
      localX = e.clientY - rect.top;
      localY = rect.right - e.clientX;
    }
    joyOriginClientRef.current = { x: e.clientX, y: e.clientY };
    setJoyKnob({ ox: localX, oy: localY, x: 0, y: 0, active: true });
    onTouchJoystick(0, 0);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    updateJoyFromClient(e.clientX, e.clientY, true);
  };

  const handleJoyPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    joyPointerIdRef.current = null;
    setJoyKnob({ ox: null, oy: null, x: 0, y: 0, active: false });
    onTouchJoystick(0, 0);
  };

  const updateJoyFromClient = (cx: number, cy: number, active: boolean) => {
    const maxR = 45;
    const rawDx = cx - joyOriginClientRef.current.x;
    const rawDy = cy - joyOriginClientRef.current.y;
    let dx = rotated ? rawDy : rawDx;
    let dy = rotated ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob((prev) => ({ ...prev, x: dx, y: dy, active }));
    onTouchJoystick(dx / maxR, dy / maxR);
  };

  const skillSlots: Array<{ slot: SkillSlot; keyLabel: string }> = [
    { slot: '1', keyLabel: 'U / 1' },
    { slot: '2', keyLabel: 'I / 2' },
    { slot: '3', keyLabel: 'O / 3' },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3.5 sm:p-5">
      <div className="flex flex-col">
        {/* Top Perimeter HUD */}
        <div className="flex items-start justify-between gap-3">
        {/* Top-left Hero Portrait + HP, Rage & Gold */}
        <div className="flex items-center gap-3 bg-[#090910]/85 border border-white/15 rounded-xl px-3 py-2">
          <div className="relative shrink-0">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 bg-[#07070d]"
              style={{ borderColor: hud.heroColor }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="13" r="6" fill="#181826" stroke={hud.heroColor} strokeWidth="1.5" />
                <rect x="12" y="11" width="5" height="2" fill="#ffffff" />
              </svg>
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-zinc-500 bg-zinc-900 font-mono-tabular text-[10px] font-bold text-zinc-100">
              {hud.stage}
            </span>
          </div>

          <div className="flex flex-col gap-1 min-w-[175px] sm:min-w-[215px]">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold text-zinc-100 truncate">
                {hud.heroName}
              </span>
              <span className="font-mono-tabular text-zinc-200">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-sm bg-[#30080c] border border-white/15 overflow-hidden">
              <div
                className="h-full bg-red-500 transition-[width] duration-75"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Rage Bar + Gold */}
            <div className="flex items-center gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 flex-1">
                <span
                  className={ultActive ? 'font-bold animate-pulse' : 'text-zinc-400'}
                  style={ultActive ? { color: hud.heroColor } : undefined}
                >
                  {ultActive ? `${(hud.ultTimerMs / 1000).toFixed(1)}s` : 'Rage'}
                </span>
                <div className="h-1.5 flex-1 rounded-sm bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      ultReady ? 'animate-pulse bg-white' : !ultActive ? 'bg-yellow-400' : ''
                    }`}
                    style={{
                      width: `${ultActive ? ultFrac * 100 : ragePct}%`,
                      backgroundColor: ultActive ? hud.heroColor : undefined,
                      boxShadow:
                        ultActive || ultReady ? `0 0 10px ${hud.heroColor}` : undefined,
                    }}
                  />
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {hud.gold}g
              </span>
            </div>
          </div>
        </div>

        {/* Top-center Wave Progress Bar (when no boss is active) */}
        {!hud.bossActive && (
          <div className="hidden sm:flex flex-col items-center gap-1 bg-[#090910]/85 border border-white/15 rounded-xl px-4 py-2 min-w-[270px] max-w-[360px] flex-1">
            <div className="flex w-full items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-zinc-200 truncate">
                {hud.mode === 'endless'
                  ? `Stage ${hud.stage} ∞`
                  : `Stage ${hud.stage}/${hud.maxStage}`}
                <span className="text-zinc-400 font-normal"> · {hud.mapName}</span>
              </span>
              <span className="font-mono-tabular text-zinc-300 shrink-0">
                Wave {hud.kills}/{hud.targetKills}
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-sm bg-[#2b0909] border border-white/15 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-right Timer, Controls & Hits Callout */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <div className="rounded-lg border border-white/15 bg-[#090910]/85 px-2.5 py-2 font-mono-tabular text-xs font-semibold text-zinc-200">
              {formatTimeMs(hud.elapsedMs)}
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#090910]/85 text-zinc-200 hover:border-white/40 focus-visible:outline-2 focus-visible:outline-white transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#090910]/85 px-3 text-xs font-medium text-zinc-200 hover:border-white/40 focus-visible:outline-2 focus-visible:outline-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>

          {hud.hits > 1 && (
            <div
              className="font-display font-extrabold tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
              style={{
                color: hud.heroColor,
                fontSize: `${Math.min(32, 18 + Math.floor(hud.hits * 0.6))}px`,
              }}
            >
              {hud.hits} HITS
            </div>
          )}
        </div>
      </div>

      {/* Mobile Wave Bar (when no boss is active) */}
      {!hud.bossActive && (
        <div className="sm:hidden mx-auto mt-1.5 flex flex-col items-center gap-1 bg-[#090910]/85 border border-white/15 rounded-lg px-3.5 py-1.5 w-full max-w-xs">
          <div className="flex w-full items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-zinc-200 truncate">
              {hud.mode === 'endless'
                ? `Stage ${hud.stage} ∞`
                : `Stage ${hud.stage}/${hud.maxStage}`}
              <span className="text-zinc-400 font-normal"> · {hud.mapName}</span>
            </span>
            <span className="font-mono-tabular text-zinc-300 shrink-0">
              {hud.kills}/{hud.targetKills}
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-[#2b0909] overflow-hidden">
            <div className="h-full bg-amber-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {/* Big Dedicated Boss HP Bar at Top of Screen */}
      {hud.bossActive && (
        <div
          className={`mx-auto mt-1.5 w-full max-w-2xl rounded-xl border bg-[#090910]/90 px-4 py-2 transition-shadow ${
            hud.bossEnraged
              ? 'border-red-500/80 shadow-[0_0_24px_rgba(239,68,68,0.45)]'
              : hud.bossIsEpic
              ? 'border-amber-400/60 shadow-[0_0_18px_rgba(245,158,11,0.28)]'
              : 'border-red-500/40'
          }`}
        >
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <svg
                width="20"
                height="12"
                viewBox="0 0 24 12"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M12 2L2 0L5 8H9L12 11L15 8H19L22 0L12 2Z"
                  fill="#090910"
                  stroke={hud.bossEnraged ? '#ef4444' : '#f59e0b'}
                  strokeWidth="1.2"
                />
                <rect x="9" y="4" width="2" height="2" fill="#ef4444" />
                <rect x="13" y="4" width="2" height="2" fill="#ef4444" />
              </svg>
              {hud.bossIsEpic && (
                <span className="font-display text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-amber-300 shrink-0">
                  Epic Boss
                </span>
              )}
              <span className="font-display font-extrabold tracking-wide text-white truncate">
                {hud.bossName}
              </span>
              {hud.bossEnraged && (
                <span className="font-display text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-red-400 animate-pulse shrink-0">
                  Enraged
                </span>
              )}
            </div>
            <span className="font-mono-tabular text-xs sm:text-sm font-bold text-zinc-100 shrink-0">
              {hud.bossHp} / {hud.bossMaxHp}
            </span>
          </div>

          <div className="relative mt-1.5 h-3.5 sm:h-4 w-full rounded-sm bg-[#240608] border border-white/15 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${
                hud.bossEnraged
                  ? 'bg-gradient-to-r from-red-700 via-red-500 to-rose-400'
                  : 'bg-gradient-to-r from-red-600 via-red-500 to-amber-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/20" />
            <div
              className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 bg-white/45"
              title="50% Enrage Threshold"
            />
            </div>
          </div>
        )}
      </div>

      {/* Stage / Boss Banner & Loot Toast */}
      <div className="mx-auto my-auto flex flex-col items-center gap-2 text-center">
        {hud.stageBannerTimerMs > 0 && (
          <div>
            <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-wider text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)]">
              {hud.bossActive
                ? `${hud.bossIsEpic ? 'Epic Boss: ' : 'Boss: '}${hud.bossName}`
                : `Stage ${hud.stage} · ${hud.mapName}`}
            </div>
            <div className="mt-1 text-xs sm:text-sm tracking-widest text-zinc-200">
              {hud.bossActive
                ? 'Watch for red dash warnings, ground shockwaves & bursts'
                : `${hud.mapHazard} · Defeat ${hud.targetKills} shadow foes to summon ${hud.bossName}`}
            </div>
          </div>
        )}
        {hud.toastText && (
          <div
            className="rounded-lg border bg-black/75 px-4 py-1.5 text-xs sm:text-sm font-bold tracking-wide"
            style={{
              color: hud.toastColor,
              borderColor: `${hud.toastColor}66`,
            }}
          >
            {hud.toastText}
          </div>
        )}
      </div>

      {/* Bottom Controls: Touch Pad or Desktop Skill Bar */}
      {showTouchControls ? (
        <>
          <div
            ref={joyZoneRef}
            onPointerDown={handleJoyPointerDown}
            onPointerMove={handleJoyPointerMove}
            onPointerUp={handleJoyPointerEnd}
            onPointerCancel={handleJoyPointerEnd}
            className="pointer-events-auto absolute left-0 top-20 bottom-0 w-1/2 touch-none"
          >
            <div
              className="absolute flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/30 bg-black/25 pointer-events-none"
              style={
                joyKnob.active && joyKnob.ox !== null && joyKnob.oy !== null
                  ? {
                      left: `${joyKnob.ox}px`,
                      top: `${joyKnob.oy}px`,
                      transform: 'translate(-50%, -50%)',
                      opacity: 0.85,
                    }
                  : {
                      left: '24px',
                      bottom: '16px',
                      opacity: 0.45,
                    }
              }
            >
              <div
                className="h-10 w-10 rounded-full bg-white/75"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>
          </div>

          <div className="pointer-events-none flex items-end justify-end pb-1">
            <div
              className="pointer-events-auto flex flex-col items-end gap-2.5 origin-bottom-right"
              style={{ transform: `scale(${touchScale})` }}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onTriggerUlt();
                  }}
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 bg-black/70 text-lg font-bold transition-transform ${
                    ultReady ? 'animate-pulse scale-105' : ''
                  }`}
                  style={{
                    borderColor: ultActive
                      ? hud.heroColor
                      : ultReady
                      ? '#ffffff'
                      : 'rgba(255,255,255,0.2)',
                    color: ultReady || ultActive ? '#ffffff' : hud.heroColor,
                    boxShadow: ultReady
                      ? `0 0 18px ${hud.heroColor}, 0 0 8px #ffffff`
                      : ultActive
                      ? `0 0 16px ${hud.heroColor}`
                      : 'none',
                  }}
                >
                  {ultReady && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1.5 rounded-full border-2 animate-ping opacity-60"
                      style={{ borderColor: hud.heroColor }}
                    />
                  )}
                  {ultActive && (
                    <svg
                      viewBox="0 0 56 56"
                      className="pointer-events-none absolute -inset-1.5 h-[56px] w-[56px] -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="28"
                        cy="28"
                        r={touchRingR}
                        fill="none"
                        stroke="rgba(255,255,255,0.18)"
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r={touchRingR}
                        fill="none"
                        stroke={hud.heroColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={touchRingCirc}
                        strokeDashoffset={touchRingCirc * (1 - ultFrac)}
                      />
                    </svg>
                  )}
                  <span>{ultActive ? `${Math.ceil(hud.ultTimerMs / 1000)}s` : '☄'}</span>
                  {!ultReady && !ultActive && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/70 font-mono-tabular text-[10px] text-white">
                      {ragePct}%
                    </span>
                  )}
                </button>
              {skillSlots.map((sk, i) => {
                const cdMs = hud.skillCdsMs[i];
                const ready = cdMs <= 0;
                const skillDef = hud.skills[i];
                return (
                  <button
                    key={sk.slot}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onTriggerSkill(sk.slot);
                    }}
                    className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 bg-black/65 text-lg font-bold"
                    style={{
                      borderColor: ready ? hud.heroColor : 'rgba(255,255,255,0.2)',
                      color: ready ? hud.heroColor : '#71717a',
                    }}
                  >
                    <span>{skillDef.icon}</span>
                    {!ready && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/70 font-mono-tabular text-xs text-white">
                        {Math.ceil(cdMs / 1000)}s
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTriggerDash();
                }}
                className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 bg-black/65 text-base font-bold"
                style={{
                  borderColor: hud.dashCdMs <= 0 ? hud.heroColor : 'rgba(255,255,255,0.2)',
                  color: hud.dashCdMs <= 0 ? hud.heroColor : '#71717a',
                }}
              >
                »
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchJump(true, true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onTouchJump(false, false);
                }}
                onPointerLeave={() => onTouchJump(false, false)}
                onPointerCancel={() => onTouchJump(false, false)}
                className="flex h-13 w-13 items-center justify-center rounded-full border-2 bg-black/65 text-lg font-bold"
                style={{ borderColor: hud.heroColor, color: hud.heroColor }}
              >
                ▲
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchAttack(true, true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onTouchAttack(false, false);
                }}
                onPointerLeave={() => onTouchAttack(false, false)}
                onPointerCancel={() => onTouchAttack(false, false)}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 bg-black/75 text-2xl font-bold"
                style={{ borderColor: hud.heroColor, color: hud.heroColor }}
              >
                ⚔
              </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Desktop Skill, Dash & Ultimate Bar */
        <div className="pointer-events-auto mx-auto flex items-center gap-2 rounded-xl border border-white/15 bg-[#090910]/85 px-3 py-2">
          {skillSlots.map((sk, i) => {
            const cdMs = hud.skillCdsMs[i];
            const ready = cdMs <= 0;
            const skillDef = hud.skills[i];
            return (
              <button
                key={sk.slot}
                type="button"
                onClick={() => onTriggerSkill(sk.slot)}
                className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer"
                style={{
                  borderColor: ready ? `${hud.heroColor}88` : 'rgba(255,255,255,0.12)',
                  backgroundColor: ready ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.4)',
                }}
              >
                <span style={{ color: ready ? hud.heroColor : '#71717a' }}>{skillDef.icon}</span>
                <div className="flex flex-col text-left">
                  <span className={ready ? 'font-medium text-zinc-100' : 'text-zinc-500'}>
                    {skillDef.name}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-zinc-400">
                    {ready ? sk.keyLabel : `${(cdMs / 1000).toFixed(1)}s`}
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onTriggerDash}
            className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer"
            style={{
              borderColor: hud.dashCdMs <= 0 ? `${hud.heroColor}88` : 'rgba(255,255,255,0.12)',
              backgroundColor: hud.dashCdMs <= 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.4)',
            }}
          >
            <span style={{ color: hud.dashCdMs <= 0 ? hud.heroColor : '#71717a' }}>»</span>
            <div className="flex flex-col text-left">
              <span className={hud.dashCdMs <= 0 ? 'font-medium text-zinc-100' : 'text-zinc-500'}>
                Dash
              </span>
              <span className="font-mono-tabular text-[10px] text-zinc-400">
                {dashPct < 100 ? `${(hud.dashCdMs / 1000).toFixed(1)}s` : 'Shift / L'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onTriggerUlt}
            disabled={!ultReady}
            className={`relative flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-all ${
              ultReady
                ? 'cursor-pointer animate-pulse'
                : ultActive
                ? 'cursor-default'
                : 'cursor-not-allowed opacity-70'
            }`}
            style={{
              borderColor: ultActive
                ? hud.heroColor
                : ultReady
                ? '#ffffff'
                : 'rgba(255,255,255,0.12)',
              backgroundColor:
                ultReady || ultActive ? `${hud.heroColor}33` : 'rgba(0,0,0,0.4)',
              boxShadow: ultReady
                ? `0 0 18px ${hud.heroColor}, 0 0 8px rgba(255,255,255,0.65)`
                : ultActive
                ? `0 0 16px ${hud.heroColor}88`
                : 'none',
            }}
          >
            <div className="relative flex h-8 w-8 items-center justify-center shrink-0">
              {ultActive && (
                <svg
                  viewBox="0 0 34 34"
                  className="absolute inset-0 h-8 w-8 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="17"
                    cy="17"
                    r={deskRingR}
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="17"
                    cy="17"
                    r={deskRingR}
                    fill="none"
                    stroke={hud.heroColor}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeDasharray={deskRingCirc}
                    strokeDashoffset={deskRingCirc * (1 - ultFrac)}
                  />
                </svg>
              )}
              <span
                className="text-sm leading-none"
                style={{
                  color: ultActive ? hud.heroColor : ultReady ? '#ffffff' : '#71717a',
                }}
              >
                ☄
              </span>
            </div>
            <div className="flex flex-col text-left">
              <span
                className={
                  ultReady || ultActive ? 'font-bold text-white' : 'text-zinc-500'
                }
              >
                {ultActive ? 'Awakened' : 'Ultimate'}
              </span>
              <span
                className="font-mono-tabular text-[10px]"
                style={{ color: ultActive ? hud.heroColor : '#d4d4d8' }}
              >
                {ultActive
                  ? `${(hud.ultTimerMs / 1000).toFixed(1)}s`
                  : ultReady
                  ? 'Press M'
                  : `${ragePct}%`}
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
