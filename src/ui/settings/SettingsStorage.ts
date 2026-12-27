import type { GameSettings } from './SettingsConfig';

const KEY = 'void-runner-ui-settings';
const VERSION = 1;

export class SettingsStorage {
  public load(defaults: GameSettings): GameSettings {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as { version?: number; settings?: Partial<GameSettings> };
      if (parsed.version !== VERSION || !parsed.settings) return defaults;
      return {
        ...defaults,
        ...parsed.settings,
        bindings: parsed.settings.bindings ?? defaults.bindings,
      };
    } catch {
      return defaults;
    }
  }

  public save(settings: GameSettings): void {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ version: VERSION, settings }));
    } catch (error) {
      console.warn('[Settings] Could not save UI settings:', error);
    }
  }
}
