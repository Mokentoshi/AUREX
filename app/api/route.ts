import { NextRequest, NextResponse } from "next/server";
import { execute, Problem } from "../../lib/db";
import { schema } from "../../lib/contract";
export const runtime = "nodejs";
const origin = process.env.APP_ORIGIN || "http://127.0.0.1:3020";
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: NextRequest) {
  if (
    req.headers.get("origin") !== origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({ error: "Недопустимый источник." }, 403);
  if (
    !req.headers.has("content-length") ||
    Number(req.headers.get("content-length")) > 4096
  )
    return json({ error: "Запрос слишком большой." }, 413);
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success)
    return json({ error: "Проверьте формат полей и сумму." }, 400);
  try {
    const { user, token } = await execute(
      data.data,
      req.cookies.get("ax_session")?.value || "",
      req.headers.get("x-aurex-profile"),
    );
    const res = json({ user });
    if (token !== undefined)
      res.cookies.set("ax_session", token, {
        path: "/",
        httpOnly: true,
        secure: origin.startsWith("https:"),
        sameSite: "strict",
        maxAge: token ? 43200 : 0,
      });
    return res;
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, e.status);
    return json({ error: "База данных недоступна. Повторите позже." }, 503);
  }
}
