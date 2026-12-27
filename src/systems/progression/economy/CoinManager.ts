import type { PlayerProfile } from '../PlayerProfile';
import { Wallet } from './Wallet';
import { TransactionManager } from './TransactionManager';

export class CoinManager {
  private readonly wallet: Wallet;
  public readonly transactions = new TransactionManager();

  constructor(profile: PlayerProfile) {
    this.wallet = new Wallet(profile.coinBalance);
  }

  public getBalance(): number {
    return this.wallet.getBalance();
  }

  public grant(profile: PlayerProfile, amount: number, id: string, source: string): boolean {
    if (profile.transactionIds.includes(id)) {
      return false;
    }
    if (!Number.isSafeInteger(amount) || amount < 0) {
      return false;
    }
    this.wallet.add(amount);
    profile.coinBalance = this.wallet.getBalance();
    profile.totalCoinsEarned += amount;
    profile.transactionIds.push(id);
    this.transactions.record(id, amount, source, profile.coinBalance);
    return true;
  }
}
