// Doppio poster entrypoint.
//
// The whole job is a short relay: take the POST.json the coordinator
// left in the bot directory, check that it is genuine JSON, and drop
// an identical copy into the output directory. A clean run prints
// nothing at all; any problem is reported on stderr and the process
// exits with code 1.
//
// Only the Node standard library is used, so there is nothing to
// install before running this file.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Where the input lives, and where the copy goes. Both can be moved
// with environment variables; the defaults match the harness layout.
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const POST_FILENAME = "POST.json";

// Report a fatal problem and stop. The `never` return type tells
// TypeScript that execution does not continue past this call.
function die(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

// Read POST.json from the bot directory and confirm it parses as
// JSON. Returns the raw text unchanged so the copy stays byte-equal.
function readPost(): string {
  const sourcePath = join(BOT_DIR, POST_FILENAME);

  let raw: string;
  try {
    raw = readFileSync(sourcePath, "utf8");
  } catch (err) {
    die(`cannot read ${sourcePath}: ${(err as Error).message}`);
  }

  try {
    JSON.parse(raw);
  } catch (err) {
    die(`invalid JSON in ${sourcePath}: ${(err as Error).message}`);
  }

  return raw;
}

// Copy the validated text into the output directory, creating that
// directory first if the harness has not made it yet. The copy is
// written verbatim, so the output is byte-identical to the input.
// The gate rejects an entry whose POST.json does not point at a
// real X post, so the URL is checked before anything is published.
// A payload without a proper post address is a coordinator mistake,
// not something to copy onward: stop loudly instead of shipping a
// file the gate will throw away.
function assertPostUrl(raw: string): string {
  const payload: unknown = JSON.parse(raw);
  const url =
    typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>).url
      : undefined;
  if (typeof url !== "string" || !url.startsWith("https://x.com/")) {
    die("POST.json url is not a real x.com post address");
  }
  return url;
}

function publish(raw: string): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const targetPath = join(OUTPUT_DIR, POST_FILENAME);
  try {
    writeFileSync(targetPath, raw, "utf8");
  } catch (err) {
    die(`cannot write ${targetPath}: ${(err as Error).message}`);
  }
}

function main(): void {
  const raw = readPost();
  // Validate the post address before publishing the copy.
  assertPostUrl(raw);
  publish(raw);
}

main();
