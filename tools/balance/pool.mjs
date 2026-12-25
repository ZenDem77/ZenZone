import os from 'node:os';
import { Worker } from 'node:worker_threads';

const WORKER = new URL('./worker.mjs', import.meta.url);

export const runAll = async (jobs) => {
  const results = new Array(jobs.length);
  let next = 0;
  const work = () => new Promise((resolve, reject) => {
    const worker = new Worker(WORKER);
    const give = () => {
      if (next >= jobs.length) {
        worker.terminate();
        resolve();
        return;
      }
      const index = next++;
      worker.once('message', (result) => {
        results[index] = result;
        give();
      });
      worker.postMessage(jobs[index]);
    };
    worker.once('error', reject);
    give();
  });
  await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(1, Math.floor(os.availableParallelism() * 0.7))) }, work));
  return results;
};
