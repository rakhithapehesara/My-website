// Copies every website file from the repository root into the publish folder.
// New pages and images added to the root are picked up automatically.
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const out = process.argv[2] ?? "dist";
const notPartOfSite = new Set([
  "dist",
  "node_modules",
  "db",
  "netlify",
  "scripts",
  "netlify.toml",
  "package.json",
  "package-lock.json",
  "drizzle.config.ts",
]);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of await readdir(".")) {
  if (name.startsWith(".") || notPartOfSite.has(name)) continue;
  await cp(name, join(out, name), { recursive: true });
}
