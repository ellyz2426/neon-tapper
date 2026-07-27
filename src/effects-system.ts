// Neon Tapper VR — Effects System
import {
  createSystem, Mesh, SphereGeometry, MeshBasicMaterial, Color, Vector3,
} from '@iwsdk/core';
import { gameState } from './game-state.js';
import { systems } from './system-registry.js';

interface Particle { mesh: Mesh; vel: Vector3; life: number; maxLife: number; }

export class EffectsSystem extends createSystem({}) {
  private particles: Particle[] = [];
  private ambientOrbs: Mesh[] = [];
  private ready = false;

  init() { systems.effects = this; }

  update(delta: number, time: number) {
    if (!this.ready) { this.createAmbientOrbs(); this.ready = true; }
    const dt = Math.min(delta, 0.05);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); continue; }
      p.mesh.position.add(p.vel.clone().multiplyScalar(dt));
      p.vel.y -= 1.5 * dt;
      const a = p.life / p.maxLife;
      (p.mesh.material as MeshBasicMaterial).opacity = a * 0.8;
      p.mesh.scale.setScalar(0.5 + a * 0.5);
    }

    for (const orb of this.ambientOrbs) {
      orb.position.y += Math.sin(time * 0.5 + (orb.userData as any).phase) * 0.002;
      (orb.material as MeshBasicMaterial).opacity = 0.15 + 0.1 * Math.sin(time * 0.8 + (orb.userData as any).phase);
    }
  }

  createAmbientOrbs() {
    for (let i = 0; i < 20; i++) {
      const mesh = new Mesh(
        new SphereGeometry(0.04 + Math.random() * 0.03, 6, 6),
        new MeshBasicMaterial({ color: new Color(gameState.accentColor), transparent: true, opacity: 0.15 }),
      );
      mesh.position.set((Math.random() - 0.5) * 8, 0.5 + Math.random() * 3, -1 + Math.random() * -5);
      mesh.userData = { phase: Math.random() * Math.PI * 2 };
      this.scene.add(mesh);
      this.ambientOrbs.push(mesh);
    }
  }

  burst(x: number, y: number, z: number, color: number, count = 8) {
    for (let i = 0; i < count; i++) {
      const mesh = new Mesh(
        new SphereGeometry(0.025, 4, 4),
        new MeshBasicMaterial({ color: new Color(color), transparent: true, opacity: 0.8 }),
      );
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 1.0 + Math.random() * 1.5;
      const vel = new Vector3(Math.cos(angle) * speed * 0.5, 0.5 + Math.random() * 1.5, Math.sin(angle) * speed * 0.3);
      const life = 0.6 + Math.random() * 0.4;
      this.particles.push({ mesh, vel, life, maxLife: life });
    }
  }
}
