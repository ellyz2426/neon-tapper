// Neon Tapper VR — Shared game state
export type GameMode = 'classic' | 'speed' | 'zen' | 'challenge';
export type Difficulty = 'easy' | 'normal' | 'hard';

export const COLOR_SCHEMES = [0x00ffff, 0x44ff88, 0xff44aa, 0xffcc00];
export const COLOR_NAMES = ['CYAN', 'GREEN', 'PINK', 'GOLD'];

export interface PatronData {
  mesh: any;
  headMesh: any;
  lane: number;
  pos: number;
  speed: number;
  state: 'approaching' | 'served' | 'leaving' | 'sliding_mug';
  servedTimer: number;
  type: 'regular' | 'fast' | 'tough';
}

export interface DrinkData {
  mesh: any;
  lane: number;
  pos: number;
  speed: number;
}

export interface MugData {
  mesh: any;
  lane: number;
  pos: number;
  speed: number;
}

export interface TipData {
  mesh: any;
  lane: number;
  pos: number;
  timer: number;
}

export interface LaneState {
  barMesh: any;
  railMeshes: any[];
  patrons: PatronData[];
  drinks: DrinkData[];
  mugs: MugData[];
  tips: TipData[];
}

export const NUM_LANES = 4;
export const BAR_LENGTH = 5.0;
export const BAR_X_MIN = -2.5;
export const BAR_X_MAX = 2.5;
export const BAR_Y = 0.9;
export const LANE_Z = [-1.5, -2.5, -3.5, -4.5];

export function posToX(pos: number): number {
  return BAR_X_MIN + pos * BAR_LENGTH;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_serve', name: 'First Round', desc: 'Serve your first patron' },
  { id: 'ten_served', name: 'Busy Bar', desc: 'Serve 10 patrons total' },
  { id: 'fifty_served', name: 'Bartender Pro', desc: 'Serve 50 patrons' },
  { id: 'hundred_served', name: 'Master Bartender', desc: 'Serve 100 patrons' },
  { id: 'five_hund', name: 'Legendary Server', desc: 'Serve 500 patrons' },
  { id: 'first_mug', name: 'Quick Catch', desc: 'Catch your first mug' },
  { id: 'twenty_mugs', name: 'Mug Collector', desc: 'Catch 20 mugs total' },
  { id: 'first_tip', name: 'Tip Jar', desc: 'Collect your first tip' },
  { id: 'ten_tips', name: 'Big Tipper', desc: 'Collect 10 tips total' },
  { id: 'combo3', name: 'Hat Trick', desc: 'Reach a x3 combo' },
  { id: 'combo5', name: 'Combo King', desc: 'Reach a x5 combo' },
  { id: 'combo10', name: 'Combo God', desc: 'Reach a x10 combo' },
  { id: 'score1k', name: 'Getting Started', desc: 'Score 1,000 points' },
  { id: 'score5k', name: 'High Roller', desc: 'Score 5,000 points' },
  { id: 'score10k', name: 'Big Score', desc: 'Score 10,000 points' },
  { id: 'score25k', name: 'Quarter Master', desc: 'Score 25,000 points' },
  { id: 'level5', name: 'Halfway There', desc: 'Reach level 5' },
  { id: 'level10', name: 'Veteran', desc: 'Reach level 10' },
  { id: 'perfect', name: 'Perfect Level', desc: 'Complete a level with no mistakes' },
  { id: 'five_games', name: 'Regular', desc: 'Play 5 games' },
];

export const gameState = {
  screen: 'menu' as string,
  mode: 'classic' as GameMode,
  difficulty: 'normal' as Difficulty,
  score: 0,
  lives: 3,
  level: 1,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  currentLane: 0,
  totalServed: 0,
  totalDrinks: 0,
  totalMugsCaught: 0,
  totalTips: 0,
  patronsServedThisLevel: 0,
  patronsNeededThisLevel: 6,
  levelPerfect: true,
  speedTimer: 120,
  challengeDrinksLeft: 30,
  colorScheme: 0,
  soundEnabled: true,
  musicEnabled: true,
  sfxAction: '' as string,
  // Career
  totalGames: 0,
  totalScoreAll: 0,
  bestScore: 0,
  bestLevel: 0,
  bestCombo: 0,
  totalServedAll: 0,
  totalDrinksAll: 0,
  totalMugsAll: 0,
  totalTipsAll: 0,
  perfectLevels: 0,
  achievements: {} as Record<string, boolean>,

  get accentColor(): number {
    return COLOR_SCHEMES[this.colorScheme] ?? 0x00ffff;
  },

  get achievementsUnlocked(): string[] {
    return Object.keys(this.achievements).filter(k => this.achievements[k]);
  },

  loadStats() {
    try {
      const s = localStorage.getItem('neon-tapper-stats');
      if (s) {
        const d = JSON.parse(s);
        this.totalGames = d.totalGames ?? 0;
        this.totalScoreAll = d.totalScoreAll ?? 0;
        this.bestScore = d.bestScore ?? 0;
        this.bestLevel = d.bestLevel ?? 0;
        this.bestCombo = d.bestCombo ?? 0;
        this.totalServedAll = d.totalServedAll ?? 0;
        this.totalDrinksAll = d.totalDrinksAll ?? 0;
        this.totalMugsAll = d.totalMugsAll ?? 0;
        this.totalTipsAll = d.totalTipsAll ?? 0;
        this.perfectLevels = d.perfectLevels ?? 0;
        this.achievements = d.achievements ?? {};
        this.soundEnabled = d.soundEnabled ?? true;
        this.musicEnabled = d.musicEnabled ?? true;
        this.colorScheme = d.colorScheme ?? 0;
      }
    } catch {}
  },

  saveStats() {
    try {
      localStorage.setItem('neon-tapper-stats', JSON.stringify({
        totalGames: this.totalGames,
        totalScoreAll: this.totalScoreAll,
        bestScore: this.bestScore,
        bestLevel: this.bestLevel,
        bestCombo: this.bestCombo,
        totalServedAll: this.totalServedAll,
        totalDrinksAll: this.totalDrinksAll,
        totalMugsAll: this.totalMugsAll,
        totalTipsAll: this.totalTipsAll,
        perfectLevels: this.perfectLevels,
        achievements: this.achievements,
        soundEnabled: this.soundEnabled,
        musicEnabled: this.musicEnabled,
        colorScheme: this.colorScheme,
      }));
    } catch {}
  },

  checkAchievements() {
    const ck = (id: string, cond: boolean) => {
      if (!this.achievements[id] && cond) {
        this.achievements[id] = true;
        this.sfxAction = 'achievement';
        this.saveStats();
      }
    };
    ck('first_serve', this.totalServedAll >= 1);
    ck('ten_served', this.totalServedAll >= 10);
    ck('fifty_served', this.totalServedAll >= 50);
    ck('hundred_served', this.totalServedAll >= 100);
    ck('five_hund', this.totalServedAll >= 500);
    ck('first_mug', this.totalMugsAll >= 1);
    ck('twenty_mugs', this.totalMugsAll >= 20);
    ck('first_tip', this.totalTipsAll >= 1);
    ck('ten_tips', this.totalTipsAll >= 10);
    ck('combo3', this.bestCombo >= 3);
    ck('combo5', this.bestCombo >= 5);
    ck('combo10', this.bestCombo >= 10);
    ck('score1k', this.bestScore >= 1000);
    ck('score5k', this.bestScore >= 5000);
    ck('score10k', this.bestScore >= 10000);
    ck('score25k', this.bestScore >= 25000);
    ck('level5', this.bestLevel >= 5);
    ck('level10', this.bestLevel >= 10);
    ck('perfect', this.perfectLevels >= 1);
    ck('five_games', this.totalGames >= 5);
  },
};
