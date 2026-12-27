import clap1Sample from "@/assets/sounds/reactions/clap1.wav";
import clap2Sample from "@/assets/sounds/reactions/clap2.wav";
import clap3Sample from "@/assets/sounds/reactions/clap3.wav";
import clap4Sample from "@/assets/sounds/reactions/clap4.wav";
import confettiSample from "@/assets/sounds/reactions/confetti.wav";
import discoSample from "@/assets/sounds/reactions/disco.wav";
import floodSample from "@/assets/sounds/reactions/flood.wav";
import milestoneSample from "@/assets/sounds/reactions/milestone.wav";
import ovationSample from "@/assets/sounds/reactions/ovation.wav";
import plusSample from "@/assets/sounds/reactions/plus.wav";
import recordSample from "@/assets/sounds/reactions/record.wav";
import recordBreakSample from "@/assets/sounds/reactions/recordBreak.wav";
import roseSample from "@/assets/sounds/reactions/rose.wav";
import roseBedSample from "@/assets/sounds/reactions/roseBed.wav";
import stampSample from "@/assets/sounds/reactions/stamp.wav";
import throwSample from "@/assets/sounds/reactions/throw.wav";
import tomato1Sample from "@/assets/sounds/reactions/tomato1.wav";
import tomato2Sample from "@/assets/sounds/reactions/tomato2.wav";
import tomato3Sample from "@/assets/sounds/reactions/tomato3.wav";
import { usePreferencesStore } from "@/store/usePreferencesStore";

const limits = {
  throw: 3,
  tomato: 4,
  rose: 3,
  plus: 3,
  milestone: 2,
  clap: 6,
  ovation: 1,
  confetti: 2,
  record: 1,
  flood: 1,
  roseBed: 1,
  stamp: 1,
  disco: 1,
  recordBreak: 1,
};
export type ReactionSound = keyof typeof limits;
export interface ReactionSoundOptions {
  /** Length of the current combo, for plus and milestone. */
  combo?: number;
  /** Place between the left (-1) and the right (1) edge of the screen. */
  pan?: number;
}

const files = {
  throw: [throwSample],
  tomato: [tomato1Sample, tomato2Sample, tomato3Sample],
  rose: [roseSample],
  plus: [plusSample],
  milestone: [milestoneSample],
  clap: [clap1Sample, clap2Sample, clap3Sample, clap4Sample],
  ovation: [ovationSample],
  confetti: [confettiSample],
  record: [recordSample],
  flood: [floodSample],
  roseBed: [roseBedSample],
  stamp: [stampSample],
  disco: [discoSample],
  recordBreak: [recordBreakSample],
} satisfies Record<ReactionSound, string[]>;
/**
 * The compressor makes even the quietest sounds 5 dB louder. This takes most of
 * it back, so that reactions stay below the sound of a teammate being ready.
 */
const TRIM = 0.65;
const buffers = new Map<string, Promise<AudioBuffer>>();
const previous = new Map<ReactionSound, number>();
const voices = new Map<ReactionSound, number>();
let output:
  | { ctx: AudioContext; compressor: DynamicsCompressorNode }
  | undefined;

function bus() {
  if (!output) {
    const ctx = new AudioContext();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    const trim = ctx.createGain();
    trim.gain.value = TRIM;
    compressor.connect(trim).connect(ctx.destination);
    output = { ctx, compressor };
  }
  return output;
}
function load(ctx: BaseAudioContext, path: string) {
  const cached = buffers.get(path);
  if (cached) return cached;
  const pending = fetch(path)
    .then((response) => {
      if (!response.ok) throw new Error("Sample unavailable");
      return response.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data));
  buffers.set(path, pending);
  pending.catch(() => buffers.delete(path));
  return pending;
}
export const preloadReactionSounds = (): void => {
  try {
    const { ctx } = bus();
    for (const path of Object.values(files).flat()) load(ctx, path);
  } catch {
    // Web Audio may be disabled.
  }
};

function variant(count: number, last: number | undefined, random: number) {
  const index = Math.floor(random * (last === undefined ? count : count - 1));
  return last !== undefined && index >= last ? index + 1 : index;
}
function pitch(sound: ReactionSound, combo: number, random: number) {
  if (sound === "clap") return 0.94 + 0.12 * random;
  if (sound === "tomato") return 0.96 + 0.08 * random;
  if (sound !== "plus" && sound !== "milestone") return 1;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const step = Math.min(scale.length - 1, Math.max(0, Math.floor(combo) - 1));
  return 2 ** ((scale[step] - (sound === "milestone" ? 12 : 0)) / 12);
}
function available(sound: ReactionSound, count: number) {
  return count < limits[sound];
}

async function play(
  sound: ReactionSound,
  { combo = 1, pan = 0 }: ReactionSoundOptions,
) {
  if (!usePreferencesStore.getState().volumeLevel) return;
  const deadline = performance.now() + 150;
  const { compressor, ctx } = bus();
  const count = files[sound].length;
  const index = variant(count, previous.get(sound), Math.random());
  if (count > 1) previous.set(sound, index);
  const path = files[sound][index];
  const [buffer] = await Promise.all([
    load(ctx, path),
    ctx.state === "suspended" ? ctx.resume() : undefined,
  ]);
  const volume = usePreferencesStore.getState().volumeLevel;
  const active = voices.get(sound) ?? 0;
  if (
    !volume ||
    ctx.state !== "running" ||
    performance.now() > deadline ||
    !available(sound, active)
  )
    return;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  const stereo = ctx.createStereoPanner();
  const disconnect = () => {
    source.disconnect();
    gain.disconnect();
    stereo.disconnect();
  };
  try {
    source.buffer = buffer;
    source.playbackRate.value = pitch(sound, combo, Math.random());
    gain.gain.value =
      volume * (sound === "clap" ? 0.84 + 0.25 * Math.random() : 1);
    stereo.pan.value = Math.min(1, Math.max(-1, pan));
    source.connect(gain).connect(stereo).connect(compressor);
    source.onended = () => {
      voices.set(sound, (voices.get(sound) ?? 1) - 1);
      disconnect();
    };
    source.start();
    voices.set(sound, active + 1);
  } catch {
    disconnect();
  }
}
export const playReactionSound = (
  sound: ReactionSound,
  options: ReactionSoundOptions = {},
): void => {
  void play(sound, options).catch(() => undefined);
};
