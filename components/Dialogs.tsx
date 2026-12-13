"use client";
import { useEffect, useRef, useState, FormEvent } from "react";
import { X, ArrowRight, Lock, Eye, UserRound, ShieldCheck } from "lucide-react";
import { useApp, useMoney } from "./state";
import { Badge, Activity } from "./Pages";
import { Mark } from "./Visuals";
import {
  invested,
  saved,
  balance,
  datestr,
  categories,
  rates,
  Unit,
  symbols,
  percent,
} from "../lib/finance";
export function Login() {
  const { request, error, pending, patch } = useApp(),
    [create, set] = useState(false);
  return (
    <main className="login">
      <div className="panel">
        <Mark />
        <h1>{create ? "Создать профиль" : "Вход в кабинет"}</h1>
        <p>
          Учебная среда. Используйте вымышленные данные и отдельный тестовый
          пароль.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await request(
              create ? "register" : "login",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          {create && (
            <label>
              Имя
              <input
                name="name"
                required
                minLength={2}
                maxLength={36}
                placeholder="Имя и фамилия"
              />
            </label>
          )}
          <label>
            Логин
            <input
              autoComplete="username"
              name="login"
              required
              pattern="[A-Za-z0-9._\-]{4,32}"
              title="4–32 символа латиницы, цифр, точек, дефисов или подчёркиваний"
              placeholder="4–32 символа латиницей"
            />
          </label>
          <label>
            Пароль
            <input
              autoComplete={create ? "new-password" : "current-password"}
              type="password"
              name="password"
              required
              minLength={12}
              maxLength={128}
              placeholder="От 12 символов"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={pending}>
            {create ? "Создать" : "Войти"}
            <ArrowRight />
          </button>
        </form>
        <button
          className="link"
          onClick={() => {
            patch({ error: "" });
            set(!create);
          }}
        >
          {create ? "Уже есть профиль" : "Создать тестовый профиль"}
        </button>
        <div className="demoLogin">
          <p>Новый демо-кабинет без регистрации</p>
          <div className="actions">
            {["Владелец", "Наблюдатель"].map((s, i) => (
              <button
                disabled={pending}
                key={s}
                onClick={() => request("demo", { viewer: i === 1 })}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
const headers: Record<string, string> = {
  card: "Управление картой",
  freeze: "Статус карты",
  goal: "Новая цель",
  deposit: "Пополнить цель",
  issue: "Виртуальная карта",
  entry: "Детали операции",
  asset: "Об активе",
  logout: "Выход из кабинета",
  currency: "Валюта отображения",
  balance: "Состав баланса",
  profile: "Мой профиль",
  search: "Поиск",
  activity: "События",
  revoke: "Завершить другие сеансы?",
  about: "О демо-режиме",
};
export function Dialog() {
  const {
      panel,
      open,
      patch,
      request,
      user,
      entry: e,
      card,
      goal,
      unit,
      asset: a,
      go,
      error,
      pending,
      hidden,
    } = useApp(),
    cash = useMoney();
  const [q, Q] = useState(""),
    [msg, M] = useState(""),
    ref = useRef<HTMLDialogElement>(null);
  const u = user!,
    w = u.wallet,
    c = w.cards[card],
    g = w.goals[goal],
    ro = u.role === "viewer";
  useEffect(() => {
    const el = ref.current!,
      prev = document.activeElement as HTMLElement;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => {
      el.close();
      prev?.focus({ preventScroll: true });
    };
  }, []);
  const close = () => open("");
  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    M("");
    const fields = new FormData(ev.currentTarget),
      n = Number(String(fields.get("amount")).replace(",", ".")),
      amount = Math.round(n * 100 * rates[unit]),
      name = String(fields.get("label")).trim(),
      version = u.version;
    if (
      ["goal", "deposit", "card"].includes(panel) &&
      (!Number.isSafeInteger(amount) || amount < 1)
    )
      return M("Укажите положительную сумму.");
    if (panel === "issue" || panel === "goal") {
      if (!/^[\p{L}\p{N} ._-]{2,36}$/u.test(name))
        return M("Используйте буквы, цифры и пробелы, от 2 до 36 символов.");
    }
    if (panel === "freeze" || panel === "card")
      await request("card", {
        version,
        id: c.id,
        frozen: panel === "freeze" ? !c.frozen : c.frozen,
        online: panel === "freeze" ? c.online : fields.has("online"),
        limit:
          panel === "freeze"
            ? c.limit
            : n === +(c.limit / 100 / rates[unit]).toFixed(2)
              ? c.limit
              : amount,
      });
    if (panel === "goal")
      await request("goal", { version, title: name, target: amount });
    if (panel === "issue" && (await request("issue", { version, label: name })))
      patch({ card: w.cards.length });
    if (panel === "deposit")
      await request("deposit", {
        version,
        index: goal,
        amount:
          n === +((g.target - g.saved) / 100 / rates[unit]).toFixed(2)
            ? g.target - g.saved
            : amount,
      });
    if (panel === "logout" || panel === "revoke") await request(panel);
  }
  const matches = w.entries
    .filter((x) =>
      [x.name, x.id, categories[x.cat]]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .slice(0, 6);
  const info = (label: string, value: string) => (
    <div className="setting">
      <span className="muted">{label}</span>
      <b>{value}</b>
    </div>
  );
  return (
    <dialog
      aria-labelledby="modalHeading"
      ref={ref}
      onCancel={close}
      onClick={(ev) => {
        if (ev.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="row">
          <h2 id="modalHeading">{headers[panel]}</h2>
          <button className="icon" aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        {panel === "currency" && (
          <>
            <p>
              Все суммы пересчитываются по фиксированным учебным курсам. Базовая
              валюта — рубль.
            </p>
            {(Object.keys(rates) as Unit[]).map((k) => (
              <button
                className="setting"
                key={k}
                aria-pressed={unit === k}
                onClick={() => {
                  localStorage.setItem("aurex-unit", k);
                  patch({ unit: k, panel: "" });
                }}
              >
                {symbols[k]} · {k}
                <span>
                  1 {k} = {rates[k]} ₽
                </span>
              </button>
            ))}
          </>
        )}
        {panel === "about" && (
          <>
            <p>
              Портфолио-проект AUREX. Все карты, операции, цены и активы
              вымышлены. Нет переводов денег, выпуска платёжных средств и
              подключения к банкам.
            </p>
            <p>
              Срез на 13 декабря 2026 года. Баланс включает доступные средства,
              накопления и стоимость портфеля. Пополнение цели меняет
              распределение средств внутри счёта.
            </p>
            <p>
              Для смены роли выйдите и выберите новый демо-кабинет. Чтобы
              вернуться к тем же данным после выхода, создайте тестовый профиль
              заранее.
            </p>
          </>
        )}
        {panel === "entry" && e && (
          <>
            <p className="inline">
              <Badge tx={e} />
              {e.name}
            </p>
            <strong className="big">{cash(e.amount, true)}</strong>
            {info("Категория", categories[e.cat])}
            {info("Когда", datestr(e.date, true) + " · " + e.time)}
            {info("Источник", e.card ? "Карта • " + e.card : "Общий счёт")}
            {info("Идентификатор", e.id)}
            {info("Статус", "Проведено · демо")}
          </>
        )}
        {panel === "asset" && a && (
          <>
            <p>
              {a.name} · {a.code}
            </p>
            {info("Тип", a.type)}
            {info("Количество", String(a.count))}
            {info("Цена покупки", cash(a.entry, true))}
            {info("Текущая цена", cash(a.value, true))}
            {info("Доходность", percent(100 * (a.value / a.entry - 1)))}
            {info("Результат", cash((a.value - a.entry) * a.count, true))}
            <p>Демонстрационные данные без реальной торговли.</p>
          </>
        )}
        {panel === "balance" && (
          <>
            <p>
              Учебный баланс на 13 декабря 2026 года. На покупки доступна только
              сумма на общем счёте.
            </p>
            {info("Общий счёт", cash(w.cash, true))}
            {info("В целях", cash(saved(w), true))}
            {info("В инвестициях", cash(invested(w), true))}
            {info("Итого", cash(balance(w), true))}
            <p>
              Пополнение цели перераспределяет средства. Итог остаётся прежним.
            </p>
          </>
        )}
        {panel === "profile" && (
          <>
            <p>
              {u.name} · {ro ? "Наблюдатель" : "Владелец"}
            </p>
            {info("Профиль", u.login || "Временный")}
            {info("Доступно", cash(w.cash, true))}
            <button className="setting" onClick={() => go(6)}>
              <ShieldCheck />
              Настройки безопасности
            </button>
            <button className="setting" onClick={() => open("logout")}>
              Выйти или сменить профиль
            </button>
          </>
        )}
        {panel === "activity" && <Activity />}
        {panel === "search" && (
          <>
            <input
              aria-label="Поиск операций"
              placeholder="Операция, категория или ID"
              value={q}
              onChange={(ev) => Q(ev.target.value)}
            />
            {matches.map((tx) => (
              <button
                className="setting"
                key={tx.id}
                onClick={() => patch({ panel: "entry", entry: tx })}
              >
                <Badge tx={tx} />
                {tx.name}
                <b>{cash(tx.amount, true)}</b>
              </button>
            ))}
            {matches.length ? (
              <button className="link" onClick={() => go(2, q)}>
                Все результаты <ArrowRight />
              </button>
            ) : (
              <p>Ничего не найдено</p>
            )}
          </>
        )}
        {[
          "card",
          "freeze",
          "issue",
          "goal",
          "deposit",
          "logout",
          "revoke",
        ].includes(panel) && (
          <form onSubmit={submit}>
            {panel === "logout" && (
              <p>
                {u.login
                  ? "Сохранённые данные останутся в профиле."
                  : "Временный профиль станет недоступен. При следующем входе можно создать постоянный учебный профиль."}
              </p>
            )}
            {panel === "revoke" && <p>Этот сеанс останется активным.</p>}
            {panel === "freeze" && (
              <p>
                {c.frozen ? "Разморозить" : "Заморозить"} {c.label} • {c.id}?
                Изменится только статус учебной карты.
              </p>
            )}
            {panel === "card" && (
              <>
                <p>
                  {c.label} • {c.id}
                  {c.frozen ? " · Заморожена" : ""}
                </p>
                <label className="inline">
                  <input
                    name="online"
                    type="checkbox"
                    disabled={ro}
                    defaultChecked={c.online}
                  />
                  Разрешать покупки онлайн
                </label>
              </>
            )}
            {panel === "deposit" && (
              <p>
                {g.title} · осталось {cash(g.target - g.saved, true)}. Доступно{" "}
                {cash(w.cash, true)}.
              </p>
            )}
            {["goal", "issue"].includes(panel) && (
              <label>
                Название
                <input
                  name="label"
                  required
                  minLength={2}
                  maxLength={36}
                  placeholder={panel === "goal" ? "На отпуск" : "Повседневная"}
                />
              </label>
            )}
            {["goal", "deposit", "card"].includes(panel) && (
              <label>
                {panel === "card"
                  ? "Лимит на месяц"
                  : panel === "goal"
                    ? "Целевая сумма"
                    : "Сумма"}{" "}
                · {unit}
                <input
                  name="amount"
                  inputMode="decimal"
                  pattern="[0-9]+([.,][0-9]{1,2})?"
                  required
                  disabled={ro}
                  defaultValue={
                    panel === "card"
                      ? (c.limit / 100 / rates[unit]).toFixed(2)
                      : ""
                  }
                  placeholder="0,00"
                />
              </label>
            )}
            {panel === "issue" && <p>Демо-карта без платёжных реквизитов.</p>}
            {msg && <p role="alert">{msg}</p>}
            <button
              className="primary"
              disabled={pending || (ro && panel === "card")}
            >
              {panel === "logout"
                ? "Выйти"
                : panel === "revoke" || panel === "freeze"
                  ? "Подтвердить"
                  : ro
                    ? "Только просмотр"
                    : "Сохранить"}
            </button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  );
}
