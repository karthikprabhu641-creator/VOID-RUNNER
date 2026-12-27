import type { TrackConfig } from './TrackConfig';

export type TrackVariation = 'standard' | 'cool' | 'warm' | 'dark';

export interface GeneratedSegment {
  readonly index: number;
  readonly variation: TrackVariation;
  readonly seed: number;
}

export class TrackGenerator {
  private readonly variations: readonly TrackVariation[] = [
    'standard',
    'cool',
    'warm',
    'dark',
  ];

  constructor(private readonly config: TrackConfig) {}

  public generate(index: number): GeneratedSegment {
    const normalizedIndex = ((index % this.variations.length) + this.variations.length)
      % this.variations.length;
    return {
      index,
      variation: this.variations[normalizedIndex],
      seed: 104729 + index * 7919,
    };
  }

  public getSegmentLength(): number {
    return this.config.segmentLength;
  }
}
