export interface RewardItem {
  readonly id: string;
  readonly title: string;
  readonly xp: number;
  readonly coins: number;
  readonly levelUp?: number;
}

export class RewardQueue {
  private readonly items: RewardItem[] = [];

  public push(item: RewardItem): void {
    this.items.push(item);
  }

  public shift(): RewardItem | undefined {
    return this.items.shift();
  }

  public get length(): number {
    return this.items.length;
  }

  public clear(): void {
    this.items.splice(0);
  }
}
