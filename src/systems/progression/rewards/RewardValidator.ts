export class RewardValidator {
  public validate(id: string, xp: number, coins: number): boolean {
    return id.length > 0 &&
      Number.isSafeInteger(xp) && xp >= 0 &&
      Number.isSafeInteger(coins) && coins >= 0;
  }
}
