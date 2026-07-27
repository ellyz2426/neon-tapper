// Neon Tapper VR — UI System
import {
  createSystem, PanelUI, PanelDocument, UIKitDocument, UIKit, eq, Entity,
} from '@iwsdk/core';
import { gameState, ACHIEVEMENTS } from './game-state.js';
import { systems } from './system-registry.js';

const getDoc = (e: Entity) =>
  e.getValue(PanelDocument, 'document') as UIKitDocument | undefined;
const setText = (e: Entity, id: string, text: string) =>
  (getDoc(e)?.getElementById(id) as UIKit.Text | undefined)?.setProperties({ text });

export class UISystem extends createSystem({
  menu:         { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/menu.json')] },
  hud:          { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/hud.json')] },
  pause:        { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/pause.json')] },
  results:      { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/results.json')] },
  settings:     { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/settings.json')] },
  tutorial:     { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/tutorial.json')] },
  stats:        { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/stats.json')] },
  achievements: { required: [PanelUI, PanelDocument], where: [eq(PanelUI, 'config', './ui/achievements.json')] },
}) {
  private menuEntity: Entity | null = null;
  private hudEntity: Entity | null = null;
  private pauseEntity: Entity | null = null;
  private resultsEntity: Entity | null = null;
  private settingsEntity: Entity | null = null;
  private tutorialEntity: Entity | null = null;
  private statsEntity: Entity | null = null;
  private achievementsEntity: Entity | null = null;
  private achievePage = 0;
  private lastScreen = '';

  init() {
    systems.ui = this;
    const w = this.world;
    this.menuEntity         = this.makePanel(w, './ui/menu.json',         [0, 2.0, -2.5], 1.0, 1.2);
    this.hudEntity          = this.makePanel(w, './ui/hud.json',          [0, 2.8, -2.3], 1.2, 0.15);
    this.pauseEntity        = this.makePanel(w, './ui/pause.json',        [0, 2.0, -2.5], 0.8, 0.8);
    this.resultsEntity      = this.makePanel(w, './ui/results.json',      [0, 2.0, -2.5], 1.0, 1.2);
    this.settingsEntity     = this.makePanel(w, './ui/settings.json',     [0, 2.0, -2.5], 0.9, 1.0);
    this.tutorialEntity     = this.makePanel(w, './ui/tutorial.json',     [0, 2.0, -2.5], 1.0, 1.0);
    this.statsEntity        = this.makePanel(w, './ui/stats.json',        [0, 2.0, -2.5], 0.9, 1.1);
    this.achievementsEntity = this.makePanel(w, './ui/achievements.json', [0, 2.0, -2.5], 1.0, 1.3);

    this.queries.menu.subscribe('qualify', (e) => this.wireMenu(e));
    this.queries.hud.subscribe('qualify', () => {});
    this.queries.pause.subscribe('qualify', (e) => this.wirePause(e));
    this.queries.results.subscribe('qualify', (e) => this.wireResults(e));
    this.queries.settings.subscribe('qualify', (e) => this.wireSettings(e));
    this.queries.tutorial.subscribe('qualify', (e) => this.wireBack(e));
    this.queries.stats.subscribe('qualify', (e) => this.wireBack(e));
    this.queries.achievements.subscribe('qualify', (e) => this.wireAchievements(e));
  }

  private makePanel(w: any, config: string, pos: number[], mw = 0.7, mh = 0.9): Entity {
    const entity = w.createTransformEntity();
    entity.object3D!.position.set(pos[0], pos[1], pos[2]);
    entity.addComponent(PanelUI, { config, maxWidth: mw, maxHeight: mh });
    entity.object3D!.visible = false;
    return entity;
  }

  private showPanel(entity: Entity | null, show: boolean) {
    if (entity?.object3D) entity.object3D.visible = show;
  }

  private wireMenu(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    const start = (mode: string) => { systems.game?.startGame(mode); };
    (doc.getElementById('btn-classic') as UIKit.Text | undefined)?.addEventListener('click', () => start('classic'));
    (doc.getElementById('btn-zen') as UIKit.Text | undefined)?.addEventListener('click', () => start('zen'));
    (doc.getElementById('btn-speed') as UIKit.Text | undefined)?.addEventListener('click', () => start('speed'));
    (doc.getElementById('btn-challenge') as UIKit.Text | undefined)?.addEventListener('click', () => start('challenge'));
    (doc.getElementById('btn-settings') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'settings'; });
    (doc.getElementById('btn-tutorial') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'tutorial'; });
    (doc.getElementById('btn-stats') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'stats'; });
    (doc.getElementById('btn-achievements') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'achievements'; });
  }

  private wirePause(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    (doc.getElementById('btn-resume') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'playing'; });
    (doc.getElementById('btn-quit') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'menu'; });
  }

  private wireResults(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    (doc.getElementById('btn-retry') as UIKit.Text | undefined)?.addEventListener('click', () => { systems.game?.startGame(gameState.mode); });
    (doc.getElementById('btn-menu') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'menu'; });
  }

  private wireSettings(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    (doc.getElementById('btn-sound') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.soundEnabled = !gameState.soundEnabled; gameState.saveStats(); this.refreshSettings(); });
    (doc.getElementById('btn-music') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.musicEnabled = !gameState.musicEnabled; gameState.saveStats(); this.refreshSettings(); });
    (doc.getElementById('btn-diff-easy') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.difficulty = 'easy'; this.refreshSettings(); });
    (doc.getElementById('btn-diff-normal') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.difficulty = 'normal'; this.refreshSettings(); });
    (doc.getElementById('btn-diff-hard') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.difficulty = 'hard'; this.refreshSettings(); });
    (doc.getElementById('btn-back') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'menu'; });
  }

  private wireBack(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    (doc.getElementById('btn-back') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'menu'; });
  }

  private wireAchievements(entity: Entity) {
    const doc = getDoc(entity);
    if (!doc) return;
    (doc.getElementById('btn-back') as UIKit.Text | undefined)?.addEventListener('click', () => { gameState.screen = 'menu'; });
    (doc.getElementById('btn-next') as UIKit.Text | undefined)?.addEventListener('click', () => {
      const maxP = Math.ceil(ACHIEVEMENTS.length / 5) - 1;
      this.achievePage = Math.min(this.achievePage + 1, maxP);
      this.refreshAchievements();
    });
    (doc.getElementById('btn-prev') as UIKit.Text | undefined)?.addEventListener('click', () => {
      this.achievePage = Math.max(this.achievePage - 1, 0);
      this.refreshAchievements();
    });
  }

  private refreshSettings() {
    if (!this.settingsEntity) return;
    setText(this.settingsEntity, 'sound-status', gameState.soundEnabled ? 'ON' : 'OFF');
    setText(this.settingsEntity, 'music-status', gameState.musicEnabled ? 'ON' : 'OFF');
    setText(this.settingsEntity, 'diff-status', gameState.difficulty.toUpperCase());
  }

  private refreshAchievements() {
    if (!this.achievementsEntity) return;
    const start = this.achievePage * 5;
    const items = ACHIEVEMENTS.slice(start, start + 5);
    for (let i = 0; i < 5; i++) {
      const a = items[i];
      if (a) {
        const u = gameState.achievements[a.id] ?? false;
        setText(this.achievementsEntity, `ach-name-${i}`, `${u ? '[*] ' : '[ ] '}${a.name}`);
        setText(this.achievementsEntity, `ach-desc-${i}`, a.desc);
      } else {
        setText(this.achievementsEntity, `ach-name-${i}`, '');
        setText(this.achievementsEntity, `ach-desc-${i}`, '');
      }
    }
    setText(this.achievementsEntity, 'page-info', `Page ${this.achievePage + 1}/${Math.ceil(ACHIEVEMENTS.length / 5)}`);
  }

  update() {
    const screen = gameState.screen;
    if (screen !== this.lastScreen) {
      this.showPanel(this.menuEntity, screen === 'menu');
      this.showPanel(this.pauseEntity, screen === 'paused');
      this.showPanel(this.resultsEntity, screen === 'gameover');
      this.showPanel(this.settingsEntity, screen === 'settings');
      this.showPanel(this.tutorialEntity, screen === 'tutorial');
      this.showPanel(this.statsEntity, screen === 'stats');
      this.showPanel(this.achievementsEntity, screen === 'achievements');
      if (this.hudEntity) this.hudEntity.object3D!.visible = screen === 'playing';

      if (screen === 'gameover' && this.resultsEntity) {
        setText(this.resultsEntity, 'final-score', `SCORE: ${gameState.score}`);
        setText(this.resultsEntity, 'max-combo', `MAX COMBO: x${gameState.maxCombo}`);
        setText(this.resultsEntity, 'served', `SERVED: ${gameState.totalServed}`);
        setText(this.resultsEntity, 'final-level', `LEVEL: ${gameState.level}`);
      }
      if (screen === 'stats' && this.statsEntity) {
        setText(this.statsEntity, 'best-score', `BEST SCORE: ${gameState.bestScore}`);
        setText(this.statsEntity, 'total-games', `TOTAL GAMES: ${gameState.totalGames}`);
        setText(this.statsEntity, 'total-served', `TOTAL SERVED: ${gameState.totalServedAll}`);
        setText(this.statsEntity, 'total-mugs', `MUGS CAUGHT: ${gameState.totalMugsAll}`);
        setText(this.statsEntity, 'total-tips', `TIPS COLLECTED: ${gameState.totalTipsAll}`);
        setText(this.statsEntity, 'best-combo', `BEST COMBO: x${gameState.bestCombo}`);
        setText(this.statsEntity, 'best-level', `BEST LEVEL: ${gameState.bestLevel}`);
      }
      if (screen === 'settings') this.refreshSettings();
      if (screen === 'achievements') this.refreshAchievements();

      this.lastScreen = screen;
    }

    // Live HUD
    if (screen === 'playing' && this.hudEntity) {
      setText(this.hudEntity, 'score', `SCORE: ${gameState.score}`);
      setText(this.hudEntity, 'lives', `LIVES: ${'*'.repeat(Math.max(0, gameState.lives))}`);
      setText(this.hudEntity, 'combo', gameState.combo > 1 ? `COMBO: x${gameState.combo}` : '');
      setText(this.hudEntity, 'level', `LVL ${gameState.level}`);
      if (gameState.mode === 'speed') setText(this.hudEntity, 'mode', `TIME: ${Math.ceil(gameState.speedTimer)}s`);
      else if (gameState.mode === 'challenge') setText(this.hudEntity, 'mode', `DRINKS: ${gameState.challengeDrinksLeft}`);
      else setText(this.hudEntity, 'mode', '');
    }
  }
}
