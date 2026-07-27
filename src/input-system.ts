// Neon Tapper VR — Input System
import { createSystem, InputComponent } from '@iwsdk/core';
import { gameState } from './game-state.js';
import { systems } from './system-registry.js';

export class InputSystem extends createSystem({}) {
  private cooldown = 0;

  init() {}

  update(delta: number) {
    if (this.cooldown > 0) this.cooldown -= delta;
    const kb = this.input.keyboard;

    if (gameState.screen === 'playing') {
      if (kb.getKeyDown('ArrowUp') || kb.getKeyDown('KeyW')) {
        if (gameState.currentLane > 0) { gameState.currentLane--; gameState.sfxAction = 'switch'; }
      }
      if (kb.getKeyDown('ArrowDown') || kb.getKeyDown('KeyS')) {
        if (gameState.currentLane < 3) { gameState.currentLane++; gameState.sfxAction = 'switch'; }
      }
      if (kb.getKeyDown('Space') || kb.getKeyDown('Enter')) {
        systems.game?.handleServe();
      }
      if (kb.getKeyDown('Escape') || kb.getKeyDown('KeyP')) {
        gameState.screen = 'paused';
      }

      // VR controller
      try {
        const right = this.input.xr?.gamepads?.right;
        if (right && this.cooldown <= 0) {
          const stick = right.getAxesValues(InputComponent.Thumbstick);
          if (stick) {
            if (stick.y < -0.5 && gameState.currentLane > 0) {
              gameState.currentLane--; gameState.sfxAction = 'switch'; this.cooldown = 0.25;
            }
            if (stick.y > 0.5 && gameState.currentLane < 3) {
              gameState.currentLane++; gameState.sfxAction = 'switch'; this.cooldown = 0.25;
            }
          }
          if (right.getButtonDown(InputComponent.Trigger) || right.getButtonDown(InputComponent.A_Button)) {
            systems.game?.handleServe();
          }
          if (right.getButtonDown(InputComponent.B_Button)) {
            gameState.screen = 'paused';
          }
        }
      } catch {}
    } else if (gameState.screen === 'paused') {
      if (kb.getKeyDown('Escape') || kb.getKeyDown('KeyP')) {
        gameState.screen = 'playing';
      }
    }
  }
}
