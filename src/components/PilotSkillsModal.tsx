import React from 'react';
import { 
  PilotProfile, 
  SKILL_DEFINITIONS, 
  PilotSkills, 
  savePilotProfile 
} from '../data/skills';
import { soundEngine } from '../services/soundEngine';
import { PorcoAvatar } from './PorcoAvatar';
import { 
  X, 
  Zap, 
  Shield, 
  Wind, 
  Coins, 
  RotateCw, 
  Sparkles, 
  ChevronUp, 
  Flame, 
  Award 
} from 'lucide-react';

interface PilotSkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PilotProfile;
  onProfileUpdate: (updated: PilotProfile) => void;
}

export const PilotSkillsModal: React.FC<PilotSkillsModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdate,
}) => {
  if (!isOpen) return null;

  const handleUpgrade = (skillKey: keyof PilotSkills) => {
    if (profile.skillPoints <= 0) return;
    const def = SKILL_DEFINITIONS[skillKey];
    const currentLvl = profile.skills[skillKey];
    if (currentLvl >= def.maxLevel) return;

    const updated: PilotProfile = {
      ...profile,
      skillPoints: profile.skillPoints - 1,
      skills: {
        ...profile.skills,
        [skillKey]: currentLvl + 1,
      },
    };

    soundEngine.playLevelUpSound();
    savePilotProfile(updated);
    onProfileUpdate(updated);
  };

  const getSkillIcon = (iconName: string) => {
    switch (iconName) {
      case 'Zap': return <Zap className="w-5 h-5 text-amber-400" />;
      case 'Shield': return <Shield className="w-5 h-5 text-emerald-400" />;
      case 'Wind': return <Wind className="w-5 h-5 text-sky-400" />;
      case 'Coins': return <Coins className="w-5 h-5 text-yellow-400" />;
      case 'RotateCw': return <RotateCw className="w-5 h-5 text-red-400" />;
      default: return <Sparkles className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 no-game-input animate-fadeIn">
      <div className="relative max-w-xl w-full bg-gradient-to-b from-[#2a170f] via-[#20100a] to-[#140804] border-2 border-[#b84332] rounded-2xl p-6 shadow-2xl text-amber-50 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-amber-900/40">
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="text-xl font-bold font-display text-amber-100 flex items-center gap-2">
                飛行員技能與機體改裝
              </h2>
              <p className="text-xs text-amber-300/70">
                保可洛工房（Piccolo S.P.A.）專屬航太工程升級
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-amber-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level and Skill Points Status Bar */}
        <div className="bg-[#1b0b06]/90 border border-amber-800/50 rounded-xl p-4 my-4 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative p-1 rounded-xl bg-gradient-to-br from-[#4a2215] to-[#1a0a05] border border-amber-400/40 shadow-md">
              <PorcoAvatar size={50} mood="normal" showBadge={false} />
              <span className="absolute -bottom-1 -right-1 bg-red-700 text-white font-mono font-bold text-[9px] px-1.5 py-0.2 rounded-full border border-amber-300">
                Lv.{profile.level}
              </span>
            </div>
            <div>
              <div className="text-xs text-amber-300/70 font-sans-hud">
                飛行經驗值 (EXP)
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-32 md:w-48 h-2 bg-stone-800 rounded-full overflow-hidden border border-stone-700">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, (profile.currentExp / profile.nextLevelExp) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-xs text-amber-200 tabular-nums">
                  {profile.currentExp}/{profile.nextLevelExp}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-amber-300/70 block">可用改裝點數</span>
            <div className="font-mono text-2xl font-black text-amber-300 tabular-nums flex items-center justify-end gap-1">
              <Sparkles className="w-4 h-4 text-yellow-400 animate-pulse" />
              {profile.skillPoints}
            </div>
          </div>
        </div>

        {/* Skills List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3 mb-4">
          {(Object.keys(SKILL_DEFINITIONS) as Array<keyof PilotSkills>).map((skillKey) => {
            const def = SKILL_DEFINITIONS[skillKey];
            const currentLevel = profile.skills[skillKey];
            const isMaxed = currentLevel >= def.maxLevel;
            const canUpgrade = profile.skillPoints > 0 && !isMaxed;

            return (
              <div
                key={skillKey}
                className="bg-[#24120a]/80 border border-amber-900/40 hover:border-amber-700/50 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors"
              >
                {/* Icon & Details */}
                <div className="flex items-start gap-3.5 flex-1">
                  <div className="p-2.5 rounded-xl bg-[#170a05] border border-amber-900/60 shadow-sm mt-0.5">
                    {getSkillIcon(def.icon)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-amber-100 font-display text-sm">
                        {def.name}
                      </span>
                      {/* Level Badges */}
                      <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-stone-900/80 border border-amber-500/30 text-amber-300">
                        Lv.{currentLevel} / {def.maxLevel}
                      </span>
                      {isMaxed && (
                        <span className="text-[10px] font-bold text-emerald-400">
                          MAX
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-200/70 mt-0.5 line-clamp-1">
                      {def.description}
                    </p>
                    <div className="text-[11px] text-amber-300/90 font-sans-hud mt-1 flex items-center gap-1">
                      <Flame className="w-3 h-3 text-red-400 inline" />
                      {def.effectDescription(currentLevel)}
                    </div>
                  </div>
                </div>

                {/* Upgrade Button */}
                <button
                  onClick={() => handleUpgrade(skillKey)}
                  disabled={!canUpgrade}
                  className={`px-3 py-2 rounded-xl text-xs font-bold font-sans-hud flex items-center gap-1 transition-all ${
                    isMaxed
                      ? 'bg-stone-800/60 text-stone-500 cursor-not-allowed border border-stone-700'
                      : canUpgrade
                      ? 'bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white shadow-md hover:scale-105 active:scale-95'
                      : 'bg-stone-800/60 text-stone-400 border border-stone-700/60 cursor-not-allowed opacity-60'
                  }`}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  {isMaxed ? '已至頂級' : '升級'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer tip */}
        <div className="flex items-center justify-between pt-3 border-t border-amber-900/40 text-xs text-amber-300/70">
          <span>提示：完成長途巡航或收集空賊金幣可獲取經驗值並升級獲得改裝點數。</span>
          <button
            onClick={onClose}
            className="py-1.5 px-4 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold tracking-wider transition-colors ml-4 shrink-0"
          >
            返回機艙
          </button>
        </div>
      </div>
    </div>
  );
};
