/**
 * Pilot Skills & Progression System
 * Allows players to earn EXP through distance and collecting bounty coins,
 * level up, and upgrade the Petrel capabilities.
 */

export interface PilotSkills {
  engineThrust: number;   // Level 0-5: Increases thrust power & climb speed (+6% per level)
  hullArmor: number;      // Level 0-5: Increases Max HP (Base 100, +25 HP per level)
  stability: number;      // Level 0-5: Smoother pitch control & air resistance reduction
  coinMagnet: number;     // Level 0-5: Expands coin collection attraction radius
  barrelRoll: number;     // Level 0-1: Unlocks active evasion move (Double tap / Shift / Evasion button)
}

export interface PilotProfile {
  level: number;
  currentExp: number;
  nextLevelExp: number;
  skillPoints: number;
  totalCoins: number;
  skills: PilotSkills;
}

export const DEFAULT_SKILLS: PilotSkills = {
  engineThrust: 0,
  hullArmor: 0,
  stability: 0,
  coinMagnet: 0,
  barrelRoll: 0,
};

export const DEFAULT_PILOT_PROFILE: PilotProfile = {
  level: 1,
  currentExp: 0,
  nextLevelExp: 100,
  skillPoints: 0,
  totalCoins: 0,
  skills: DEFAULT_SKILLS,
};

export const SKILL_DEFINITIONS: Record<keyof PilotSkills, {
  name: string;
  maxLevel: number;
  icon: string;
  description: string;
  effectDescription: (level: number) => string;
}> = {
  engineThrust: {
    name: '伊索塔引擎增壓',
    maxLevel: 5,
    icon: 'Zap',
    description: '小荳調校的高空化油器增壓器，增強爬升升力與加速響應。',
    effectDescription: (lvl) => `引擎推力 +${lvl * 6}%，最高攀升速度提升`,
  },
  hullArmor: {
    name: '硬鋁蒙皮裝甲',
    maxLevel: 5,
    icon: 'Shield',
    description: '強化飛行艇船底與主翼結構，提升機體耐久度（最大血量）。',
    effectDescription: (lvl) => `機體生命上限 +${lvl * 25} (當前上限: ${100 + lvl * 25})`,
  },
  stability: {
    name: '燈塔的幸運航跡',
    maxLevel: 5,
    icon: 'Wind',
    description: '減緩俯衝劇烈下墜，提升低空巡航與穿過狹縫時的操控穩定度。',
    effectDescription: (lvl) => `重力下墜減緩 ${lvl * 5}%，碰撞緩衝無敵時間增加`,
  },
  coinMagnet: {
    name: '賞金獵人磁感',
    maxLevel: 5,
    icon: 'Coins',
    description: '自動吸附空中漂浮的懸賞金幣，擴大收集範圍。',
    effectDescription: (lvl) => `金幣吸附判定半徑 +${lvl * 35}%`,
  },
  barrelRoll: {
    name: '王牌特技桶滾迴避',
    maxLevel: 1,
    icon: 'RotateCw',
    description: '按【Shift】、【E】或點擊【桶滾】鍵，發動 360 度特技旋轉並享有 0.9 秒無敵時間。',
    effectDescription: (lvl) => lvl > 0 ? '已解鎖！冷卻時間 8 秒' : '未解鎖 (需 1 技能點)',
  },
};

export function calculateExpGain(distanceDelta: number, coinsPicked: number): number {
  return Math.round(distanceDelta * 1.5 + coinsPicked * 25);
}

export function loadPilotProfile(): PilotProfile {
  try {
    const raw = (localStorage.getItem('petrel_pilot_profile') ?? localStorage.getItem('porco_pilot_profile'));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_PILOT_PROFILE,
        ...parsed,
        skills: {
          ...DEFAULT_SKILLS,
          ...(parsed.skills || {}),
        },
      };
    }
  } catch {}
  return { ...DEFAULT_PILOT_PROFILE };
}

export function savePilotProfile(profile: PilotProfile) {
  try {
    localStorage.setItem('petrel_pilot_profile', JSON.stringify(profile));
  } catch {}
}

export function addExpAndCoins(profile: PilotProfile, expGained: number, coinsGained: number): { profile: PilotProfile; leveledUp: boolean; levelsGained: number } {
  let updated = { ...profile, skills: { ...profile.skills } };
  updated.totalCoins += coinsGained;
  updated.currentExp += expGained;

  let leveledUp = false;
  let levelsGained = 0;

  while (updated.currentExp >= updated.nextLevelExp) {
    updated.currentExp -= updated.nextLevelExp;
    updated.level += 1;
    updated.skillPoints += 1;
    updated.nextLevelExp = Math.round(updated.nextLevelExp * 1.35 + 50);
    leveledUp = true;
    levelsGained += 1;
  }

  savePilotProfile(updated);
  return { profile: updated, leveledUp, levelsGained };
}
