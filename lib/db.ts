import { randomBytes, createHash, timingSafeEqual, scrypt } from "node:crypto";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import { seed, Profile } from "./finance";
import { RequestData } from "./contract";
type Row = Record<string, unknown>;
type Query = (sql: string, args?: Array<string | number>) => Promise<Row[]>;
declare global {
  var aurexDB: Promise<Query> | undefined;
}
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const id = () => randomBytes(32).toString("hex");
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const derive = (secret: string, salt: string) =>
  new Promise<Buffer>((ok, fail) =>
    scrypt(
      secret,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (e, v) => (e ? fail(e) : ok(v)),
    ),
  );
async function connect(): Promise<Query> {
  let query: Query;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    query = async (sql, args) => (await db.query(sql, args)).rows;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = resolve(".data", "aurex");
    await mkdir(dir, { recursive: true });
    const db = new PGlite(dir);
    query = async (sql, args) => (await db.query<Row>(sql, args)).rows;
  }
  for (const sql of [
    "CREATE TABLE IF NOT EXISTS ax_users(uid text PRIMARY KEY, login text UNIQUE, name text NOT NULL, role text NOT NULL CHECK(role IN ('owner','viewer')), secret text, wallet jsonb NOT NULL, version int NOT NULL DEFAULT 0, created timestamptz NOT NULL DEFAULT now(),CHECK((login IS NULL)=(secret IS NULL)))",
    "CREATE TABLE IF NOT EXISTS ax_sessions(hash text PRIMARY KEY,uid text NOT NULL REFERENCES ax_users ON DELETE CASCADE,seen timestamptz NOT NULL DEFAULT now(),expires timestamptz NOT NULL DEFAULT now()+ interval '12 hours')",
    "CREATE INDEX IF NOT EXISTS ax_account ON ax_sessions(uid)",
    "CREATE TABLE IF NOT EXISTS ax_attempts(key text PRIMARY KEY,n int NOT NULL,started timestamptz NOT NULL DEFAULT now())",
  ])
    await query(sql);
  return query;
}
async function throttle(db: Query, k: string, max: number) {
  const [result] = await db(
    "INSERT INTO ax_attempts(key,n) VALUES($1,1) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN ax_attempts.started<now()-interval '5 min' THEN 1 ELSE ax_attempts.n+1 END, started=CASE WHEN ax_attempts.started<now()-interval '5 min' THEN now() ELSE ax_attempts.started END RETURNING n",
    [digest(k)],
  );
  if (Number(result.n) > max)
    throw new Problem(429, "Слишком много попыток. Повторите через 5 минут.");
}
export async function execute(
  op: RequestData,
  current: string,
  expected: string | null,
) {
  const db = await (globalThis.aurexDB ??= connect());
  let hash = digest(current),
    token: string | undefined;
  if (op.action === "logout") {
    await db("DELETE FROM ax_sessions WHERE hash=$1", [hash]);
    return { user: null, token: "" };
  }
  if (
    op.action === "register" ||
    op.action === "login" ||
    op.action === "demo"
  ) {
    let uid = id();
    await db("DELETE FROM ax_sessions WHERE expires<now()");
    await db(
      "DELETE FROM ax_users WHERE login IS NULL AND created<now()-interval '1 day' AND NOT EXISTS(SELECT 1 FROM ax_sessions WHERE ax_sessions.uid=ax_users.uid)",
    );
    if (op.action === "demo") {
      await throttle(db, "demo-limit", 60);
      await db(
        "INSERT INTO ax_users(uid,name,role,wallet) VALUES($1,$2,$3,$4)",
        [
          uid,
          op.viewer ? "Анна Волкова" : "Алексей Волков",
          op.viewer ? "viewer" : "owner",
          JSON.stringify(seed()),
        ],
      );
    } else {
      await throttle(db, "global-auth", 40);
      await throttle(db, "user:" + op.login, 8);
      if (op.action === "register") {
        const salt = id(),
          encoded =
            salt + ":" + (await derive(op.password, salt)).toString("hex");
        const made = await db(
          "INSERT INTO ax_users(uid,name,role,login,secret,wallet) VALUES($1,$2,'owner',$3,$4,$5) ON CONFLICT(login) DO NOTHING RETURNING uid",
          [uid, op.name, op.login, encoded, JSON.stringify(seed())],
        );
        if (!made.length)
          throw new Problem(
            409,
            "Не удалось создать профиль. Выберите другой логин.",
          );
      } else {
        const [account] = await db(
          "SELECT uid,secret FROM ax_users WHERE login=$1",
          [op.login],
        );
        const [salt, expected] = String(
          account?.secret || id() + ":" + id() + id(),
        ).split(":");
        if (
          !timingSafeEqual(
            await derive(op.password, salt),
            Buffer.from(expected, "hex"),
          ) ||
          !account
        )
          throw new Problem(401, "Проверьте логин и пароль.");
        uid = String(account.uid);
      }
    }
    token = id();
    await db("DELETE FROM ax_sessions WHERE hash=$1", [hash]);
    hash = digest(token);
    await db("INSERT INTO ax_sessions(hash,uid) VALUES($1,$2)", [hash, uid]);
  }
  const [row] = await db(
    "UPDATE ax_sessions s SET seen=now() FROM ax_users u WHERE s.hash=$1 AND s.uid=u.uid AND s.expires>now() AND s.seen>now()-(u.wallet->>'timeout')::int*interval '1 minute' RETURNING u.uid,u.name,u.role,u.wallet,u.version,u.login",
    [hash],
  );
  if (!row) {
    if (op.action === "status") return { user: null };
    throw new Problem(401, "Сессия истекла. Войдите снова.");
  }
  const uid = String(row.uid);
  if (
    expected &&
    (op.action === "revoke" || "version" in op) &&
    expected !== digest(uid)
  )
    throw new Problem(
      409,
      "Профиль изменён в другой вкладке. Обновите страницу.",
    );
  const user: Profile = {
    ref: digest(uid),
    name: String(row.name),
    role: row.role as Profile["role"],
    login: row.login as string | null,
    wallet: row.wallet as Profile["wallet"],
    version: Number(row.version),
    sessions: 1,
  };
  if (op.action === "revoke")
    await db("DELETE FROM ax_sessions WHERE uid=$1 AND hash<>$2", [uid, hash]);
  if ("version" in op) {
    if (user.role !== "owner")
      throw new Problem(403, "Наблюдателю доступен только просмотр.");
    if (user.version !== op.version)
      throw new Problem(409, "Данные изменились. Обновите страницу.");
    const w = user.wallet;
    let text = "";
    switch (op.action) {
      case "issue": {
        if (w.cards.length >= 6)
          throw new Problem(400, "Доступно до шести демо-карт.");
        const last = String(7000 + w.cards.length);
        w.cards.push({
          id: last,
          label: op.label,
          frozen: false,
          limit: 10000000,
          online: true,
        });
        text = "Создана демо-карта • " + last;
        break;
      }
      case "card": {
        const c = w.cards.find((x) => x.id === op.id);
        if (!c) throw new Problem(404, "Карта не найдена.");
        Object.assign(c, {
          frozen: op.frozen,
          online: op.online,
          limit: op.limit,
        });
        text = "Настройки карты • " + c.id + " обновлены";
        break;
      }
      case "goal":
        if (w.goals.length >= 20)
          throw new Problem(400, "Лимит целей достигнут.");
        w.goals.push({ title: op.title, target: op.target, saved: 0 });
        text = "Новая цель · " + op.title;
        break;
      case "deposit": {
        const g = w.goals[op.index];
        if (!g || g.saved + op.amount > g.target || op.amount > w.cash)
          throw new Problem(400, "Проверьте остаток цели и доступную сумму.");
        g.saved += op.amount;
        w.cash -= op.amount;
        text =
          g.title +
          " · +" +
          (op.amount / 100).toFixed(2) +
          " ₽ из доступных средств";
        break;
      }
      case "timeout":
        w.timeout = op.minutes;
        text = "Выход через " + op.minutes + " мин бездействия";
    }
    w.changes = [{ text, at: new Date().toISOString() }, ...w.changes].slice(
      0,
      40,
    );
    const result = await db(
      "UPDATE ax_users SET wallet=$1,version=version+1 WHERE uid=$2 AND version=$3 RETURNING version",
      [JSON.stringify(w), uid, op.version],
    );
    if (!result.length)
      throw new Problem(409, "Конфликт изменений. Обновите страницу.");
    user.version++;
  }
  const [count] = await db(
    "SELECT count(*) AS n FROM ax_sessions WHERE uid=$1 AND expires>now() AND seen>now()-$2::int*interval '1 minute'",
    [uid, user.wallet.timeout],
  );
  user.sessions = Number(count.n);
  return { user, token };
}
