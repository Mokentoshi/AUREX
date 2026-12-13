import { chromium, request } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
const url = "http://127.0.0.1:3020";
await mkdir("qa", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const p = await ctx.newPage();
const errors = [];
p.setDefaultTimeout(7500);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 120));
});
const click = (s) => p.locator(s).first().click();
const nav = (i) => p.locator("header nav button").nth(i).click();
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(780);
  await p.screenshot({
    path: "qa/" + name + ".png",
    fullPage: ["dashboard", "analytics", "portfolio"].includes(name),
  });
};
const axe = async (name) => {
  let { violations } = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const x of violations)
    errors.push([name, x.id, x.nodes[0].target, x.nodes[0].failureSummary]);
};
const api = async (client, data, expected = 200, Origin = url) => {
  const r = await client.post(url + "/api", { headers: { Origin }, data });
  const j = await r.json();
  assert.equal(
    r.status(),
    expected,
    JSON.stringify([data.action, r.status(), expected, j.error]),
  );
  return j.user;
};
try {
  await p.goto(url);
  await p.waitForSelector(".trend .big", { timeout: 15000 });
  console.log("First visit OK");
  for (const [i, name] of [
    "dashboard",
    "cards",
    "transactions",
    "analytics",
    "portfolio",
    "goals",
    "security",
  ].entries()) {
    await nav(i);
    await p.mouse.move(0, 0);
    await shot(name);
    await axe(name);
    for (const width of [
      320, 375, 390, 600, 768, 821, 1024, 1152, 1280, 1920, 2560,
    ]) {
      await p.setViewportSize({ width, height: 844 });
      if (width === 390 && [0, 1, 5].includes(i)) {
        await shot("phone-" + name);
        await axe("phone-" + name);
      }
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push([name, width, "overflow"]);
    }
    await p.setViewportSize({ width: 1440, height: 1000 });
  }
  console.log("layouts and axe", JSON.stringify(errors).slice(0, 1100));
  await nav(0);
  await click(".total");
  await p.waitForSelector("dialog[open] .setting");
  await axe("balance");
  await p.keyboard.press("Escape");
  await click(".segments button");
  await p.locator(".plot").press("ArrowLeft");
  assert.equal(await p.locator(".plot").getAttribute("aria-valuenow"), "6");
  await click(".currency");
  await p.locator("dialog[open] button.setting").nth(1).click();
  assert.match(await p.locator(".big").innerText(), /\$/);
  await click(".trendTop .inline button[aria-label]");
  assert.doesNotMatch(await p.locator(".big").innerText(), /\d/);
  await click(".trendTop .inline button[aria-label]");
  await click(".switch button:last-child");
  assert.match(await p.locator(".plastic").innerText(), /9264/);
  await click(".switch button:first-child");
  await click(".actions button");
  await axe("freeze");
  await click("dialog .primary");
  await p.waitForSelector(".plastic.frozen");
  await p.reload();
  await p.waitForSelector(".plastic.frozen");
  assert.match(await p.locator(".big").innerText(), /\$/);
  await click(".legend button");
  await p.waitForSelector(".filters");
  assert.ok(await p.locator(".filters select").nth(1).inputValue());
  assert.equal(
    await p.locator("input[type=date]").first().inputValue(),
    "2026-11-14",
  );
  await click(".filters .link");
  await p.locator("[type=search]").fill("Ozon");
  assert.match(await p.locator(".rows button").first().innerText(), /Ozon/);
  await click(".rows button");
  await p.waitForSelector("dialog .big");
  await p.keyboard.press("Escape");
  let download = p.waitForEvent("download");
  await click(".panel .ghost");
  assert.match((await download).suggestedFilename(), /USD.csv/);
  await nav(1);
  await click(".lead .primary");
  await p.fill("input[name=label]", "Учебная");
  await click("dialog .primary");
  await p.locator(".plastic").nth(2).waitFor();
  await nav(5);
  await click(".goal .ghost");
  await p.fill("[name=amount]", "100,50");
  await click("dialog .primary");
  await p.locator(".below p").filter({ hasText: "9045.00" }).waitFor();
  await p.setViewportSize({ width: 320, height: 680 });
  await click("header .mobile");
  await click(".side nav button");
  await p.waitForSelector(".trend");
  await click("header .mobile");
  await p.locator(".side nav button").last().click();
  await click("button[role=switch]");
  await click(".setting:last-child button");
  await click("dialog .primary");
  await p.waitForSelector(".login form");
  await axe("login");
  await click(".demoLogin .actions button:last-child");
  await p.waitForSelector(".readonly");
  await click("header .mobile");
  await p.locator(".side nav button").nth(1).click();
  assert.equal(await p.locator(".primary").first().isDisabled(), true);
  await p.request.post(url + "/api", {
    headers: { Origin: url },
    data: { action: "logout" },
  });
  console.log("UI journeys OK");
  const client = ctx.request,
    other = await request.newContext();
  const auth = {
    login: "qa" + randomBytes(8).toString("hex"),
    password: randomBytes(16).toString("hex"),
  };
  const op = { action: "deposit", amount: 12345, index: 0, version: 0 };
  await api(client, op, 401);
  await api(client, { action: "status" }, 403, "https://example.invalid");
  await api(
    client,
    { action: "register", ...auth, name: "Тест", role: "owner" },
    400,
  );
  const first = await api(client, {
    action: "register",
    ...auth,
    name: "Тест",
  });
  assert.ok(!first.secret && first.role === "owner");
  await api(client, { ...op, amount: -1 }, 400);
  await api(client, { ...op, amount: 20000000 }, 400);
  const after = await api(client, op);
  assert.equal(first.wallet.cash - after.wallet.cash, op.amount);
  assert.equal(
    after.wallet.goals[0].saved - first.wallet.goals[0].saved,
    op.amount,
  );
  await api(client, op, 409);
  const goal = await api(client, {
    action: "goal",
    title: "Тестовая цель",
    target: 1000,
    version: 1,
  });
  assert.equal(goal.wallet.goals.at(-1).title, "Тестовая цель");
  const changed = await api(client, {
    action: "card",
    id: "4829",
    limit: 50500,
    online: false,
    frozen: true,
    version: 2,
  });
  assert.equal(changed.wallet.cards[0].limit, 50500);
  const secure = await api(client, {
    action: "timeout",
    minutes: 5,
    version: 3,
  });
  assert.equal(secure.wallet.timeout, 5);
  await api(
    other,
    { action: "login", ...auth, password: auth.password + "x" },
    401,
  );
  const again = await api(other, { action: "login", ...auth });
  assert.equal(again.wallet.cash, after.wallet.cash);
  assert.equal(again.sessions, 2);
  await api(client, { action: "revoke" });
  assert.equal(await api(other, { action: "status" }), null);
  await api(other, { action: "demo", viewer: true });
  await api(other, op, 403);
  await api(client, { action: "logout" });
  assert.equal(await api(client, { action: "status" }), null);
  await other.dispose();
  console.log("Auth, roles, validation, version, session revocation OK");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
