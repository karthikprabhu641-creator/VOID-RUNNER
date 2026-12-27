import { createDefaultProfile, type PlayerProfile } from './PlayerProfile';
import { PROGRESSION_STORAGE_KEY, PROGRESSION_STORAGE_VERSION } from './ProgressionConfig';
import type { ProgressionEvent, ProgressionEventListener } from './ProgressionEvents';
import { XPManager } from './xp/XPManager';
import { CoinManager } from './economy/CoinManager';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class PlayerProfileManager {
  private profile: PlayerProfile = createDefaultProfile();
  private readonly xpManager = new XPManager();
  private readonly coinManager: CoinManager;
  private readonly listeners = new Set<ProgressionEventListener>();
  private saveTimer: number | undefined;

  constructor() {
    this.load();
    this.coinManager = new CoinManager(this.profile);
  }

  public getProfile(): PlayerProfile {
    return this.profile;
  }

  public onEvent(listener: ProgressionEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public emit(event: ProgressionEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  public grantXP(amount: number, source: string): number {
    const result = this.xpManager.grant(this.profile, amount);
    this.emit({ type: 'xp', xp: amount, source });
    if (result.levelsGained > 0) {
      this.emit({ type: 'level', level: result.newLevel });
    }
    this.queueSave();
    return result.levelsGained;
  }

  public grantCoins(amount: number, id: string, source: string): boolean {
    const granted = this.coinManager.grant(this.profile, amount, id, source);
    if (granted) {
      this.emit({ type: 'coins', coins: amount, source });
      this.queueSave();
    }
    return granted;
  }

  public spendCoins(amount: number, id: string, source: string): boolean {
    if (!Number.isSafeInteger(amount) || amount <= 0 ||
      this.profile.transactionIds.includes(id) ||
      this.profile.coinBalance < amount) {
      return false;
    }
    this.profile.coinBalance -= amount;
    this.profile.transactionIds.push(id);
    this.emit({ type: 'coins', coins: -amount, source });
    this.queueSave();
    return true;
  }

  public recordReward(id: string, source: string, xp: number, coins: number): void {
    if (this.profile.rewardHistory.some((entry) => entry.id === id)) {
      return;
    }
    this.profile.rewardHistory.push({
      id,
      source,
      xp,
      coins,
      timestamp: new Date().toISOString(),
    });
    if (this.profile.rewardHistory.length > 250) {
      this.profile.rewardHistory.splice(0, this.profile.rewardHistory.length - 250);
    }
  }

  public save(): void {
    this.profile.lastPlayDate = new Date().toISOString();
    try {
      window.localStorage.setItem(
        PROGRESSION_STORAGE_KEY,
        JSON.stringify({ version: PROGRESSION_STORAGE_VERSION, profile: this.profile }),
      );
    } catch (error) {
      console.warn('[Progression] Could not save player profile:', error);
    }
  }

  private queueSave(): void {
    if (this.saveTimer !== undefined) {
      return;
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = undefined;
      this.save();
    }, 250);
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isObject(parsed) || parsed['version'] !== PROGRESSION_STORAGE_VERSION) {
        console.warn('[Progression] Ignoring unsupported or malformed profile data.');
        return;
      }
      const candidate = parsed['profile'];
      if (!this.isValidProfile(candidate)) {
        console.warn('[Progression] Ignoring malformed player profile.');
        return;
      }
      this.profile = candidate as unknown as PlayerProfile;
    } catch (error) {
      console.warn('[Progression] Could not load player profile:', error);
    }
  }

  private isValidProfile(value: unknown): boolean {
    if (!isObject(value)) {
      return false;
    }
    const integerFields = ['level', 'totalXP', 'currentXP', 'totalCoinsEarned', 'coinBalance', 'totalAchievementsUnlocked'];
    if (!integerFields.every((key) => typeof value[key] === 'number' &&
      Number.isSafeInteger(value[key]) && (value[key] as number) >= 0)) {
      return false;
    }
    if (typeof value['firstPlayDate'] !== 'string' || typeof value['lastPlayDate'] !== 'string') {
      return false;
    }
    return isObject(value['statistics']) &&
      Array.isArray(value['rewardHistory']) &&
      isObject(value['achievements']) &&
      Array.isArray(value['dailyChallenges']) &&
      Array.isArray(value['claimedMissionIds']) &&
      Array.isArray(value['claimedChallengeIds']) &&
      Array.isArray(value['transactionIds']);
  }
}
