import type { AudioEngine } from './AudioEngine';
import type { AudioEvent } from './AudioEvents';

export class SoundEffectManager {
  private footstepPhase = false;

  constructor(private readonly engine: AudioEngine) {}

  public play(event: AudioEvent): void {
    switch (event.type) {
      case 'jump':
        this.engine.createTone(220, 0.12, 'sfx', 'triangle', 0.09);
        break;
      case 'slide':
        this.engine.createNoise(0.22, 'sfx', 0.07);
        break;
      case 'lane':
        this.engine.createTone(150, 0.055, 'sfx', 'triangle', 0.05);
        break;
      case 'footstep':
        this.playFootstep(event.worldId);
        break;
      case 'landing':
        this.engine.createNoise(0.11, 'sfx', event.worldId === 'cyber' ? 0.09 : 0.065);
        break;
      case 'collision':
        this.engine.createNoise(0.38, 'sfx', 0.16);
        this.engine.createTone(55, 0.38, 'sfx', 'square', 0.13);
        break;
      case 'obstacle-pass':
        this.engine.createTone(event.obstacleType === 'hazard' ? 90 : 180, 0.07, 'sfx', 'sine', 0.035);
        break;
      case 'ui-click':
        this.engine.createTone(420, 0.045, 'ui', 'sine', 0.055);
        break;
      case 'achievement':
        this.engine.createTone(523.25, 0.18, 'sfx', 'triangle', 0.12);
        window.setTimeout(() => this.engine.createTone(659.25, 0.22, 'sfx', 'triangle', 0.11), 130);
        break;
      case 'level':
        this.engine.createTone(392, 0.16, 'sfx', 'triangle', 0.13);
        window.setTimeout(() => this.engine.createTone(587.33, 0.28, 'sfx', 'triangle', 0.13), 120);
        break;
      case 'reward':
        this.engine.createTone(880, 0.08, 'ui', 'sine', 0.05);
        break;
      case 'pause':
        this.engine.createTone(196, 0.08, 'ui', 'triangle', 0.05);
        break;
      case 'resume':
        this.engine.createTone(261.63, 0.08, 'ui', 'triangle', 0.05);
        break;
      case 'world':
        this.engine.createTone(event.worldId === 'cyber' ? 330 : 196, 0.12, 'ui', 'triangle', 0.055);
        break;
    }
  }

  private playFootstep(worldId: string): void {
    this.footstepPhase = !this.footstepPhase;
    const frequency = worldId === 'cyber' ? 150 :
      worldId === 'desert' ? 95 :
      worldId === 'frozen' ? 210 : 125;
    this.engine.createTone(frequency + (this.footstepPhase ? 18 : 0), 0.055, 'sfx', 'triangle', 0.035);
  }
}
