import { clipIsAudible, TUNES, type Tune, type TuneId } from "./engine/music";

export type VoiceHooks = {
  onStart?: () => void;
  onEnd?: () => void;
};

type Area = "title" | "map" | "lesson" | "ending";

const MUSIC_KEY = "oo-game-try-music";

/**
 * Pleasant stand-in sounds. Real files in audio/sfx and audio/music replace them
 * once they have been decoded. Nothing here runs a network request on a key press.
 */
export class Soundboard {
  private ctx: AudioContext | null = null;
  private area: TuneId | null = null;
  private stepTimer = 0;
  private windStop: (() => void) | null = null;
  private voiceHooks: VoiceHooks | null = null;
  private voiceStarted = false;
  private clips = new Map<string, AudioBuffer>();
  private voice: HTMLAudioElement | null = null;
  private musicGain: GainNode | null = null;
  private tuneStep = 0;
  private nextAt = 0;
  private musicTimer = 0;
  private cue = 0;
  private ducks = 0;
  private muted = false;
  musicVolume = 0.7;

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(MUSIC_KEY) ?? "") as { volume?: number };
      if (typeof saved.volume === "number") this.musicVolume = Math.min(1, Math.max(0, saved.volume));
    } catch {
      /* keep the defaults */
    }
    this.muted = false;
  }

  unlock(): void {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    this.muted = false;
    try {
      const ping = new Audio();
      ping.muted = true;
      void ping.play().catch(() => undefined);
    } catch {
      /* this browser has no audio element yet */
    }
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      this.ctx = new AudioContext();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2200;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, freq: number, gain: number): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
  }

  click(): void {
    if (this.playClip("click")) return;
    this.tone(880, 0.035, 0.03, "square");
  }

  ok(): void {
    if (this.playClip("right")) return;
    this.tone(523.25, 0.12, 0.05, "sine");
    this.tone(659.25, 0.16, 0.04, "sine", 0.07);
  }

  bad(): void {
    if (this.playClip("wrong")) return;
    this.tone(164.81, 0.16, 0.05, "triangle");
    this.noise(0.08, 180, 0.03);
  }

  win(): void {
    if (this.playClip("win")) return;
    [392, 523.25, 659.25, 783.99].forEach((freq, index) => this.tone(freq, 0.28, 0.05, "sine", index * 0.12));
  }

  /** A key lifting off toward its socket on the super keyboard. */
  flyHome(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.42);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(0.05, now + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  /** The key settling into its socket. */
  land(): void {
    if (this.playClip("right")) return;
    this.tone(784, 0.1, 0.05, "sine");
    this.tone(1174, 0.16, 0.04, "sine", 0.07);
  }

  menu(): void {
    if (this.playClip("blip")) return;
    this.tone(660, 0.07, 0.04, "sine");
  }

  footstep(): void {
    if (this.playClip("step")) return;
    this.noise(0.06, 320, 0.04);
  }

  private playClip(name: string): boolean {
    const buffer = this.clips.get(name);
    const ctx = this.ctx;
    if (!buffer || !ctx) return false;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
    return true;
  }

  /** Optional real files. Missing files stay on the generated sounds. Each name may try overlay, then the main folder. */
  async warmClips(urls: Record<string, string | readonly string[]>): Promise<void> {
    const ctx = this.ensure();
    if (!ctx) return;
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const list = typeof url === "string" ? [url] : url;
        for (const one of list) {
          try {
            const response = await fetch(one);
            if (!response.ok) continue;
            const audio = await response.arrayBuffer();
            this.clips.set(name, await ctx.decodeAudioData(audio.slice(0)));
            return;
          } catch {
            /* try the next folder */
          }
        }
      }),
    );
  }

  startSteps(): void {
    this.stopSteps();
    this.stepTimer = window.setInterval(() => this.footstep(), 320);
  }

  stopSteps(): void {
    if (this.stepTimer) window.clearInterval(this.stepTimer);
    this.stepTimer = 0;
  }

  /** Soft wind plus a quiet burner puff. Used while the balloon flies. Not a voice. */
  startWind(): void {
    this.stopWind();
    const ctx = this.ensure();
    if (!ctx) return;
    const seconds = 2;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.97 + white * 0.03;
      data[i] = last;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    const amp = ctx.createGain();
    amp.gain.value = 0.035;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(amp.gain);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
    lfo.start();
    const puff = window.setInterval(() => this.burnerPuff(), 1700);
    this.windStop = () => {
      window.clearInterval(puff);
      try {
        src.stop();
        lfo.stop();
      } catch {
        /* already stopped */
      }
    };
  }

  stopWind(): void {
    this.windStop?.();
    this.windStop = null;
  }

  private burnerPuff(): void {
    this.noise(0.18, 180, 0.02);
  }

  /** A short hum as the magnet pulls the keycap. Not a voice. */
  magnetPull(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.7);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(0.04, now + 0.05);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  playArea(area: Area): void {
    this.playTune(area);
  }

  /** A country's tune. Starting the one already playing does not restart it. */
  playRegion(region: TuneId): void {
    this.playTune(region);
  }

  get musicMuted(): boolean {
    return this.muted;
  }

  toggleMuted(): boolean {
    this.muted = false;
    this.applyMusicGain();
    return false;
  }

  setMusicVolume(value: number): void {
    this.musicVolume = Math.min(1, Math.max(0, value));
    this.remember();
    this.applyMusicGain();
  }

  private remember(): void {
    try {
      localStorage.setItem(MUSIC_KEY, JSON.stringify({ muted: this.muted, volume: this.musicVolume }));
    } catch {
      /* private mode */
    }
  }

  private playTune(id: TuneId): void {
    if (this.area === id && this.musicTimer) return;
    this.stopMusic();
    const ctx = this.ensure();
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(ctx.destination);
    this.musicGain = gain;
    this.area = id;
    this.tuneStep = 0;
    this.nextAt = ctx.currentTime + 0.08;
    this.applyMusicGain();
    this.tickMusic();
  }

  private tickMusic = (): void => {
    const ctx = this.ctx;
    const id = this.area;
    if (!ctx || !id || !this.musicGain) return;
    const tune = TUNES[id];
    while (this.nextAt < ctx.currentTime + 0.28) {
      this.scheduleBeat(tune, this.tuneStep, this.nextAt);
      this.tuneStep += 1;
      this.nextAt += tune.step;
    }
    this.musicTimer = window.setTimeout(this.tickMusic, 70);
  };

  private scheduleBeat(tune: Tune, step: number, time: number): void {
    const degree = tune.lead[step % tune.lead.length];
    if (degree != null) this.chip(tune.root * 2 ** (degree / 12), time, tune.step * 0.82, "square", 0.22);
    if (step % 4 === 0) {
      const bass = tune.bass[Math.floor(step / 4) % tune.bass.length];
      this.chip(tune.root * 2 ** ((bass - 12) / 12), time, tune.step * 1.5, "triangle", 0.16);
    }
  }

  private chip(freq: number, time: number, dur: number, type: OscillatorType, amount: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(type === "square" ? 1400 : 800, time);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(amount, time + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private applyMusicGain(): void {
    const ctx = this.ctx;
    const gain = this.musicGain;
    if (!ctx || !gain) return;
    const level = this.muted || this.musicVolume <= 0 ? 0.0001 : 0.05 * this.musicVolume * (this.ducks > 0 ? 0.22 : 1);
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(level, ctx.currentTime, 0.06);
  }

  private duck(on: boolean): void {
    this.ducks = Math.max(0, this.ducks + (on ? 1 : -1));
    this.applyMusicGain();
  }

  stopMusic(): void {
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    this.musicTimer = 0;
    const ctx = this.ctx;
    if (ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    }
    this.musicGain = null;
    this.area = null;
  }

  private beginHooks(): void {
    if (this.voiceStarted || !this.voiceHooks) return;
    this.voiceStarted = true;
    this.voiceHooks.onStart?.();
  }

  private endHooks(): void {
    const hooks = this.voiceHooks;
    const started = this.voiceStarted;
    this.voiceHooks = null;
    this.voiceStarted = false;
    if (started) hooks?.onEnd?.();
  }

  stopVoice(): void {
    this.cue += 1;
    this.voice?.pause();
    this.voice = null;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    this.endHooks();
    this.ducks = 0;
    this.applyMusicGain();
  }

  speakText(text: string, hooks?: VoiceHooks): void {
    this.stopVoice();
    const mine = this.cue;
    this.voiceHooks = hooks ?? null;
    this.voiceStarted = false;
    this.duck(true);
    void this.speakAndWait(text, mine, () => {
      if (mine === this.cue) this.beginHooks();
    }).then(() => {
      if (mine !== this.cue) return;
      this.duck(false);
      this.endHooks();
    });
  }

  /**
   * Play this line's own clip and resolve when it finishes.
   * A missing or silent file falls back to the next URL, then to speech.
   * A real clip is never skipped. Talking hooks follow the audio that actually starts.
   */
  playCue(source: string | readonly string[], fallback: string, hooks?: VoiceHooks): Promise<void> {
    const urls = (typeof source === "string" ? [source] : [...source]).filter((url) => url.length > 0);
    const mine = this.cue;
    this.endHooks();
    this.voiceHooks = hooks ?? null;
    this.voiceStarted = false;
    this.duck(true);
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (mine === this.cue) {
          this.duck(false);
          this.endHooks();
        }
        resolve();
      };
      const speak = () => {
        if (mine !== this.cue) {
          finish();
          return;
        }
        // No browser voice. Harper and HAL are recordings only. A missing clip keeps the caption up
        // for a reading pause and does not move a mouth.
        const spoken = fallback.replace(/\s+/g, " ").trim();
        const ms = spoken ? Math.min(9000, 900 + spoken.length * 45) : 400;
        window.setTimeout(finish, ms);
      };
      const tryUrl = (index: number) => {
        if (mine !== this.cue) {
          finish();
          return;
        }
        if (index >= urls.length) {
          speak();
          return;
        }
        const audio = new Audio();
        this.voice = audio;
        audio.preload = "auto";
        let moved = false;
        const giveUp = () => {
          if (moved || mine !== this.cue) {
            finish();
            return;
          }
          moved = true;
          audio.pause();
          tryUrl(index + 1);
        };
        const slow = window.setTimeout(giveUp, 2500);
        audio.addEventListener("error", () => {
          window.clearTimeout(slow);
          if (moved) return;
          giveUp();
        });
        audio.addEventListener("loadedmetadata", () => {
          window.clearTimeout(slow);
          if (mine !== this.cue) {
            finish();
            return;
          }
          if (!clipIsAudible(audio.duration)) {
            giveUp();
            return;
          }
          moved = true;
          const cap = window.setTimeout(finish, (audio.duration + 1.2) * 1000);
          audio.onended = () => {
            window.clearTimeout(cap);
            finish();
          };
          void audio.play().then(() => {
            if (mine === this.cue) this.beginHooks();
          }).catch(() => {
            window.clearTimeout(cap);
            moved = false;
            giveUp();
          });
        });
        audio.src = urls[index];
      };
      if (urls.length === 0) speak();
      else tryUrl(0);
    });
  }

  private speakAndWait(text: string, mine: number, onStart: () => void): Promise<void> {
    const spoken = text.replace(/\s*\n\s*/g, " ").trim();
    return new Promise((resolve) => {
      if (mine !== this.cue) {
        resolve();
        return;
      }
      const ms = spoken ? Math.min(9000, 900 + spoken.length * 45) : 400;
      window.setTimeout(resolve, ms);
      void onStart;
    });
  }

  async speakFile(url: string, fallback: string): Promise<void> {
    await this.playCue(url, fallback);
  }
}
