import { TrackSegment } from './TrackSegment';
import type { TrackConfig } from './TrackConfig';
import type { MaterialManager } from '../graphics/MaterialManager';

export class SegmentPool {
  private readonly available: TrackSegment[] = [];
  private readonly allocated = new Set<TrackSegment>();
  private readonly segmentLength: number;

  constructor(
    private readonly config: TrackConfig,
    private readonly materials: MaterialManager,
  ) {
    this.segmentLength = config.segmentLength;
  }

  public acquire(index: number): TrackSegment {
    const segment =
      this.available.pop() ??
      new TrackSegment(this.config, index, this.segmentLength, this.materials);
    segment.setIndex(index);
    this.allocated.add(segment);
    return segment;
  }

  public release(segment: TrackSegment): void {
    if (!this.allocated.delete(segment)) {
      return;
    }
    this.available.push(segment);
  }

  public getActiveCount(): number {
    return this.allocated.size;
  }

  public getAvailableCount(): number {
    return this.available.length;
  }

  public dispose(): void {
    for (const segment of this.allocated) {
      segment.dispose();
    }
    for (const segment of this.available) {
      segment.dispose();
    }
    this.allocated.clear();
    this.available.length = 0;
  }
}
