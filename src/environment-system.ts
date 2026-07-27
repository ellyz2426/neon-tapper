// Neon Tapper VR — Environment System
import {
  createSystem, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Color, AmbientLight, PointLight, FogExp2,
  GridHelper,
} from '@iwsdk/core';
import { gameState } from './game-state.js';

export class EnvironmentSystem extends createSystem({}) {
  private ceilingLights: Mesh[] = [];
  private floorGlow!: Mesh;
  private stars: Mesh[] = [];
  private ready = false;

  init() {}

  update(_delta: number, time: number) {
    if (!this.ready) { this.build(); this.ready = true; }

    for (const light of this.ceilingLights) {
      (light.material as MeshBasicMaterial).opacity = 0.3 + 0.15 * Math.sin(time * 0.6 + (light.userData as any).phase);
    }
    if (this.floorGlow) {
      (this.floorGlow.material as MeshBasicMaterial).opacity = 0.08 + 0.04 * Math.sin(time * 0.4);
      (this.floorGlow.material as MeshBasicMaterial).color.setHex(gameState.accentColor);
    }
    for (const star of this.stars) {
      (star.material as MeshBasicMaterial).opacity = 0.1 + 0.3 * Math.sin(time * 1.5 + (star.userData as any).phase);
    }
  }

  build() {
    const scene = this.scene;
    scene.fog = new FogExp2(new Color(0x000511), 0.06);
    scene.background = new Color(0x000511);

    scene.add(new AmbientLight(new Color(0x112233), 0.3));
    [0x00ffff, 0x0088ff, 0x00ff88, 0x4488ff].forEach((c, i) => {
      const pl = new PointLight(new Color(c), 0.5, 10);
      pl.position.set((i - 1.5) * 2.5, 2.5, -3 - i * 0.5);
      scene.add(pl);
    });

    scene.add(new GridHelper(16, 32, new Color(0x003344), new Color(0x001122)));

    this.floorGlow = new Mesh(
      new BoxGeometry(6, 0.01, 6),
      new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.08 }),
    );
    this.floorGlow.position.set(0, 0.01, -3);
    scene.add(this.floorGlow);

    // Pillars
    for (let i = 0; i < 6; i++) {
      const x = i < 3 ? -4 : 4;
      const z = -1.5 - (i % 3) * 2;
      const pillar = new Mesh(
        new CylinderGeometry(0.04, 0.04, 4, 6),
        new MeshBasicMaterial({ color: new Color(0x224466), transparent: true, opacity: 0.4, wireframe: true }),
      );
      pillar.position.set(x, 2, z);
      scene.add(pillar);

      const cap = new Mesh(new SphereGeometry(0.06, 6, 6), new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.5 }));
      cap.position.set(x, 4, z);
      scene.add(cap);
    }

    // Ceiling lights
    for (let i = 0; i < 4; i++) {
      const light = new Mesh(
        new BoxGeometry(4, 0.02, 0.1),
        new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.3 }),
      );
      light.position.set(0, 4, -1.5 - i);
      light.userData = { phase: i * 1.2 };
      scene.add(light);
      this.ceilingLights.push(light);
    }

    // Ceiling grid
    const cg = new GridHelper(16, 32, new Color(0x002233), new Color(0x001122));
    cg.position.y = 4;
    scene.add(cg);

    // Stars
    for (let i = 0; i < 50; i++) {
      const star = new Mesh(new SphereGeometry(0.015, 4, 4), new MeshBasicMaterial({ color: new Color(0xffffff), transparent: true, opacity: 0.2 }));
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.4;
      const r = 8 + Math.random() * 4;
      star.position.set(r * Math.sin(phi) * Math.cos(theta), 3.5 + r * Math.cos(phi) * 0.3, -3 + r * Math.sin(phi) * Math.sin(theta) * 0.5);
      star.userData = { phase: Math.random() * 10 };
      scene.add(star);
      this.stars.push(star);
    }
  }
}
