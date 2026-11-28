// doppio-poster-entry: program/v1 entrypoint (Node 22, standard library only).
// The entry itself is the X post named in POST.json. This program has one job:
// put a copy of POST.json where the grader looks for it, in /output.
// It reads nothing else, writes nothing else, and stays quiet on success.
// The placeholder POST.json ships with the starter is not a real post address,
// so the gate refuses this entry until POST.json names the real X post.
//
// Local check, mirroring the grader:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const sourcePath = join(botDir, 'POST.json');
const targetPath = join(outDir, 'POST.json');

mkdirSync(outDir, { recursive: true });

let payload: Buffer;
try {
  payload = readFileSync(sourcePath);
} catch (err) {
  console.error(`doppio-poster-entry: cannot read ${sourcePath}: ${(err as Error).message}`);
  process.exit(1);
}

try {
  JSON.parse(payload.toString('utf8'));
} catch {
  console.error(`doppio-poster-entry: ${sourcePath} is not valid JSON, refusing to copy it`);
  process.exit(1);
}

writeFileSync(targetPath, payload);

// Verify the copy before reporting success: the grader runs this program
// twice and requires byte-identical output, so a short or partial write
// must fail loudly here instead of passing silently.
const written = readFileSync(targetPath);
if (!written.equals(payload)) {
  console.error(`doppio-poster-entry: ${targetPath} does not match ${sourcePath} after copying`);
  process.exit(1);
}
