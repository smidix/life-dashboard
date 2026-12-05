/**
 * Original lounge loop, written for this app and synthesized in the browser.
 * No recorded music, and nothing from Gran Turismo, is shipped or streamed.
 * The feel aimed for is a slow electric-piano menu: maj7 chords, soft hats, a short melody.
 */

type Listener = (snapshot: { playing: boolean; volume: number }) => void;

const BPM = 76;
const STEPS = 64;

const BARS: string[][] = [
  ["D3", "F3", "A3", "C4", "E4"],
  ["D3", "F3", "A3", "C4", "E4"],
  ["G2", "B2", "D3", "F3", "A3"],
  ["G2", "B2", "D3", "F3", "E4"],
  ["C3", "E3", "G3", "B3", "D4"],
  ["C3", "E3", "G3", "B3", "D4"],
  ["A2", "D3", "E3", "G3"],
  ["A2", "C3", "E3", "G3"],
];

const MELODY: Record<number, string> = {
  4: "A4",
  10: "C5",
  14: "E5",
  22: "D5",
  28: "B4",
  36: "G4",
  42: "E4",
  48: "F4",
  54: "A4",
  60: "C5",
};

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function frequency(note: string): number {
  const match = /^([A-G])(#|b)?(\d)$/.exec(note);
  if (!match) return 440;
  let semi = SEMI[match[1]] ?? 0;
  if (match[2] === "#") semi += 1;
  if (match[2] === "b") semi -= 1;
  const midi = (Number(match[3]) + 1) * 12 + semi;
  return 440 * 2 ** ((midi - 69) / 12);
}

class LoungeMusic {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  private playing = false;
  private volume = 0.55;
  private readonly listeners = new Set<Listener>();
  private readonly live = new Set<AudioScheduledSourceNode>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => this.listeners.delete(listener);
  }

  snapshot(): { playing: boolean; volume: number } {
    return { playing: this.playing, volume: this.volume };
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.master && this.context && this.playing) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.linearRampToValueAtTime(this.volume * 0.9, this.context.currentTime + 0.08);
    }
    this.emit();
  }

  async toggle(): Promise<void> {
    if (this.playing) {
      this.pause();
      return;
    }
    await this.play();
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) listener(snapshot);
  }

  private ensure(): AudioContext {
    if (this.context) return this.context;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 2.4;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.28;
    const colour = context.createBiquadFilter();
    colour.type = "lowpass";
    colour.frequency.value = 4200;
    master.connect(colour);
    colour.connect(compressor);
    compressor.connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const channel = noise.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) {
      channel[index] = Math.random() * 2 - 1;
    }
    this.context = context;
    this.master = master;
    this.noise = noise;
    return context;
  }

  private async play(): Promise<void> {
    const context = this.ensure();
    if (context.state === "suspended") await context.resume();
    this.stopVoices();
    this.playing = true;
    this.step = 0;
    this.nextTime = context.currentTime + 0.06;
    this.master?.gain.cancelScheduledValues(context.currentTime);
    this.master?.gain.setValueAtTime(0.0001, context.currentTime);
    this.master?.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volume * 0.9), context.currentTime + 0.6);
    this.scheduler();
    this.emit();
  }

  private pause(): void {
    this.playing = false;
    window.clearTimeout(this.timer);
    if (this.context && this.master) {
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    window.setTimeout(() => {
      if (!this.playing) this.stopVoices();
    }, 400);
    this.emit();
  }

  private stopVoices(): void {
    for (const node of this.live) {
      try {
        node.stop();
      } catch {
        // already stopped
      }
    }
    this.live.clear();
  }

  private track(node: AudioScheduledSourceNode): void {
    this.live.add(node);
    node.onended = () => this.live.delete(node);
  }

  private scheduler = (): void => {
    if (!this.playing || !this.context) return;
    const horizon = this.context.currentTime + 0.18;
    while (this.nextTime < horizon) {
      this.schedule(this.step, this.nextTime);
      const stepDuration = 60 / BPM / 2;
      this.nextTime += stepDuration;
      this.step = (this.step + 1) % STEPS;
    }
    this.timer = window.setTimeout(this.scheduler, 40);
  };

  private schedule(step: number, time: number): void {
    if (!this.context || !this.master) return;
    const stepDuration = 60 / BPM / 2;
    const when = step % 2 === 1 ? time + stepDuration * 0.16 : time;
    const bar = Math.floor(step / 8);
    const place = step % 8;
    const chord = BARS[bar] ?? BARS[0];
    if (place === 0) this.chord(chord, when, 1.8, 0.045);
    if (place === 4) this.chord(chord.slice(0, 3), when, 1.1, 0.02);
    if (place === 0 || place === 4) this.bass(chord[0] ?? "D2", when, place === 0 ? 0.16 : 0.09);
    if (place === 0) this.kick(when);
    if (place === 2 || place === 6) this.brush(when, 0.045);
    if (place % 2 === 1) this.hat(when, place === 3 || place === 7 ? 0.012 : 0.02);
    const melody = MELODY[step];
    if (melody) this.bell(melody, when);
  }

  private env(peak: number, attack: number, duration: number, when: number): GainNode {
    const context = this.context!;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    gain.connect(this.master!);
    return gain;
  }

  private chord(notes: string[], when: number, duration: number, peak: number): void {
    const context = this.context!;
    for (const note of notes) {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(720, when);
      filter.frequency.exponentialRampToValueAtTime(1900, when + 0.04);
      filter.frequency.exponentialRampToValueAtTime(640, when + duration);
      const gain = this.env(peak, 0.02, duration, when);
      filter.connect(gain);
      for (const detune of [1, 2.003]) {
        const osc = context.createOscillator();
        osc.type = "sine";
        osc.frequency.value = frequency(note) * detune;
        osc.connect(filter);
        osc.start(when);
        osc.stop(when + duration + 0.05);
        this.track(osc);
      }
    }
  }

  private bass(note: string, when: number, peak: number): void {
    const context = this.context!;
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.value = frequency(note) / 2;
    const gain = this.env(peak, 0.012, 0.42, when);
    osc.connect(gain);
    osc.start(when);
    osc.stop(when + 0.5);
    this.track(osc);
  }

  private kick(when: number): void {
    const context = this.context!;
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(128, when);
    osc.frequency.exponentialRampToValueAtTime(44, when + 0.14);
    const gain = this.env(0.22, 0.004, 0.24, when);
    osc.connect(gain);
    osc.start(when);
    osc.stop(when + 0.28);
    this.track(osc);
  }

  private hat(when: number, peak: number): void {
    if (!this.noise || !this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6800;
    const gain = this.env(peak, 0.002, 0.035, when);
    source.connect(filter);
    filter.connect(gain);
    source.start(when);
    source.stop(when + 0.05);
    this.track(source);
  }

  private brush(when: number, peak: number): void {
    if (!this.noise || !this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    const gain = this.env(peak, 0.004, 0.09, when);
    source.connect(filter);
    filter.connect(gain);
    source.start(when);
    source.stop(when + 0.12);
    this.track(source);
  }

  private bell(note: string, when: number): void {
    const context = this.context!;
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.value = frequency(note);
    const partial = context.createOscillator();
    partial.type = "triangle";
    partial.frequency.value = frequency(note) * 2.01;
    const gain = this.env(0.04, 0.008, 0.55, when);
    const partialGain = context.createGain();
    partialGain.gain.value = 0.25;
    osc.connect(gain);
    partial.connect(partialGain);
    partialGain.connect(gain);
    osc.start(when);
    partial.start(when);
    osc.stop(when + 0.62);
    partial.stop(when + 0.62);
    this.track(osc);
    this.track(partial);
  }
}

export const lounge = new LoungeMusic();
