import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text());
  });
  p.setDefaultTimeout(7500);
  const pass = randomBytes(16).toString("hex"),
    login = "qa-" + randomBytes(8).toString("hex");
  const creds = async () => {
    await p.fill("input[name=login]", login);
    await p.fill("input[name=password]", pass);
    await p.click("form .primary");
  };
  const nav = async (i) => p.locator("header nav button").nth(i).click();
  const signout = async () => {
    await nav(6);
    await p.click(".setting:last-child button");
    await p.click("dialog .primary");
    await p.waitForSelector(".login form");
  };
  await p.goto("http://127.0.0.1:3020/");
  await p.waitForSelector(".total", { timeout: 16000 });
  await signout();
  await p.click(".login .link");
  await p.fill("input[name=name]", "Тестовый профиль");
  await creds();
  await p.waitForSelector(".setting");
  await nav(5);
  await p.click(".lead .primary");
  await p.fill("input[name=label]", "Учебный резерв");
  await p.fill("input[name=amount]", "1000");
  await p.click("dialog .primary");
  await p.locator(".goal").nth(3).waitFor();
  await p.locator(".goal .ghost").last().click();
  await p.fill("input[name=amount]", "1000");
  await p.click("dialog .primary");
  await p.getByText("Цель достигнута", { exact: true }).waitFor();
  await signout();
  await creds();
  await nav(5);
  assert.equal(
    await p.locator(".goal .ghost").last().innerText(),
    "Цель достигнута",
  );
  await nav(3);
  await p.selectOption("select[aria-label=Период]", "7");
  await p.locator(".bar").first().click();
  assert.equal(
    await p.locator("input[type=date]").first().inputValue(),
    "2026-12-07",
  );
  await p.keyboard.press("Control+k");
  await p.fill("dialog input", "Самокат");
  await p.click("dialog .link");
  assert.equal(await p.inputValue("[type=search]"), "Самокат");
  await nav(4);
  await p.locator(".bar").first().click();
  await p.locator("dialog[open] .setting").first().waitFor();
  await p.keyboard.press("Escape");
  await signout();
  await ctx.close();
  assert.deepEqual(errs, []);
  console.log(
    "Registration, complete goal, login, 7-day filter, Ctrl+K, portfolio OK",
  );
} finally {
  await b.close();
}

