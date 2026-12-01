// Boost make.fun's newest posts on X — validation entrypoint.
// Reads POSTS.json next to this file, validates the post list, and writes
// a deterministic validation.json. No time, no randomness, no environment
// values appear anywhere in the output: the same POSTS.json always yields
// byte-identical output.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoDir = dirname(fileURLToPath(import.meta.url));
const postsPath = join(repoDir, "POSTS.json");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(postsPath, "utf8");
} catch {
  fail("POSTS.json not found");
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof data !== "object" || data === null || Array.isArray(data)) {
  fail("POSTS.json must be a JSON object");
}

const posts = (data as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be a list');
}

if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, got ${posts.length}`);
}

const pattern = /^https:\/\/x\.com\/([^/]+)\/status\/(\d+)$/;
const accounts = new Set<string>();
const seen = new Set<string>();

for (const post of posts) {
  if (typeof post !== "string") {
    fail("every post must be a string");
  }
  const match = pattern.exec(post);
  if (match === null) {
    fail(`invalid post URL: ${post}`);
  }
  accounts.add(match[1]);
  if (seen.has(post)) {
    fail(`duplicate post URL: ${post}`);
  }
  seen.add(post);
}

if (accounts.size !== 1) {
  fail("all posts must be from the same account");
}

const account = [...accounts][0];

const validation = {
  ok: true,
  count: posts.length,
  posts,
  account,
  platform: "x",
};

const outDir =
  process.env.OUTPUT_DIR || join(process.cwd(), "output");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "validation.json"), JSON.stringify(validation, null, 2) + "\n", "utf8");

console.log(`Validated ${posts.length} post(s) from @${account} on X.`);
