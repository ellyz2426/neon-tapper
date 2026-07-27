// Neon Tapper VR — Core Game System
import { systems } from './system-registry.js';
import {
  createSystem, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Color,
} from '@iwsdk/core';
import {
  gameState, NUM_LANES, BAR_LENGTH, BAR_X_MIN, BAR_X_MAX, BAR_Y, LANE_Z,
  posToX, LaneState,
} from './game-state.js';

const DRINK_SPEED = 2.5;
const MUG_SPEED = 2.0;
const CATCH_THRESHOLD = 0.08;
const SERVE_THRESHOLD = 0.06;

function diffSettings(d: string) {
  if (d === 'easy') return { pSpeed: 0.08, spawnRate: 3.5, perLevel: 4, mugChance: 0.3, lives: 5 };
  if (d === 'hard') return { pSpeed: 0.18, spawnRate: 1.8, perLevel: 8, mugChance: 0.7, lives: 2 };
  return { pSpeed: 0.12, spawnRate: 2.5, perLevel: 6, mugChance: 0.5, lives: 3 };
}

export class GameSystem extends createSystem({}) {
  private lanes: LaneState[] = [];
  private markerMesh!: Mesh;
  private spawnTimer = 2.0;
  private tipTimer = 10;
  private ready = false;

  init() {
    systems.game = this;
    gameState.loadStats();
  }

  update(delta: number, _time: number) {
    if (!this.ready) { this.buildBars(); this.ready = true; }
    if (gameState.screen !== 'playing') return;

    const dt = Math.min(delta, 0.05);
    const ds = diffSettings(gameState.difficulty);

    // Combo decay
    if (gameState.comboTimer > 0) {
      gameState.comboTimer -= dt;
      if (gameState.comboTimer <= 0) gameState.combo = 0;
    }

    // Speed mode timer
    if (gameState.mode === 'speed') {
      gameState.speedTimer -= dt;
      if (gameState.speedTimer <= 0) { this.endGame(); return; }
    }

    // Spawn patrons
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnPatron(ds);
      const lvlBonus = Math.min(gameState.level * 0.05, 0.4);
      this.spawnTimer = ds.spawnRate * (1 - lvlBonus * 0.5) * (0.8 + Math.random() * 0.4);
    }

    // Spawn tips
    this.tipTimer -= dt;
    if (this.tipTimer <= 0) { this.spawnTip(); this.tipTimer = 8 + Math.random() * 12; }

    // Update all lanes
    for (let i = 0; i < NUM_LANES; i++) this.updateLane(i, dt, ds);

    // Update marker
    this.markerMesh.position.z = LANE_Z[gameState.currentLane];
    (this.markerMesh.material as MeshBasicMaterial).color.setHex(gameState.accentColor);

    gameState.checkAchievements();
  }

  buildBars() {
    for (let i = 0; i < NUM_LANES; i++) {
      const z = LANE_Z[i];
      const barMesh = new Mesh(
        new BoxGeometry(BAR_LENGTH, 0.08, 0.5),
        new MeshStandardMaterial({ color: new Color(0x111122), emissive: new Color(0x001122), metalness: 0.8, roughness: 0.3 }),
      );
      barMesh.position.set(0, BAR_Y, z);
      this.scene.add(barMesh);

      const railMeshes: Mesh[] = [];
      for (const rz of [z - 0.22, z + 0.22]) {
        const rg = new CylinderGeometry(0.015, 0.015, BAR_LENGTH, 8);
        rg.rotateZ(Math.PI / 2);
        const rm = new Mesh(rg, new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.6 }));
        rm.position.set(0, BAR_Y + 0.05, rz);
        this.scene.add(rm);
        railMeshes.push(rm);
      }

      const ns = new Mesh(
        new SphereGeometry(0.05, 8, 8),
        new MeshBasicMaterial({ color: new Color(0x446688), transparent: true, opacity: 0.5 }),
      );
      ns.position.set(BAR_X_MIN - 0.3, BAR_Y + 0.1, z);
      this.scene.add(ns);

      this.lanes.push({ barMesh, railMeshes, patrons: [], drinks: [], mugs: [], tips: [] });
    }

    this.markerMesh = new Mesh(
      new BoxGeometry(0.15, 0.3, 0.15),
      new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.8 }),
    );
    this.markerMesh.position.set(BAR_X_MIN - 0.15, BAR_Y + 0.2, LANE_Z[0]);
    this.scene.add(this.markerMesh);
  }

  spawnPatron(ds: ReturnType<typeof diffSettings>) {
    const lane = Math.floor(Math.random() * NUM_LANES);
    const ld = this.lanes[lane];
    if (ld.patrons.length >= 5) return;

    const lvlBonus = Math.min(gameState.level * 0.05, 0.4);
    const isFast = Math.random() < 0.2 + gameState.level * 0.02;
    const isTough = Math.random() < 0.1 + gameState.level * 0.01;
    const type = isTough ? 'tough' as const : (isFast ? 'fast' as const : 'regular' as const);
    const speedMult = type === 'fast' ? 1.5 : (type === 'tough' ? 0.7 : 1.0);
    const bodyColor = type === 'fast' ? 0x44ff88 : (type === 'tough' ? 0xff6644 : 0x00ccff);

    const mesh = new Mesh(
      new CylinderGeometry(0.08, 0.08, 0.3, 8),
      new MeshStandardMaterial({ color: new Color(bodyColor), emissive: new Color(bodyColor), emissiveIntensity: 0.4 }),
    );
    mesh.position.set(BAR_X_MAX + 0.3, BAR_Y + 0.25, LANE_Z[lane]);
    this.scene.add(mesh);

    const headMesh = new Mesh(new SphereGeometry(0.06, 8, 8), new MeshBasicMaterial({ color: new Color(bodyColor) }));
    headMesh.position.set(0, 0.22, 0);
    mesh.add(headMesh);

    ld.patrons.push({
      mesh, headMesh, lane, pos: 1.05,
      speed: ds.pSpeed * speedMult * (1 + lvlBonus),
      state: 'approaching', servedTimer: 0, type,
    });
  }

  spawnTip() {
    const lane = Math.floor(Math.random() * NUM_LANES);
    const ld = this.lanes[lane];
    const pos = 0.3 + Math.random() * 0.5;
    const mesh = new Mesh(
      new BoxGeometry(0.08, 0.08, 0.08),
      new MeshBasicMaterial({ color: new Color(0xffcc00), transparent: true, opacity: 0.9 }),
    );
    mesh.position.set(posToX(pos), BAR_Y + 0.12, LANE_Z[lane]);
    this.scene.add(mesh);
    ld.tips.push({ mesh, lane, pos, timer: 8 });
  }

  updateLane(idx: number, dt: number, ds: ReturnType<typeof diffSettings>) {
    const lane = this.lanes[idx];

    for (let i = lane.patrons.length - 1; i >= 0; i--) {
      const p = lane.patrons[i];
      if (p.state === 'approaching') {
        p.pos -= p.speed * dt;
        p.mesh.position.x = posToX(p.pos);
        if (p.pos <= 0) { this.loseLife(); this.removePatron(lane, i); continue; }
      } else if (p.state === 'served') {
        p.servedTimer -= dt;
        if (p.pos < 0.95) p.pos += 0.3 * dt;
        p.mesh.position.x = posToX(p.pos);
        if (p.servedTimer <= 0) {
          if (Math.random() < ds.mugChance) this.spawnMug(idx, p.pos);
          p.state = 'leaving';
        }
      } else if (p.state === 'leaving') {
        p.pos += 0.5 * dt;
        p.mesh.position.x = posToX(p.pos);
        if (p.pos > 1.1) this.removePatron(lane, i);
      }
    }

    for (let i = lane.drinks.length - 1; i >= 0; i--) {
      const d = lane.drinks[i];
      d.pos += d.speed * dt / BAR_LENGTH;
      d.mesh.position.x = posToX(d.pos);
      let served = false;
      for (const p of lane.patrons) {
        if (p.state === 'approaching' && Math.abs(d.pos - p.pos) < SERVE_THRESHOLD + 0.03) {
          p.state = 'served';
          p.servedTimer = 1.0 + Math.random() * 0.5;
          if (p.type === 'tough') p.servedTimer = 1.5;
          served = true;
          this.removeDrink(lane, i);
          this.onServe();
          break;
        }
      }
      if (!served && d.pos > 1.05) { this.removeDrink(lane, i); this.loseLife(); }
    }

    for (let i = lane.mugs.length - 1; i >= 0; i--) {
      const m = lane.mugs[i];
      m.pos -= m.speed * dt / BAR_LENGTH;
      m.mesh.position.x = posToX(m.pos);
      if (m.pos < -0.05) { this.removeMug(lane, i); this.loseLife(); }
    }

    for (let i = lane.tips.length - 1; i >= 0; i--) {
      const t = lane.tips[i];
      t.timer -= dt;
      t.mesh.scale.setScalar(0.7 + 0.3 * Math.sin(t.timer * 4));
      if (t.timer <= 0) this.removeTip(lane, i);
    }
  }

  handleServe() {
    const lane = this.lanes[gameState.currentLane];
    for (let i = lane.mugs.length - 1; i >= 0; i--) {
      if (lane.mugs[i].pos < CATCH_THRESHOLD) { this.catchMug(lane, i); return; }
    }
    for (let i = lane.tips.length - 1; i >= 0; i--) {
      if (lane.tips[i].pos < CATCH_THRESHOLD + 0.15) { this.collectTip(lane, i); return; }
    }
    if (gameState.mode === 'challenge' && gameState.challengeDrinksLeft <= 0) return;
    if (gameState.mode === 'challenge') gameState.challengeDrinksLeft--;

    const mesh = new Mesh(
      new CylinderGeometry(0.04, 0.05, 0.1, 8),
      new MeshBasicMaterial({ color: new Color(0x44ff88), transparent: true, opacity: 0.9 }),
    );
    mesh.position.set(posToX(0.02), BAR_Y + 0.12, LANE_Z[gameState.currentLane]);
    this.scene.add(mesh);
    const lvlBonus = Math.min(gameState.level * 0.03, 0.3);
    lane.drinks.push({ mesh, lane: gameState.currentLane, pos: 0.02, speed: DRINK_SPEED * (1 + lvlBonus) });
    gameState.totalDrinks++;
    gameState.sfxAction = 'serve';
  }

  spawnMug(laneIdx: number, pos: number) {
    const lane = this.lanes[laneIdx];
    const mesh = new Mesh(
      new CylinderGeometry(0.04, 0.05, 0.1, 8),
      new MeshBasicMaterial({ color: new Color(0xffaa44), transparent: true, opacity: 0.9 }),
    );
    mesh.position.set(posToX(pos), BAR_Y + 0.12, LANE_Z[laneIdx]);
    this.scene.add(mesh);
    const lvlBonus = Math.min(gameState.level * 0.02, 0.25);
    lane.mugs.push({ mesh, lane: laneIdx, pos, speed: MUG_SPEED * (1 + lvlBonus) });
    gameState.sfxAction = 'mug_slide';
  }

  onServe() {
    gameState.combo++;
    if (gameState.combo > gameState.maxCombo) gameState.maxCombo = gameState.combo;
    if (gameState.combo > gameState.bestCombo) gameState.bestCombo = gameState.combo;
    gameState.comboTimer = 3.0;
    gameState.score += 50 * Math.min(gameState.combo, 10);
    gameState.totalServed++;
    gameState.patronsServedThisLevel++;
    gameState.totalServedAll++;
    gameState.sfxAction = 'serve_hit';
    if (gameState.mode !== 'zen' && gameState.mode !== 'speed') {
      if (gameState.patronsServedThisLevel >= gameState.patronsNeededThisLevel) this.advanceLevel();
    }
    gameState.saveStats();
  }

  catchMug(lane: LaneState, idx: number) {
    gameState.score += 100 * Math.max(gameState.combo, 1);
    gameState.totalMugsCaught++;
    gameState.totalMugsAll++;
    gameState.combo++;
    if (gameState.combo > gameState.maxCombo) gameState.maxCombo = gameState.combo;
    if (gameState.combo > gameState.bestCombo) gameState.bestCombo = gameState.combo;
    gameState.comboTimer = 3.0;
    gameState.sfxAction = 'catch';
    this.removeMug(lane, idx);
    gameState.saveStats();
  }

  collectTip(lane: LaneState, idx: number) {
    gameState.score += 200 * Math.max(gameState.combo, 1);
    gameState.totalTips++;
    gameState.totalTipsAll++;
    gameState.sfxAction = 'tip';
    this.removeTip(lane, idx);
    gameState.saveStats();
  }

  loseLife() {
    if (gameState.mode === 'zen') return;
    gameState.lives--;
    gameState.combo = 0;
    gameState.comboTimer = 0;
    gameState.levelPerfect = false;
    gameState.sfxAction = 'fail';
    if (gameState.lives <= 0) this.endGame();
  }

  advanceLevel() {
    gameState.level++;
    if (gameState.level > gameState.bestLevel) gameState.bestLevel = gameState.level;
    if (gameState.levelPerfect) gameState.perfectLevels++;
    const ds = diffSettings(gameState.difficulty);
    gameState.patronsServedThisLevel = 0;
    gameState.patronsNeededThisLevel = ds.perLevel + Math.floor(gameState.level * 1.5);
    gameState.levelPerfect = true;
    gameState.sfxAction = 'level';
    gameState.saveStats();
  }

  endGame() {
    gameState.screen = 'gameover';
    gameState.totalGames++;
    gameState.totalScoreAll += gameState.score;
    if (gameState.score > gameState.bestScore) gameState.bestScore = gameState.score;
    gameState.totalDrinksAll += gameState.totalDrinks;
    gameState.sfxAction = 'gameover';
    gameState.saveStats();
    gameState.checkAchievements();
  }

  startGame(mode?: string) {
    for (const lane of this.lanes) {
      lane.patrons.forEach(p => this.scene.remove(p.mesh));
      lane.drinks.forEach(d => this.scene.remove(d.mesh));
      lane.mugs.forEach(m => this.scene.remove(m.mesh));
      lane.tips.forEach(t => this.scene.remove(t.mesh));
      lane.patrons = []; lane.drinks = []; lane.mugs = []; lane.tips = [];
    }
    if (mode) gameState.mode = mode as any;
    const ds = diffSettings(gameState.difficulty);
    gameState.screen = 'playing';
    gameState.score = 0;
    gameState.lives = ds.lives;
    gameState.level = 1;
    gameState.combo = 0;
    gameState.maxCombo = 0;
    gameState.comboTimer = 0;
    gameState.currentLane = 0;
    gameState.totalServed = 0;
    gameState.totalDrinks = 0;
    gameState.totalMugsCaught = 0;
    gameState.totalTips = 0;
    gameState.patronsServedThisLevel = 0;
    gameState.patronsNeededThisLevel = ds.perLevel;
    gameState.levelPerfect = true;
    gameState.speedTimer = 120;
    gameState.challengeDrinksLeft = 30;
    this.spawnTimer = 1.5;
    this.tipTimer = 10;
  }

  private removePatron(lane: LaneState, idx: number) { this.scene.remove(lane.patrons[idx].mesh); lane.patrons.splice(idx, 1); }
  private removeDrink(lane: LaneState, idx: number) { this.scene.remove(lane.drinks[idx].mesh); lane.drinks.splice(idx, 1); }
  private removeMug(lane: LaneState, idx: number) { this.scene.remove(lane.mugs[idx].mesh); lane.mugs.splice(idx, 1); }
  private removeTip(lane: LaneState, idx: number) { this.scene.remove(lane.tips[idx].mesh); lane.tips.splice(idx, 1); }
}
