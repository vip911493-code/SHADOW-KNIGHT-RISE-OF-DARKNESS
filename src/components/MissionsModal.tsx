import React, { useEffect, useState } from 'react';
import {
  countClaimableMissions,
  formatCountdownMs,
  getMsUntilMidnightLocal,
  getMsUntilNextWeeklyResetLocal,
} from '../game/missions';
import { SaveData } from '../game/types';

interface MissionsModalProps {
  heroColor: string;
  saveData: SaveData;
  feedback: string | null;
  onClaimMission: (tab: 'daily' | 'weekly', missionId: string) => void;
  onCheckReset: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  heroColor,
  saveData,
  feedback,
  onClaimMission,
  onCheckReset,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly'>('daily');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    onCheckReset();
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      onCheckReset();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onCheckReset]);

  const nowDate = new Date(nowMs);
  const dailyCountdown = formatCountdownMs(getMsUntilMidnightLocal(nowDate));
  const weeklyCountdown = formatCountdownMs(getMsUntilNextWeeklyResetLocal(nowDate));

  const claimable = countClaimableMissions(saveData.missions);
  const missions =
    activeTab === 'daily' ? saveData.missions.daily : saveData.missions.weekly;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
      <div
        className="w-full max-w-2xl rounded-xl border bg-[#0c0c14] p-5 sm:p-6"
        style={{ borderColor: `${heroColor}66` }}
      >
        {/* Header with Midnight Countdown & Balances */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-zinc-100">
              Missions
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>
                Daily reset in{' '}
                <span className="font-mono-tabular font-semibold text-zinc-100">
                  {dailyCountdown}
                </span>
              </span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span>
                Weekly reset in{' '}
                <span className="font-mono-tabular font-semibold text-zinc-200">
                  {weeklyCountdown}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono-tabular text-sm font-bold">
            <span className="text-amber-300">Bank {saveData.bank}g</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span className="text-cyan-300">Gems {saveData.gems}</span>
          </div>
        </div>

        {/* Daily / Weekly Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-white/15 bg-black/60 p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('daily')}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'daily'
                  ? 'text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              style={activeTab === 'daily' ? { backgroundColor: heroColor } : undefined}
            >
              Daily ({saveData.missions.daily.length})
              {claimable.daily > 0 ? ` · ${claimable.daily} Ready` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('weekly')}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'weekly'
                  ? 'text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              style={activeTab === 'weekly' ? { backgroundColor: heroColor } : undefined}
            >
              Weekly ({saveData.missions.weekly.length})
              {claimable.weekly > 0 ? ` · ${claimable.weekly} Ready` : ''}
            </button>
          </div>

          <span className="text-xs text-zinc-400">
            {activeTab === 'daily'
              ? '3 random objectives · Reset at midnight'
              : '2 weekly objectives · Larger rewards'}
          </span>
        </div>

        {/* Mission List */}
        <div className="mt-4 flex flex-col gap-3">
          {missions.map((mission) => {
            const pct = Math.max(
              0,
              Math.min(100, (mission.progress / mission.target) * 100)
            );
            const complete = mission.progress >= mission.target;
            const ready = complete && !mission.claimed;
            const rewardColor =
              mission.rewardType === 'gold' ? '#fcd34d' : '#67e8f9';
            const rewardLabel =
              mission.rewardType === 'gold'
                ? `+${mission.rewardAmount} Gold`
                : `+${mission.rewardAmount} Gems`;

            return (
              <div
                key={mission.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border bg-[#12121c] p-4 transition-colors"
                style={{
                  borderColor: ready
                    ? heroColor
                    : mission.claimed
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(255,255,255,0.14)',
                  boxShadow: ready ? `0 0 18px ${heroColor}28` : 'none',
                  opacity: mission.claimed ? 0.7 : 1,
                }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-base font-bold text-zinc-100 truncate">
                      {mission.title}
                    </span>
                    <span
                      className="font-mono-tabular text-xs font-bold shrink-0"
                      style={{ color: rewardColor }}
                    >
                      {rewardLabel}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-zinc-400">
                    {mission.description}
                  </p>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2 flex-1 rounded-sm bg-black/70 border border-white/10 overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-150"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: complete ? '#34d399' : heroColor,
                        }}
                      />
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-zinc-200 shrink-0">
                      {mission.progress}/{mission.target}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onClaimMission(activeTab, mission.id)}
                  disabled={!ready}
                  className={`shrink-0 rounded-lg px-5 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                    ready
                      ? 'text-zinc-950 hover:opacity-90 cursor-pointer'
                      : mission.claimed
                      ? 'border border-emerald-500/30 bg-emerald-950/40 text-emerald-300 cursor-default'
                      : 'border border-white/10 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                  }`}
                  style={
                    ready
                      ? {
                          backgroundColor: heroColor,
                          boxShadow: `0 0 14px ${heroColor}55`,
                        }
                      : undefined
                  }
                >
                  {mission.claimed ? 'Claimed' : ready ? 'Claim' : 'In Progress'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer Feedback + Back */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-amber-300">
            {feedback ?? ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-6 py-2 text-xs sm:text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: heroColor }}
          >
            ◀ Back
          </button>
        </div>
      </div>
    </div>
  );
};
