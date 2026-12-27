export class AudioPool {
  private active = 0;
  private readonly limit = 12;

  public canPlay(): boolean {
    return this.active < this.limit;
  }

  public started(): void {
    this.active = Math.min(this.limit, this.active + 1);
  }

  public stopped(): void {
    this.active = Math.max(0, this.active - 1);
  }
}
