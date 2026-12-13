import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:3020";
const auth = {
  login: "restart" + randomBytes(8).toString("hex"),
  password: randomBytes(18).toString("hex"),
};
const send = async (data, cookie = "") => {
  let res = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "content-type": "application/json", cookie },
    body: JSON.stringify(data),
  });
  assert.equal(res.status, 200);
  return [
    res.headers.get("set-cookie")?.split(";")[0],
    (await res.json()).user,
  ];
};
const [cookie] = await send({ action: "register", name: "Тест", ...auth });
await send(
  { action: "goal", title: "После перезапуска", target: 100000, version: 0 },
  cookie,
);
await send({ action: "logout" }, cookie);
console.log("Restart the server now");
let online = true;
for (let i = 0; i < 240; i++) {
  await delay(1000);
  try {
    await fetch(origin);
    if (!online) break;
  } catch {
    online = false;
  }
}
assert.ok(!online);
const [newCookie, u] = await send({ action: "login", ...auth });
assert.equal(u.wallet.goals.at(-1).title, "После перезапуска");
await send({ action: "logout" }, newCookie);
console.log("PGlite restart verified");
