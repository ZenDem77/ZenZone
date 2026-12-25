import { parentPort } from 'node:worker_threads';
import { KINDS } from './simulate.mjs';

parentPort.on('message', ({ kind, ...options }) => parentPort.postMessage(KINDS[kind](options)));
