#!/usr/bin/env node
/**
 * frame.mjs - one wireframe frame as a picture and its text, so nobody reads the whole 500 KB file.
 *
 *   npm run frame -- reader          saves .smoke/frame-reader.png and prints the frame's lines
 *   npm run frame                    lists the frame ids
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "docs/design/ui-redesign/wireframes.html");
const id = process.argv[2];

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(pathToFileURL(SOURCE).href);
  const figure = id ? page.locator(`figure[id="${id}"]`) : null;
  if (!figure || (await figure.count()) !== 1) {
    const ids = await page.locator("figure[id]").evaluateAll((nodes) => nodes.map((n) => n.id));
    console.log(id ? `No frame "${id}". Frames:` : "Frames:", ids.join(" "));
    process.exitCode = id ? 1 : 0;
  } else {
    fs.mkdirSync(path.join(ROOT, ".smoke"), { recursive: true });
    const picture = path.join(ROOT, ".smoke", `frame-${id}.png`);
    await figure.screenshot({ path: picture });
    console.log(await figure.innerText());
    console.log(`\npicture: ${path.relative(ROOT, picture)}`);
  }
} finally {
  await browser.close();
}
