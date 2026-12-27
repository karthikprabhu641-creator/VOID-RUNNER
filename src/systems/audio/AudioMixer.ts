import type { AudioCategory, AudioSettings } from './AudioConfig';

export class AudioMixer {
  private readonly gains = new Map<AudioCategory, GainNode>();

  constructor(
    private readonly context: AudioContext,
  ) {
    const master = context.createGain();
    master.gain.value = 1;
    master.connect(context.destination);
    this.gains.set('master', master);
    for (const category of ['music', 'sfx', 'environment', 'ui'] as const) {
      const gain = context.createGain();
      gain.gain.value = 1;
      gain.connect(master);
      this.gains.set(category, gain);
    }
  }

  public get(category: AudioCategory): GainNode {
    const gain = this.gains.get(category);
    if (!gain) throw new Error(`Unknown audio category "${category}".`);
    return gain;
  }

  public apply(settings: AudioSettings): void {
    this.gains.get('master')?.gain.setTargetAtTime(
      settings.masterMuted ? 0 : settings.masterVolume,
      this.context.currentTime,
      0.04,
    );
    this.gains.get('music')?.gain.setTargetAtTime(
      settings.musicMuted ? 0 : settings.musicVolume,
      this.context.currentTime,
      0.04,
    );
    this.gains.get('sfx')?.gain.setTargetAtTime(
      settings.sfxMuted ? 0 : settings.sfxVolume,
      this.context.currentTime,
      0.04,
    );
    this.gains.get('environment')?.gain.setTargetAtTime(
      settings.environmentVolume,
      this.context.currentTime,
      0.04,
    );
    this.gains.get('ui')?.gain.setTargetAtTime(
      settings.uiMuted ? 0 : settings.uiVolume,
      this.context.currentTime,
      0.04,
    );
  }

  public dispose(): void {
    for (const gain of this.gains.values()) gain.disconnect();
  }
}
