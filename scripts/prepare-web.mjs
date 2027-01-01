import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "dist");
// A failed preload can survive a WebKit reload. Keep the executable entry
// script as the only request for the bundle so the next load can retry it.
const preload = /<link\b(?=[^>]*\brel="preload")(?=[^>]*\bas="script")(?=[^>]*\bhref="\/_expo\/static\/js\/web\/entry-[^"]+\.js")[^>]*>/g;
for (const file of await readdir(root, { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const target = join(root, file);
  const html = await readFile(target, "utf8");
  const updated = html.replace(preload, "");
  if (html !== updated) await writeFile(target, updated);
}
