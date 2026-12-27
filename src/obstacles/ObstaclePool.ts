import { Obstacle } from './Obstacle';

export class ObstaclePool {
  private readonly available: Obstacle[] = [];
  private readonly allocated = new Set<Obstacle>();

  public acquire(): Obstacle {
    const obstacle = this.available.pop() ?? new Obstacle();
    this.allocated.add(obstacle);
    return obstacle;
  }

  public release(obstacle: Obstacle): void {
    if (!this.allocated.delete(obstacle)) {
      return;
    }
    obstacle.deactivate();
    this.available.push(obstacle);
  }

  public getActiveCount(): number {
    return this.allocated.size;
  }

  public dispose(): void {
    for (const obstacle of this.allocated) {
      obstacle.dispose();
    }
    for (const obstacle of this.available) {
      obstacle.dispose();
    }
    this.allocated.clear();
    this.available.length = 0;
  }
}
