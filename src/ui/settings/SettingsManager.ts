import type { Game } from '../../core/Game';
import { DEFAULT_SETTINGS, type GameSettings } from './SettingsConfig';
import { SettingsStorage } from './SettingsStorage';

export class SettingsManager {
  private readonly storage = new SettingsStorage();
  private settings: GameSettings;

  constructor(private game: Game | null = null) {
    this.settings = this.storage.load(structuredClone(DEFAULT_SETTINGS));
  }

  public setGame(game: Game): void {
    this.game = game;
    this.apply();
  }

  public getSettings(): GameSettings {
    return this.settings;
  }

  public update(patch: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.apply();
    this.storage.save(this.settings);
  }

  public reset(): void {
    this.settings = structuredClone(DEFAULT_SETTINGS);
    this.apply();
    this.storage.save(this.settings);
  }

  public apply(): void {
    this.game?.setGraphicsQuality(this.settings.graphicsQuality);
    this.game?.setPostProcessingEnabled(this.settings.postProcessing);
    this.game?.getPlayer().getInput().setKeyBindings({
      MOVE_LEFT: this.settings.bindings.MOVE_LEFT,
      MOVE_RIGHT: this.settings.bindings.MOVE_RIGHT,
      JUMP: this.settings.bindings.JUMP,
      SLIDE: this.settings.bindings.SLIDE,
    });
    document.documentElement.classList.toggle('reduced-motion', this.settings.reducedMotion);
    document.documentElement.classList.toggle('high-contrast', this.settings.highContrast);
    document.documentElement.style.setProperty('--ui-scale', String(this.settings.uiScale));
  }
}
