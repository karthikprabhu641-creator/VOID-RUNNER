export interface CoinTransaction {
  readonly id: string;
  readonly amount: number;
  readonly source: string;
  readonly timestamp: string;
  readonly balanceAfter: number;
}

export class TransactionManager {
  private readonly transactions: CoinTransaction[] = [];

  public record(id: string, amount: number, source: string, balanceAfter: number): void {
    this.transactions.push({
      id,
      amount,
      source,
      timestamp: new Date().toISOString(),
      balanceAfter,
    });
  }

  public getTransactions(): readonly CoinTransaction[] {
    return this.transactions;
  }
}
