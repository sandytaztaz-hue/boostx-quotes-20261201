// main.ts — entrypoint for the boost-x-daily-20261201-0600 entry.
//
// Reads POSTS.json from this repository's root, checks it holds a list of
// one to four of our own X post addresses, and copies the file byte-for-byte
// into the output directory (MAKEFUN_OUTPUT_DIR, or ./output when unset).
// Exits 0 silently on success and 1 with an error message on failure.
// Node 22, standard library only; no network access.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const postsPath = join(repoRoot, "POSTS.json");
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(repoRoot, "output");
const outPath = join(outDir, "POSTS.json");

// An X post address: https://x.com/<handle>/status/<digits>.
// The twitter.com spelling of the same address is accepted as well, as is
// the /i/web/status/<digits> form X's web client copies.
const postAddress =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]+\/status\/[0-9]+|i\/web\/status\/[0-9]+)$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(postsPath);
} catch {
  fail(`cannot read ${postsPath}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be a JSON object with a "posts" array');
}

const posts = (parsed as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must be a JSON object with a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must name 1 to 4 posts, got ${posts.length}`);
}
for (const entry of posts) {
  if (typeof entry !== "string" || !postAddress.test(entry)) {
    fail(`not an X post address: ${String(entry)}`);
  }
}

try {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, raw);
} catch {
  fail(`cannot write ${outPath}`);
}
