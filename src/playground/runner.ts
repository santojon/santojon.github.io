import type { Job } from "./engine.worker";
import type { Outcome } from "./run";

/** How a run ended: with the engine's outcome, stopped, failed, or replaced by a newer run. */
export type RunEnd =
  | { readonly kind: "done"; readonly outcome: Outcome }
  | { readonly kind: "stopped"; readonly reason: "time" | "cancel" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "replaced" };

export interface Runner {
  run(snapshot: string, request: string, item: string): Promise<RunEnd>;
  cancel(): void;
}

export const TIME_LIMIT_MS = 5000;

interface Pending {
  id: number;
  finish: (end: RunEnd) => void;
  timer: ReturnType<typeof setTimeout>;
}

/** Runs the engine in a worker, one run at a time. Stopping a run terminates the worker; the
 *  next run starts a new one. */
export function createRunner(): Runner {
  let worker: Worker | undefined;
  let pending: Pending | undefined;
  let lastId = 0;

  function settle(id: number, end: RunEnd) {
    if (pending?.id !== id) return;
    clearTimeout(pending.timer);
    const { finish } = pending;
    pending = undefined;
    finish(end);
  }

  function halt(end: RunEnd) {
    worker?.terminate();
    worker = undefined;
    if (pending) settle(pending.id, end);
  }

  function spawn(): Worker {
    const created = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    created.onmessage = ({ data }: MessageEvent<{ id: number; outcome: Outcome }>) =>
      settle(data.id, { kind: "done", outcome: data.outcome });
    created.onerror = (event) => halt({ kind: "failed", message: event.message });
    return created;
  }

  function run(snapshot: string, request: string, item: string): Promise<RunEnd> {
    if (pending) settle(pending.id, { kind: "replaced" });
    worker ??= spawn();
    const job: Job = { id: ++lastId, snapshot, request, item };
    const target = worker;
    return new Promise((finish) => {
      const timer = setTimeout(() => halt({ kind: "stopped", reason: "time" }), TIME_LIMIT_MS);
      pending = { id: job.id, finish, timer };
      target.postMessage(job);
    });
  }

  return { run, cancel: () => halt({ kind: "stopped", reason: "cancel" }) };
}
