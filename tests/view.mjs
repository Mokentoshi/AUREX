import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 1010 } });
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 200));
});
await p.goto("http://127.0.0.1:3020/");
await p
  .waitForSelector(".big", { timeout: 8500 })
  .catch(async () =>
    console.log((await p.locator("body").innerText()).slice(0, 200)),
  );
await p.waitForTimeout(1000);
await sharp(await p.screenshot())
  .resize(1150)
  .jpeg({ quality: 90 })
  .toFile("qa/view.jpg");
await b.close();
