import React from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import {
  SKILL_BRANCHES,
  SKILL_RESET_COST,
  SkillNodeId,
  canUnlockSkillNode,
  getEmptySkillTreeState,
  getSkillTreeBonus,
} from '../game/skillTree';
import { HeroDef, SaveData } from '../game/types';

interface SkillTreeModalProps {
  hero: HeroDef;
  saveData: SaveData;
  feedback: string | null;
  onUnlockNode: (heroId: string, nodeId: SkillNodeId) => void;
  onResetTree: (heroId: string) => void;
  onClose: () => void;
}

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  hero,
  saveData,
  feedback,
  onUnlockNode,
  onResetTree,
  onClose,
}) => {
  const treeState = saveData.skillTrees[hero.id] ?? getEmptySkillTreeState();
  const bonus = getSkillTreeBonus(treeState);
  const canReset = treeState.unlocked.length > 0 && saveData.bank >= SKILL_RESET_COST;

  const activeEffects: string[] = [];
  if (bonus.dmgPct > 0) activeEffects.push(`DMG +${bonus.dmgPct}%`);
  if (bonus.critChancePct > 0) activeEffects.push(`CRIT +${bonus.critChancePct}%`);
  if (bonus.critDmgPct > 0) activeEffects.push(`CRIT DMG +${bonus.critDmgPct}%`);
  if (bonus.skillDmgPct > 0) activeEffects.push(`SKILL +${bonus.skillDmgPct}%`);
  if (bonus.maxHpPct > 0) activeEffects.push(`HP +${bonus.maxHpPct}%`);
  if (bonus.dmgReductionPct > 0) activeEffects.push(`DEF +${bonus.dmgReductionPct}%`);
  if (bonus.lifestealPct > 0) activeEffects.push(`LIFESTEAL ${bonus.lifestealPct}%`);
  if (bonus.reviveOnce) activeEffects.push('REVIVE 50%');
  if (bonus.cooldownPct > 0) activeEffects.push(`CD -${bonus.cooldownPct}%`);
  if (bonus.moveSpeedPct > 0) activeEffects.push(`SPD +${bonus.moveSpeedPct}%`);
  if (bonus.goldGainPct > 0) activeEffects.push(`GOLD +${bonus.goldGainPct}%`);
  if (bonus.rageGainPct > 0) activeEffects.push(`RAGE +${bonus.rageGainPct}%`);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-3 sm:p-4 overflow-y-auto">
      <div
        className="w-full max-w-4xl rounded-xl border bg-[#0c0c14] p-4 sm:p-6 my-auto"
        style={{
          borderColor: `${hero.color}77`,
          boxShadow: `0 0 32px ${hero.color}22`,
        }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2
                className="font-display text-xl sm:text-2xl font-extrabold"
                style={{ color: hero.color }}
              >
                {hero.name} · Skill Tree
              </h2>
              <span
                className="rounded-md border px-2 py-0.5 font-mono-tabular text-xs font-bold"
                style={{
                  borderColor: treeState.points > 0 ? hero.color : 'rgba(255,255,255,0.16)',
                  color: treeState.points > 0 ? hero.color : '#a1a1aa',
                  backgroundColor: treeState.points > 0 ? `${hero.color}1c` : 'rgba(0,0,0,0.4)',
                  boxShadow: treeState.points > 0 ? `0 0 12px ${hero.color}44` : 'none',
                }}
              >
                {treeState.points} SP
              </span>
            </div>
            <div className="mt-1 font-mono-tabular text-[11px] text-zinc-400">
              {activeEffects.length > 0
                ? activeEffects.join(' · ')
                : 'Clear stages with this hero to earn +1 Skill Point per stage cleared'}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-tabular">
            <span className="text-zinc-400">{treeState.unlocked.length}/12 Unlocked</span>
            <span className="font-bold text-amber-300">Bank: {saveData.bank}g</span>
          </div>
        </div>

        {/* 3 Branches x 4 Nodes with Glowing Lines */}
        <div className="mt-4 flex flex-col gap-3.5">
          {SKILL_BRANCHES.map((branch) => {
            const branchUnlockedCount = branch.nodes.filter((n) =>
              treeState.unlocked.includes(n.id)
            ).length;

            return (
              <div
                key={branch.id}
                className="rounded-xl border border-white/10 bg-[#10101b] p-3 sm:p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-display text-sm font-bold text-zinc-100">
                    {branch.icon} {branch.label}
                  </span>
                  <span className="font-mono-tabular text-zinc-400">
                    {branchUnlockedCount}/4
                  </span>
                </div>

                <div className="flex items-stretch gap-1 sm:gap-2">
                  {branch.nodes.map((node, nodeIdx) => {
                    const isUnlocked = treeState.unlocked.includes(node.id);
                    const isPrereqMet = canUnlockSkillNode(treeState.unlocked, node.id);
                    const isAvailable = isPrereqMet && treeState.points > 0;
                    const prevUnlocked =
                      nodeIdx > 0 && treeState.unlocked.includes(branch.nodes[nodeIdx - 1].id);

                    return (
                      <React.Fragment key={node.id}>
                        {nodeIdx > 0 && (
                          <div className="flex items-center w-3 sm:w-6 shrink-0" aria-hidden="true">
                            <div
                              className="h-1 w-full rounded-full transition-all duration-200"
                              style={{
                                backgroundColor: isUnlocked
                                  ? hero.color
                                  : prevUnlocked
                                  ? `${hero.color}66`
                                  : '#27272a',
                                boxShadow: isUnlocked
                                  ? `0 0 12px ${hero.color}, 0 0 4px #ffffff`
                                  : prevUnlocked
                                  ? `0 0 6px ${hero.color}44`
                                  : 'none',
                              }}
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onUnlockNode(hero.id, node.id)}
                          className={`relative flex-1 min-w-0 rounded-lg border p-2 sm:p-2.5 text-left transition-all duration-150 cursor-pointer ${
                            isUnlocked
                              ? ''
                              : isAvailable
                              ? 'hover:-translate-y-0.5'
                              : 'opacity-45 hover:opacity-60'
                          }`}
                          style={{
                            borderColor: isUnlocked
                              ? hero.color
                              : isAvailable
                              ? `${hero.color}88`
                              : 'rgba(255,255,255,0.12)',
                            backgroundColor: isUnlocked
                              ? `${hero.color}1e`
                              : isAvailable
                              ? '#161626'
                              : '#090910',
                            boxShadow: isUnlocked
                              ? `0 0 18px ${hero.color}55, inset 0 0 10px ${hero.color}22`
                              : isAvailable
                              ? `0 0 10px ${hero.color}26`
                              : 'none',
                          }}
                          title={node.description}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="text-sm sm:text-base leading-none"
                              style={{
                                color: isUnlocked
                                  ? hero.color
                                  : isAvailable
                                  ? '#e4e4e7'
                                  : '#71717a',
                                textShadow: isUnlocked ? `0 0 8px ${hero.color}` : 'none',
                              }}
                            >
                              {node.icon}
                            </span>
                            {isUnlocked ? (
                              <span
                                className="font-mono-tabular text-[10px] font-bold"
                                style={{ color: hero.color }}
                              >
                                ACTIVE
                              </span>
                            ) : isPrereqMet ? (
                              <span
                                className={`font-mono-tabular text-[10px] font-semibold ${
                                  treeState.points > 0 ? 'text-amber-300' : 'text-zinc-400'
                                }`}
                              >
                                1 SP
                              </span>
                            ) : (
                              <Lock className="h-3 w-3 text-zinc-500" aria-hidden="true" />
                            )}
                          </div>

                          <div
                            className="mt-1.5 text-[11px] sm:text-xs font-bold truncate"
                            style={{
                              color: isUnlocked ? '#ffffff' : isPrereqMet ? '#e4e4e7' : '#71717a',
                            }}
                          >
                            {node.name}
                          </div>
                          <div
                            className="mt-0.5 font-mono-tabular text-[10px] sm:text-[11px] font-semibold truncate"
                            style={{
                              color: isUnlocked
                                ? hero.color
                                : isAvailable
                                ? '#d4d4d8'
                                : '#71717a',
                            }}
                          >
                            {node.effectLabel}
                          </div>
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
          <span className="text-xs font-medium text-amber-300 min-h-[1rem]">
            {feedback ?? ''}
          </span>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => onResetTree(hero.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                canReset
                  ? 'border-red-400/70 bg-[#2c1520] text-red-200 hover:border-red-300 hover:bg-[#3b1a2a]'
                  : 'border-zinc-800 bg-zinc-950/70 text-zinc-500 hover:border-zinc-700'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset ({SKILL_RESET_COST}g)</span>
            </button>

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
  );
};
