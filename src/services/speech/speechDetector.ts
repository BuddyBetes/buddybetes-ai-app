/**
 * Finds the start and end of speech in a live microphone feed, so the user
 * never has to press a button between turns.
 */

const PRE_ROLL_MS = 400; // audio kept from before speech was detected, so first syllables survive
const END_SILENCE_MS = 1000; // pause that ends a turn
const KEPT_SILENCE_MS = 300;
const MIN_VOICED_MS = 250; // anything shorter is a cough or a click
const MAX_UTTERANCE_MS = 45_000;
const START_MS = 120;
const MIN_THRESHOLD = 0.012;

// While the assistant is talking, some of its voice leaks into the mic. Learn
// how loud that leak is before letting speech interrupt.
const INTERRUPT_START_MS = 160;
const ECHO_LEARNING_MS = 500;

export type DetectorEvent =
  | { type: 'start' }
  | { type: 'discard' }
  | { type: 'end'; frames: Float32Array[] };

export class SpeechDetector {
  private frames: Float32Array[] = [];
  private noiseFloor = 0.004;
  private echoPeak = 0;
  private voicedMs = 0;
  private silenceMs = 0;
  private utteranceMs = 0;
  private holdMs = 0;
  private playbackMs = 0;
  private duringPlayback = false;
  private collecting = false;

  /** Loudness of the last frame. */
  level = 0;

  constructor(private readonly sampleRate: number) {}

  get isCollecting() {
    return this.collecting;
  }

  /** Forget any partial speech. `holdMs` ignores the mic briefly, for example while an echo dies out. */
  reset(holdMs = 0) {
    this.frames = [];
    this.voicedMs = 0;
    this.silenceMs = 0;
    this.utteranceMs = 0;
    this.collecting = false;
    this.holdMs = holdMs;
  }

  setPlayback(playing: boolean) {
    this.duringPlayback = playing;
    this.playbackMs = 0;
    this.echoPeak = 0;
  }

  push(frame: Float32Array): DetectorEvent | null {
    const frameMs = (frame.length / this.sampleRate) * 1000;
    let sum = 0;
    for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
    this.level = Math.sqrt(sum / frame.length);

    if (this.holdMs > 0) {
      this.holdMs -= frameMs;
      return null;
    }

    return this.collecting ? this.pushSpeech(frame, frameMs) : this.pushWaiting(frame, frameMs);
  }

  private get threshold() {
    return Math.max(MIN_THRESHOLD, this.noiseFloor * 3);
  }

  private pushWaiting(frame: Float32Array, frameMs: number): DetectorEvent | null {
    this.frames.push(frame);
    const startMs = this.duringPlayback ? INTERRUPT_START_MS : START_MS;
    while (this.frames.length * frameMs > PRE_ROLL_MS + startMs) this.frames.shift();

    let threshold = this.threshold;
    if (this.duringPlayback) {
      this.playbackMs += frameMs;
      if (this.playbackMs < ECHO_LEARNING_MS) {
        this.echoPeak = Math.max(this.echoPeak, this.level);
        return null;
      }
      threshold = Math.max(threshold * 2, this.echoPeak * 1.6);
    }

    if (this.level > threshold) {
      this.voicedMs += frameMs;
    } else {
      // Fade slowly, so the gap after a short word like "wait" doesn't start the count over
      this.voicedMs = Math.max(0, this.voicedMs - frameMs * 0.4);
      if (!this.duringPlayback) {
        const rate = this.level < this.noiseFloor ? 0.2 : 0.02;
        this.noiseFloor = Math.min(0.04, this.noiseFloor + (this.level - this.noiseFloor) * rate);
      }
    }

    if (this.voicedMs < startMs) return null;
    this.collecting = true;
    this.silenceMs = 0;
    this.utteranceMs = this.frames.length * frameMs;
    return { type: 'start' };
  }

  private pushSpeech(frame: Float32Array, frameMs: number): DetectorEvent | null {
    this.frames.push(frame);
    this.utteranceMs += frameMs;

    if (this.level > this.threshold * 0.6) {
      this.voicedMs += frameMs;
      this.silenceMs = 0;
    } else {
      this.silenceMs += frameMs;
    }

    const tooLong = this.utteranceMs >= MAX_UTTERANCE_MS;
    if (this.silenceMs < END_SILENCE_MS && !tooLong) return null;

    // Steady noise can look like endless speech. Treat it as the new background.
    if (tooLong) this.noiseFloor = Math.min(0.04, this.level);

    const { frames, voicedMs } = this;
    const extraFrames = Math.floor(Math.max(0, this.silenceMs - KEPT_SILENCE_MS) / frameMs);
    this.reset();
    if (voicedMs < MIN_VOICED_MS) return { type: 'discard' };
    return { type: 'end', frames: extraFrames ? frames.slice(0, -extraFrames) : frames };
  }
}
