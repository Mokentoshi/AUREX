import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdir, copyFile } from "node:fs/promises";
import sharp from "sharp";
await mkdir("docs/behance", { recursive: true });
for (const n of [
  "dashboard",
  "cards",
  "analytics",
  "portfolio",
  "goals",
  "security",
  "transactions",
  "phone-dashboard",
  "phone-cards",
  "phone-goals",
])
  await copyFile("qa/" + n + ".png", "docs/" + n + ".png");
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto(pathToFileURL(resolve("docs/case.html")).href);
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((x) => x.decode()));
  });
  const shots = await p.locator("section").all();
  for (const [i, s] of shots.entries()) {
    const dest = "docs/behance/" + String(i + 1).padStart(2, "0") + ".png";
    await s.screenshot({ path: dest });
  }
  await p.evaluate(() => scrollTo(0, 0));
  const full = await p.screenshot({ fullPage: true, path: "docs/AUREX.png" });
  await sharp(full).resize(300).toFile("qa/story.png");
  console.log(
    "Case",
    shots.length,
    "panels",
    await p.evaluate(() => [
      document.body.scrollWidth,
      document.body.scrollHeight,
    ]),
  );
  await p.setViewportSize({ width: 375, height: 844 });
  console.log(
    "Mobile width",
    await p.evaluate(() => document.body.scrollWidth),
  );
} finally {
  await b.close();
}
