import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parentPort, workerData } from "node:worker_threads";
import { Tokenizer } from "@huggingface/tokenizers";
import * as ort from "onnxruntime-web";
import type { EmbedRequest, EmbedResponse } from "./embedding.model";

// Runs in a thread of its own: WebAssembly blocks the thread that it runs in.

const BATCH_SIZE = 8;
const MAX_THREADS = 4;

const directory: string = workerData.directory;
const readJson = (name: string) =>
  JSON.parse(readFileSync(join(directory, name), "utf8"));

ort.env.wasm.numThreads = Math.min(MAX_THREADS, availableParallelism());
const tokenizer = new Tokenizer(
  readJson("tokenizer.json"),
  readJson("tokenizer_config.json"),
);
const session = ort.InferenceSession.create(
  readFileSync(join(directory, "model.onnx")),
);

const toTensor = (rows: number[][]) =>
  new ort.Tensor("int64", BigInt64Array.from(rows.flat(), BigInt), [
    rows.length,
    rows[0].length,
  ]);

/** The mean of the vectors of all tokens, scaled to the length of 1. */
const embedBatch = async (texts: string[]): Promise<Float32Array[]> => {
  const tokens = texts.map((text) => tokenizer.encode(text).ids);
  const width = Math.max(...tokens.map((ids) => ids.length));
  const pad = (ids: number[]) => [
    ...ids,
    ...new Array<number>(width - ids.length).fill(0),
  ];

  const { last_hidden_state: output } = await (await session).run({
    input_ids: toTensor(tokens.map(pad)),
    attention_mask: toTensor(tokens.map((ids) => pad(ids.map(() => 1)))),
  });
  const values = output.data as Float32Array;
  const size = output.dims[2];

  return tokens.map((ids, row) => {
    const vector = new Float32Array(size);
    for (let token = 0; token < ids.length; token++) {
      const start = (row * width + token) * size;
      for (let i = 0; i < size; i++) vector[i] += values[start + i];
    }
    const length = Math.hypot(...vector);
    return vector.map((value) => value / length);
  });
};

parentPort?.on("message", async ({ id, texts }: EmbedRequest) => {
  let response: EmbedResponse;
  try {
    const vectors: Float32Array[] = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      vectors.push(...(await embedBatch(texts.slice(i, i + BATCH_SIZE))));
    }
    response = { id, vectors };
  } catch (reason) {
    response = { id, error: String(reason) };
  }
  parentPort?.postMessage(response);
});
