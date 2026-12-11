import { run } from "./run";

export interface Job {
  id: number;
  snapshot: string;
  request: string;
  item: string;
}

self.onmessage = ({ data }: MessageEvent<Job>) => {
  self.postMessage({ id: data.id, outcome: run(data.snapshot, data.request, data.item) });
};
