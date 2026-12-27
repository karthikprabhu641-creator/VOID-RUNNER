export class Wallet {
  constructor(private balance: number) {}

  public getBalance(): number {
    return this.balance;
  }

  public add(amount: number): void {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new Error('Coin rewards must be non-negative safe integers.');
    }
    this.balance += amount;
  }

  public setBalance(balance: number): void {
    if (!Number.isSafeInteger(balance) || balance < 0) {
      throw new Error('Coin balance cannot be negative.');
    }
    this.balance = balance;
  }
}
