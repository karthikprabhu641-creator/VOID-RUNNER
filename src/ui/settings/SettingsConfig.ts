import type { GraphicsQuality } from '../../graphics/QualitySettings';
import { PlayerAction } from '../../player/PlayerInput';

export interface ControlBindings {
  readonly [PlayerAction.MOVE_LEFT]: readonly string[];
  readonly [PlayerAction.MOVE_RIGHT]: readonly string[];
  readonly [PlayerAction.JUMP]: readonly string[];
  readonly [PlayerAction.SLIDE]: readonly string[];
  readonly Pause: readonly string[];
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  resolutionScale: number;
  postProcessing: boolean;
  shadows: 'low' | 'medium' | 'high';
  reducedMotion: boolean;
  highContrast: boolean;
  uiScale: number;
  screenShake: boolean;
  bindings: ControlBindings;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'ultra',
  resolutionScale: 1,
  postProcessing: true,
  shadows: 'high',
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  highContrast: false,
  uiScale: 1,
  screenShake: true,
  bindings: {
    [PlayerAction.MOVE_LEFT]: ['KeyA', 'ArrowLeft'],
    [PlayerAction.MOVE_RIGHT]: ['KeyD', 'ArrowRight'],
    [PlayerAction.JUMP]: ['KeyW', 'ArrowUp', 'Space'],
    [PlayerAction.SLIDE]: ['KeyS', 'ArrowDown'],
    Pause: ['Escape'],
  },
};
