"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowDownLeft,
  ShoppingBag,
  Car,
  CreditCard,
  Wallet,
  Utensils,
  CirclePlay,
  ShoppingBasket,
  ReceiptText,
  Download,
  Plus,
  Snowflake,
  SlidersHorizontal,
  Plane,
  ShieldCheck,
  Laptop,
  Target,
  Monitor,
  Clock,
  LogOut,
  KeyRound,
  Eye,
} from "lucide-react";
import { useApp, useMoney } from "./state";
import { Trend, CardsPanel, Plast, Donut } from "./Visuals";
import {
  Entry,
  day,
  base,
  datestr,
  categories,
  breakdown,
  sum,
  invested,
  saved,
  percent,
  money,
} from "../lib/finance";
export function Badge({ tx }: { tx: Entry }) {
  const Icon = [
    ShoppingBasket,
    Car,
    ShoppingBag,
    Utensils,
    CirclePlay,
    ReceiptText,
    ArrowDownLeft,
  ][tx.cat];
  return (
    <span aria-hidden className={"badge cat" + tx.cat}>
      {tx.name === "Яндекс Go" ? (
        <b>Go</b>
      ) : tx.name === "ВкусВилл" ? (
        <b>ВВ</b>
      ) : tx.name === "Ozon" ? (
        <b>OZON</b>
      ) : (
        <Icon />
      )}
    </span>
  );
}
function Rows({ entries }: { entries: Entry[] }) {
  const { patch, hidden } = useApp(),
    cash = useMoney();
  return (
    <div className="rows">
      {!entries.length && <p>Операций по этим условиям нет.</p>}
      {entries.map((tx) => (
        <button
          key={tx.id}
          onClick={() => patch({ panel: "entry", entry: tx })}
        >
          <Badge tx={tx} />
          <span className="desc">
            {tx.name}
            <small>{categories[tx.cat]}</small>
          </span>
          <span className="origin">
            {tx.card ? (
              <>
                <CreditCard /> •• {hidden ? "••••" : tx.card}
              </>
            ) : (
              <>
                <Wallet /> Счёт
              </>
            )}
          </span>
          <span className="date">
            {tx.date === base
              ? "Сегодня"
              : tx.date === day(1)
                ? "Вчера"
                : datestr(tx.date)}
            <small>{tx.time}</small>
          </span>
          <b className={tx.amount > 0 ? "positive" : ""}>
            {!hidden && (tx.amount > 0 ? "+" : "−")}
            {cash(Math.abs(tx.amount), true)}
          </b>
        </button>
      ))}
    </div>
  );
}
export function overviewEntries(entries: Entry[], period = 30) {
  return entries.filter((tx) => tx.date > day(period));
}
function Spending({ entries }: { entries: Entry[] }) {
  const { go } = useApp(),
    cash = useMoney();
  const list = breakdown(entries),
    all = sum(list, (x) => x.value);
  const [active, focus] = useState(-1);
  return (
    <>
      <strong className="expense">{cash(all, true)}</strong>
      <div className="strip" aria-hidden>
        {list.map((x, i) => (
          <i
            key={x.name}
            style={{
              background: x.color,
              flexGrow: x.value,
              opacity: active < 0 || active === i ? 1 : 0.27,
            }}
          />
        ))}
      </div>
      <div className="legend">
        {list.map((x, i) => (
          <button
            key={x.name}
            onClick={() => go(2, x.name, 30)}
            onMouseEnter={() => focus(i)}
            onMouseLeave={() => focus(-1)}
            onFocus={() => focus(i)}
            onBlur={() => focus(-1)}
          >
            <i style={{ background: x.color }} />
            <span>{x.name}</span>
            <span className="muted">{Math.round((100 * x.value) / all)}%</span>
            <b>{cash(x.value)}</b>
          </button>
        ))}
      </div>
    </>
  );
}
export function Overview() {
  const { user, go } = useApp(),
    w = user!.wallet;
  return (
    <div className="overview">
      <Trend />
      <CardsPanel />
      <section className="panel recent">
        <div className="row">
          <h2>Последние операции</h2>
          <button className="link" onClick={() => go(2)}>
            Все операции <ArrowRight />
          </button>
        </div>
        <Rows entries={w.entries.slice(0, 5)} />
      </section>
      <section className="panel costs">
        <div className="row">
          <h2>Расходы</h2>
          <button className="link" onClick={() => go(3)}>
            За 30 дней <ArrowRight />
          </button>
        </div>
        <Spending entries={overviewEntries(w.entries)} />
      </section>
    </div>
  );
}
export function Transactions() {
  const { user, filter, unit, hidden, days } = useApp(),
    w = user!.wallet;
  const [cat, C] = useState(categories.includes(filter) ? filter : ""),
    [q, Q] = useState(categories.includes(filter) ? "" : filter),
    [card, F] = useState(""),
    [from, A] = useState(days ? day(days - 1) : ""),
    [to, B] = useState(days ? base : ""),
    [kind, K] = useState(""),
    [n, N] = useState(15);
  const data = w.entries.filter(
    (e) =>
      (!cat || categories[e.cat] === cat) &&
      (!card || e.card === card) &&
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      (!kind || (kind === "in") === e.amount > 0) &&
      [e.name, e.id, categories[e.cat]]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  function exportFile() {
    const csv = [
      "Дата;Время;Операция;Категория;Сумма " + unit,
      ...data.map((e) =>
        [
          e.date,
          e.time,
          e.name,
          categories[e.cat],
          money(e.amount, unit, true)
            .split(" ")
            .slice(0, -1)
            .join("")
            .replace(/\s/g, ""),
        ].join(";"),
      ),
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "aurex-demo-" + unit + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="panel">
      <div className="row">
        <h2>История · {data.length}</h2>
        <button
          className="ghost"
          disabled={hidden || !data.length}
          onClick={exportFile}
        >
          <Download />
          CSV
        </button>
      </div>
      <div className="filters" onChange={() => N(15)}>
        <label>
          Поиск
          <input
            type="search"
            value={q}
            placeholder="Название или ID"
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <label>
          Тип
          <select value={kind} onChange={(e) => K(e.target.value)}>
            <option value="">Все</option>
            <option value="in">Доходы</option>
            <option value="out">Расходы</option>
          </select>
        </label>
        <label>
          Категория
          <select value={cat} onChange={(e) => C(e.target.value)}>
            <option value="">Все категории</option>
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Карта
          <select value={card} onChange={(e) => F(e.target.value)}>
            <option value="">Все счета</option>
            {w.cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} · {c.id}
              </option>
            ))}
          </select>
        </label>
        <label>
          С даты
          <input
            type="date"
            max={to || base}
            value={from}
            onChange={(e) => A(e.target.value)}
          />
        </label>
        <label>
          По дату
          <input
            type="date"
            min={from}
            max={base}
            value={to}
            onChange={(e) => B(e.target.value)}
          />
        </label>
        <button
          className="link"
          onClick={() => {
            Q("");
            C("");
            F("");
            A("");
            B("");
            K("");
            N(15);
          }}
        >
          Сбросить
        </button>
      </div>
      <Rows entries={data.slice(0, n)} />
      {n < data.length && (
        <button className="ghost more" onClick={() => N(n + 15)}>
          Показать ещё
        </button>
      )}
    </section>
  );
}
function Stats({ list }: { list: [string, string][] }) {
  return (
    <div className="stats">
      {list.map(([name, value]) => (
        <div key={name} className="panel">
          <span className="muted">{name}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export function Cards() {
  const { user, patch, open, hidden } = useApp(),
    w = user!.wallet,
    cash = useMoney(),
    ro = user!.role === "viewer";
  return (
    <>
      <div className="row lead">
        <div>
          Доступно на общем счёте <b>{cash(w.cash, true)}</b>
        </div>
        <button
          className="primary"
          disabled={ro || w.cards.length >= 6}
          onClick={() => open("issue")}
        >
          <Plus />
          Добавить карту
        </button>
      </div>
      <div className="tiles">
        {w.cards.map((c, index) => (
          <section className="panel" key={c.id}>
            <Plast index={index} />
            <div className="row lead">
              <span className="muted">Лимит на месяц</span>
              <strong>{cash(c.limit)}</strong>
            </div>
            <p>
              Покупки онлайн ·{" "}
              {c.online && !c.frozen ? "Разрешены" : "Отключены"}
            </p>
            <div className="actions">
              <button
                disabled={ro}
                onClick={() => patch({ panel: "freeze", card: index })}
              >
                <Snowflake />
                {c.frozen ? "Разморозить" : "Заморозить"}
              </button>
              <button
                disabled={hidden}
                onClick={() => patch({ panel: "card", card: index })}
              >
                <SlidersHorizontal />
                Управление
              </button>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function Analytics() {
  const { user, go } = useApp(),
    w = user!.wallet,
    cash = useMoney(),
    [period, P] = useState(30),
    entries = overviewEntries(w.entries, period),
    costs = breakdown(entries),
    expense = sum(costs, (x) => x.value),
    income = sum(
      entries.filter((e) => e.amount > 0),
      (e) => e.amount,
    );
  return (
    <>
      <div className="row lead">
        <span>
          {datestr(day(period - 1), true)} — {datestr(base, true)}
        </span>
        <select
          aria-label="Период"
          value={period}
          onChange={(e) => P(+e.target.value)}
        >
          {[7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              {n} дней
            </option>
          ))}
        </select>
      </div>
      <Stats
        list={[
          ["Поступления", cash(income, true)],
          ["Расходы", cash(expense, true)],
          ["Разница", cash(income - expense, true)],
        ]}
      />
      <div className="overview">
        <section className="panel">
          <h2>По категориям</h2>
          {costs.map((x) => (
            <button
              className="bar"
              key={x.name}
              onClick={() => go(2, x.name, period)}
            >
              <span className="row">
                {x.name}
                <b>{cash(x.value, true)}</b>
              </span>
              <span className="meter">
                <i
                  style={{
                    width: (100 * x.value) / expense + "%",
                    background: x.color,
                  }}
                />
              </span>
            </button>
          ))}
        </section>
        <section className="panel">
          <h2>Доля расходов</h2>
          <Donut entries={entries} period={period} />
        </section>
      </div>
    </>
  );
}
export function Portfolio() {
  const { user, patch } = useApp(),
    w = user!.wallet,
    cash = useMoney(),
    paid = sum(w.assets, (a) => a.entry * a.count);
  return (
    <>
      <div className="overview">
        <Trend portfolio />
        <section className="panel">
          <h2>Структура портфеля</h2>
          {w.assets.map((a, i) => (
            <button
              className="bar"
              key={a.code}
              onClick={() => patch({ panel: "asset", asset: a })}
            >
              <span className="row">
                {a.type}
                <b>{((100 * a.value * a.count) / invested(w)).toFixed(1)}%</b>
              </span>
              <span className="meter">
                <i
                  style={{
                    background: ["#0c634f", "#b67c38", "#8291a4", "#7ba994"][i],
                    width: (100 * a.value * a.count) / invested(w) + "%",
                  }}
                />
              </span>
            </button>
          ))}
          <p>Результат с покупки · {cash(invested(w) - paid)}</p>
        </section>
      </div>
      <section className="panel below">
        <div className="row">
          <h2>Активы</h2>
          <span className="muted">Вымышленные котировки</span>
        </div>
        <div className="rows">
          {w.assets.map((a, i) => (
            <button
              key={a.code}
              onClick={() => patch({ panel: "asset", asset: a })}
            >
              <span className={"badge ticker t" + i}>{a.code[0]}</span>
              <span>
                {a.name}
                <small>
                  {a.code} · {a.count} шт.
                </small>
              </span>
              <span className="date">
                {cash(a.value, true)}
                <small>Цена за единицу</small>
              </span>
              <b>
                {cash(a.value * a.count)}
                <small className={a.value > a.entry ? "positive" : "negative"}>
                  {percent(100 * (a.value / a.entry - 1))}
                </small>
              </b>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
export function Goals() {
  const { user, open, patch } = useApp(),
    w = user!.wallet,
    cash = useMoney(),
    ro = user!.role === "viewer";
  return (
    <>
      <div className="row lead">
        <div>
          Накоплено <b>{cash(saved(w))}</b> · Доступно{" "}
          <b>{cash(w.cash, true)}</b>
        </div>
        <button
          className="primary"
          disabled={ro || w.goals.length >= 20}
          onClick={() => open("goal")}
        >
          <Plus />
          Новая цель
        </button>
      </div>
      <div className="tiles">
        {w.goals.map((g, i) => {
          const Icon = [Plane, ShieldCheck, Laptop][i] || Target;
          return (
            <section className="panel goal" key={i}>
              <div className="row">
                <span className="badge cat6">
                  <Icon />
                </span>
                <b>{Math.floor((g.saved * 100) / g.target)}%</b>
              </div>
              <h2>{g.title}</h2>
              <p>
                {cash(g.saved, true)} из {cash(g.target, true)}
              </p>
              <span className="meter">
                <i style={{ width: (g.saved * 100) / g.target + "%" }} />
              </span>
              <button
                className="ghost"
                disabled={ro || g.target === g.saved || !w.cash}
                onClick={() => patch({ goal: i, panel: "deposit" })}
              >
                {g.target === g.saved ? "Цель достигнута" : "Пополнить"}
              </button>
            </section>
          );
        })}
      </div>
      <Activity />
    </>
  );
}
export function Activity() {
  const { user, hidden } = useApp();
  return (
    <section className="panel below">
      <h2>Журнал изменений</h2>
      {!user!.wallet.changes.length && (
        <p>Здесь появятся изменения карт, целей и тайм-аута.</p>
      )}
      {user!.wallet.changes.map((x, i) => (
        <p key={i}>
          {new Date(x.at).toLocaleString("ru-RU", {
            timeZone: "Europe/Moscow",
          }) + " МСК"}{" "}
          · {hidden ? "••••" : x.text}
        </p>
      ))}
    </section>
  );
}
export function Security() {
  const { user, hidden, patch, request, open, pending } = useApp(),
    u = user!;
  return (
    <>
      <section className="panel">
        <h2>Доступ и конфиденциальность</h2>
        <p>
          {u.name} · {u.login || "Временный демо-профиль"} ·{" "}
          {u.role === "owner" ? "Владелец" : "Наблюдатель"}
        </p>
        <div className="setting">
          <label htmlFor="timeout">
            <Clock />
            Выход при бездействии
          </label>
          <select
            id="timeout"
            disabled={pending || u.role === "viewer"}
            value={u.wallet.timeout}
            onChange={(e) =>
              request("timeout", {
                version: u.version,
                minutes: +e.target.value,
              })
            }
          >
            {[5, 15, 30].map((n) => (
              <option key={n} value={n}>
                {n} мин
              </option>
            ))}
          </select>
        </div>
        <div className="setting">
          <span>
            <Eye />
            Скрыть суммы на экране
          </span>
          <button
            role="switch"
            aria-label="Скрыть суммы"
            aria-checked={hidden}
            onClick={() => patch({ hidden: !hidden })}
          />
        </div>
        <div className="setting">
          <span>
            <Monitor />
            Активные сеансы · {u.sessions}
          </span>
          <button
            className="ghost"
            disabled={pending || u.sessions < 2}
            onClick={() => open("revoke")}
          >
            Завершить другие
          </button>
        </div>
        <div className="setting">
          <span>
            <KeyRound />
            Вход в профиль
          </span>
          <button className="ghost" onClick={() => open("logout")}>
            <LogOut />
            Выйти
          </button>
        </div>
      </section>
      <Activity />
    </>
  );
}
