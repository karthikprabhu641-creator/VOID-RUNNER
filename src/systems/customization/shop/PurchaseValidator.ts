export class PurchaseValidator {
  public validate(id: string, price: number, balance: number): string | undefined {
    if (!id) return 'Unknown cosmetic.';
    if (!Number.isSafeInteger(price) || price < 0) return 'Invalid cosmetic price.';
    if (balance < price) return 'Insufficient coins.';
    return undefined;
  }
}
