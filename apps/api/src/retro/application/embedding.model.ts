import { join } from "node:path";
import { Worker } from "node:worker_threads";

export interface EmbedRequest {
  id: number;
  texts: string[];
}

export type EmbedResponse =
  | { id: number; vectors: Float32Array[] }
  | { id: number; error: string };

interface PendingRequest {
  resolve: (vectors: Float32Array[]) => void;
  reject: (reason: Error) => void;
}

/** With the loading of the model, which takes a few seconds. */
const ANSWER_TIMEOUT_MS = 20_000;
/** The model takes almost 1 GB of memory, so it leaves when nobody needs it. */
const IDLE_TIMEOUT_MS = 15 * 60_000;

/** Turns texts into vectors that are close for texts with a similar meaning. */
export class EmbeddingModel {
  private worker: Worker | null = null;
  private idleTimer?: NodeJS.Timeout;
  private nextId = 0;
  private pending = new Map<number, PendingRequest>();

  constructor(private directory: string) {}

  /** Loads the model, unless it is there already. */
  load(): Worker {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(
      () => this.stop("The model was idle"),
      IDLE_TIMEOUT_MS,
    ).unref();
    if (this.worker) return this.worker;

    const worker = new Worker(join(__dirname, "embedding.worker.js"), {
      workerData: { directory: this.directory },
    });
    worker.on("message", (response: EmbedResponse) => {
      const request = this.pending.get(response.id);
      if ("vectors" in response) request?.resolve(response.vectors);
      else request?.reject(new Error(response.error));
    });
    worker.on("error", (reason) => {
      if (this.worker === worker) this.stop(String(reason));
    });
    worker.unref();
    this.worker = worker;
    return worker;
  }

  async embed(texts: string[]): Promise<Float32Array[]> {
    const worker = this.load();
    const id = this.nextId++;
    const timeout = setTimeout(
      () => this.stop("The model did not answer in time"),
      ANSWER_TIMEOUT_MS,
    );
    try {
      return await new Promise((resolve, reject) => {
        this.pending.set(id, { resolve, reject });
        const request: EmbedRequest = { id, texts };
        worker.postMessage(request);
      });
    } finally {
      clearTimeout(timeout);
      this.pending.delete(id);
    }
  }

  /** The next request starts the model again. */
  stop(reason: string) {
    clearTimeout(this.idleTimer);
    void this.worker?.terminate();
    this.worker = null;
    for (const { reject } of this.pending.values()) reject(new Error(reason));
  }
}
