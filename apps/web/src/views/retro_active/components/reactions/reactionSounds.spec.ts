import { afterAll, afterEach, expect, test, vi } from "vitest";
import { usePreferencesStore } from "@/store/usePreferencesStore";
import { playReactionSound, preloadReactionSounds } from "./reactionSounds";

const sources: Array<ReturnType<typeof source>> = [];
function node() {
  return { connect: vi.fn((next: unknown) => next), disconnect: vi.fn() };
}
function source() {
  return {
    ...node(),
    buffer: "",
    playbackRate: { value: 1 },
    start: vi.fn(),
    onended: vi.fn(),
  };
}
const param = () => ({ value: 0 });
const ctx = {
  state: "running",
  resume: vi.fn(),
  createDynamicsCompressor: () => ({
    ...node(),
    threshold: param(),
    knee: param(),
    ratio: param(),
    attack: param(),
    release: param(),
  }),
  createBufferSource: () => {
    const s = source();
    sources.push(s);
    return s;
  },
  createGain: () => ({ ...node(), gain: param() }),
  createStereoPanner: () => ({ ...node(), pan: param() }),
  decodeAudioData: async (data: string) => data,
};
const request = vi.fn(async (url: string) => ({
  ok: true,
  arrayBuffer: async () => url,
}));
vi.stubGlobal(
  "AudioContext",
  class {
    constructor() {
      Object.setPrototypeOf(this, ctx);
    }
  },
);
vi.stubGlobal("fetch", request);
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};
afterAll(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  for (const s of sources.splice(0)) s.onended();
  vi.restoreAllMocks();
  usePreferencesStore.setState({ volumeLevel: 0.5 });
});
test("preload shares a single request per sample", async () => {
  preloadReactionSounds();
  preloadReactionSounds();
  await settle();
  expect(request).toHaveBeenCalledTimes(19);
});
test("plus climbs the pentatonic scale and stops at two octaves", async () => {
  for (const combo of [1, 4, 50]) playReactionSound("plus", { combo });
  await settle();
  expect(sources.map((s) => s.playbackRate.value)).toEqual([
    1,
    2 ** (7 / 12),
    4,
  ]);
});
test.each([
  "clap",
  "tomato",
] as const)("%s skips the previous variant even with identical random draws", async (sound) => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  for (let i = 0; i < 3; i++) playReactionSound(sound);
  await settle();
  expect(sources).toHaveLength(3);
  expect(sources[0].buffer).not.toBe(sources[1].buffer);
  expect(sources[2].buffer).toBe(sources[0].buffer);
});
test("limits voices independently and releases finished nodes", async () => {
  for (let i = 0; i < 10; i++) {
    playReactionSound("clap");
    playReactionSound("ovation");
  }
  await settle();
  expect(sources).toHaveLength(7);
  const ended = sources.shift();
  ended?.onended();
  expect(ended?.disconnect).toHaveBeenCalled();
  playReactionSound("clap");
  await settle();
  expect(sources).toHaveLength(7);
});
test("mute and late playback stay silent", async () => {
  usePreferencesStore.setState({ volumeLevel: 0 });
  playReactionSound("rose");
  await settle();
  usePreferencesStore.setState({ volumeLevel: 1 });
  vi.spyOn(performance, "now").mockReturnValueOnce(0).mockReturnValue(151);
  playReactionSound("rose");
  await settle();
  expect(sources).toHaveLength(0);
});
test("blocked resume is harmless", async () => {
  ctx.state = "suspended";
  ctx.resume.mockRejectedValueOnce(new Error("blocked"));
  playReactionSound("record");
  await settle();
  ctx.state = "running";
  expect(sources).toHaveLength(0);
});
