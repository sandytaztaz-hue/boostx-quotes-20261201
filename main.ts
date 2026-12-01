import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const repoDir = dirname(fileURLToPath(import.meta.url));
const postsPath = join(repoDir, "POSTS.json");

let raw: string;
try {
  raw = readFileSync(postsPath, "utf8");
} catch {
  fail(`could not read POSTS.json at ${postsPath}`);
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof data !== "object" || data === null || !("posts" in data)) {
  fail('POSTS.json must be a JSON object with a "posts" key');
}

const posts = (data as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be a list of X post URLs');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`expected between 1 and 4 posts, found ${posts.length}`);
}

const pattern = /^https:\/\/x\.com\/([^/]+)\/status\/(\d+)$/;
let account: string | null = null;
const seen = new Set<string>();
for (const entry of posts) {
  if (typeof entry !== "string") {
    fail("every post entry must be a string URL");
  }
  if (seen.has(entry)) {
    fail(`duplicate post URL listed twice: ${entry}`);
  }
  seen.add(entry);
  const match = pattern.exec(entry);
  if (!match) {
    fail(`not a valid X status URL (expected https://x.com/<handle>/status/<digits>): ${entry}`);
  }
  const handle = match[1];
  if (account === null) {
    account = handle;
  } else if (handle !== account) {
    fail(`all posts must share one account, found ${handle} and ${account}`);
  }
}

const outputDir = process.env.OUTPUT_DIR || join(process.cwd(), "output");
mkdirSync(outputDir, { recursive: true });

const report = {
  ok: true,
  count: posts.length,
  posts,
  account,
  platform: "x",
  checked_at: new Date().toISOString(),
};
writeFileSync(join(outputDir, "validation.json"), JSON.stringify(report, null, 2) + "\n");

console.log(`Validated ${posts.length} quote posts from @${account}.`);
