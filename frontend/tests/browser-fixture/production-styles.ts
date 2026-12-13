import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Page } from "@playwright/test";

export async function productionStyles(page: Page) {
  const directory = path.join(process.cwd(), ".next", "static", "chunks");
  const files = (await readdir(directory)).filter(name => name.endsWith(".css"));
  if (!files.length) throw new Error("Run npm run build before styled dashboard tests.");
  const styles = (await Promise.all(files.map(name => readFile(path.join(directory, name), "utf8")))).join("\n");
  // The component fixture has no Next.js font server. Use the normal fallback
  // font stack while retaining production tokens, layouts and responsive rules.
  await page.addStyleTag({ content: styles.replace(/@font-face\s*\{[^}]*\}/g, "") });
}
