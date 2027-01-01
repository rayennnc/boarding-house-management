import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import type { Terminal } from '../owners/owner-input.js';

/** the operator pressed Ctrl+C or Ctrl+D instead of answering */
export class Cancelled extends Error {}

export function openTerminal(): Terminal & { close(): void } {
  let hidden = false;
  // readline echoes what is typed to its output, so this output can be muted
  const output = new Writable({
    write(chunk: Buffer, _encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  // without the width, editing an answer that wraps to a second row garbles it
  Object.assign(output, { columns: process.stdout.columns });
  const lines = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0, // an arrow key must not bring back an earlier answer
  });
  const closed = new Promise<never>((_resolve, reject) => {
    lines.once('close', () => reject(new Cancelled()));
  });
  // closing after the last question is not an error
  closed.catch(() => {});
  lines.on('SIGINT', () => lines.close());

  const ask = (question: string) =>
    Promise.race([closed, lines.question(question)]);

  return {
    ask,
    async askHidden(question) {
      process.stdout.write(question);
      hidden = true;
      try {
        return await ask('');
      } finally {
        hidden = false;
        process.stdout.write('\n');
      }
    },
    say: (line) => console.log(line),
    close: () => lines.close(),
  };
}
