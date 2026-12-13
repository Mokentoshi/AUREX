"use client";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Eye,
  EyeOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Snowflake,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { useApp, useMoney } from "./state";
import {
  series,
  percent,
  datestr,
  breakdown,
  sum,
  Entry,
  rates,
} from "../lib/finance";
export function Mark() {
  return (
    <span className="brand">
      <svg viewBox="0 0 42 36" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1 34 19 2h5L6 34zm9 0L26 6l3 5L16 34zm10 0 11-19 10 19h-6l-4-8-5 8z"
        />
      </svg>
      AUREX
    </span>
  );
}
export function Plast({ index }: { index: number }) {
  const { user, hidden } = useApp(),
    c = user!.wallet.cards[index];
  return (
    <motion.div
      key={index}
      initial={{ opacity: 0.75 }}
      animate={{ opacity: 1 }}
      className={"plastic finish" + (index % 4) + (c.frozen ? " frozen" : "")}
    >
      <div className="etching" aria-hidden />
      <div className="cardBrand">AUREX</div>
      <svg
        className="chipArt"
        viewBox="0 0 90 43"
        aria-hidden="true"
        fill="none"
      >
        <defs>
          <linearGradient id={"gold" + index} x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#edd1a1" />
            <stop offset=".34" stopColor="#fff0cb" />
            <stop offset="1" stopColor="#b08b4f" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          rx="8"
          width="50"
          height="41"
          fill={"url(#gold" + index + ")"}
        />
        <path
          stroke="#826c42"
          strokeWidth="1"
          d="M1 14h16m0 14H1m34-14h16M35 28h16M20 6h12l3 4v23l-3 4H20l-3-4V10zM24 6V1m4 36v5"
        />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            stroke="#fff"
            strokeWidth="2.7"
            strokeLinecap="round"
            d={
              "M" +
              (63 + 6 * i) +
              " " +
              (17 - 3.4 * i) +
              "q" +
              (3 + 2.6 * i) +
              " " +
              (5 + 3.4 * i) +
              " 0 " +
              (10 + 6.8 * i)
            }
          />
        ))}
      </svg>
      <b>{hidden ? "••••  ••••" : "••••  " + c.id}</b>
      <div className="row">
        <span>{c.frozen ? "Заморожена" : c.label}</span>
        <div className="rings" aria-hidden />
      </div>
    </motion.div>
  );
}

export function CardsPanel() {
  const { card, user, open, patch, hidden } = useApp(),
    n = user!.wallet.cards.length;
  return (
    <section className="panel cardsPanel">
      <div className="row">
        <h2>Мои карты</h2>
        <div className="switch">
          <button
            aria-label="Предыдущая карта"
            onClick={() => patch({ card: (card + n - 1) % n })}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {card + 1} / {n}
          </span>
          <button
            aria-label="Следующая карта"
            onClick={() => patch({ card: (card + 1) % n })}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <Plast index={card} />
      <div className="actions">
        <button
          onClick={() => open("freeze")}
          disabled={user!.role === "viewer"}
        >
          <Snowflake />
          {user!.wallet.cards[card].frozen ? "Разморозить" : "Заморозить"}
        </button>
        <button disabled={hidden} onClick={() => open("card")}>
          <SlidersHorizontal />
          Управление
        </button>
      </div>
    </section>
  );
}
function curve(pts: number[][]) {
  return pts
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [a, b] = pts[i - 1],
        m = (x - a) * 0.22;
      return (
        "C" + (a + m) + " " + b + " " + (x - m) + " " + y + " " + x + " " + y
      );
    })
    .join(" ");
}
export function Trend({ portfolio = false }: { portfolio?: boolean }) {
  const { user, hidden, patch, unit, open } = useApp(),
    cash = useMoney(),
    w = user!.wallet;
  const [range, set] = useState(30),
    [hover, show] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const data = useMemo(
      () => series(w, range, portfolio),
      [w, range, portfolio],
    ),
    values = data.map((x) => x.value),
    current = values.at(-1)!,
    diff = current - values[0],
    change = (100 * diff) / values[0];
  const lo = Math.min(...values),
    hi = Math.max(...values),
    pad = (hi - lo) * 0.12 || 1;
  const ticks = [0, 1, 2, 3, 4].map(
    (i) => hi + pad - ((hi - lo + 2 * pad) * i) / 4,
  );
  const pts = values.map((v, i) => [
    (1000 * i) / range,
    ((hi + pad - v) / (hi - lo + 2 * pad)) * 200,
  ]);
  const path = curve(pts),
    idx = hover ?? range;
  const fmt = (n: number) => {
    const a = n / 100 / rates[unit];
    return (
      a >= 1e6 ? (a / 1e6).toFixed(2) + " млн" : (a / 1000).toFixed(1) + " тыс"
    ).replace(".", ",");
  };
  return (
    <section className="panel trend">
      <div className="row trendTop">
        <div className="inline muted">
          {portfolio ? (
            "Стоимость портфеля"
          ) : (
            <button
              className="total"
              onClick={() => open("balance")}
              aria-haspopup="dialog"
            >
              Общий баланс <ChevronDown />
            </button>
          )}
          <button
            aria-label={hidden ? "Показать суммы" : "Скрыть суммы"}
            onClick={() => patch({ hidden: !hidden })}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <div className="segments">
          {[7, 30, 90, 365].map((n, i) => (
            <button
              key={n}
              aria-pressed={range === n}
              onClick={() => {
                show(null);
                set(n);
              }}
            >
              {["Неделя", "Месяц", "3 мес.", "Год"][i]}
            </button>
          ))}
        </div>
      </div>
      <strong className="big">
        {hidden ? (
          "••••••"
        ) : (
          <>
            {cash(current, true).split(",")[0]}
            <span>,{cash(current, true).split(",")[1]}</span>
          </>
        )}
      </strong>
      <div className="delta">
        <span className={diff >= 0 ? "up" : "down"}>
          {diff >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
          {hidden ? "•••" : percent(change)}
        </span>
        <b>
          {diff > 0 && !hidden ? "+" : ""}
          {cash(diff, true)}
        </b>{" "}
        за {range === 365 ? "год" : range + " дней"}
      </div>
      <div className="chart">
        <div
          className="plot"
          role="slider"
          aria-label="Баланс по дням"
          aria-valuemin={0}
          aria-valuemax={range}
          aria-valuenow={idx}
          aria-valuetext={datestr(data[idx].date) + " " + cash(values[idx])}
          tabIndex={0}
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              show(
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? range
                    : Math.max(
                        0,
                        Math.min(
                          range,
                          idx + (e.key === "ArrowRight" ? 1 : -1),
                        ),
                      ),
              );
            }
          }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            show(
              Math.min(
                range,
                Math.max(
                  0,
                  Math.round(((e.clientX - r.left) * range) / r.width),
                ),
              ),
            );
          }}
          onPointerLeave={() => show(null)}
          onBlur={() => show(null)}
        >
          {ticks.map((v, i) => (
            <div className="level" key={i} style={{ top: i * 25 + "%" }}>
              <span>{hidden ? "•••" : fmt(v)}</span>
            </div>
          ))}
          <svg
            className="graph"
            aria-hidden
            viewBox="0 0 1000 200"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#258b66" stopOpacity=".22" />
                <stop offset="1" stopColor="#419970" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <path d={path + "L1000 200H0Z"} fill="url(#wash)" />
            <motion.path
              key={range}
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.65 }}
              d={path}
              fill="none"
              stroke="#0d7055"
              strokeWidth="2.7"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {hover !== null && (
            <span className="cursor" style={{ left: pts[idx][0] / 10 + "%" }} />
          )}
          <span
            className="point"
            style={{ left: pts[idx][0] / 10 + "%", top: pts[idx][1] / 2 + "%" }}
          />
          {hover !== null && (
            <div
              className="tip"
              style={{
                left: Math.max(16, Math.min(83, (idx / range) * 100)) + "%",
              }}
            >
              {datestr(data[idx].date, true)}
              <strong>{cash(values[idx], true)}</strong>
            </div>
          )}
          <div className="xaxis">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i}>
                {datestr(data[Math.round((i * range) / 5)].date)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Donut({
  entries,
  period = 30,
}: {
  entries: Entry[];
  period?: number;
}) {
  const list = breakdown(entries),
    all = sum(list, (x) => x.value),
    cash = useMoney(),
    { go } = useApp(),
    [focus, set] = useState(-1);
  let offset = 0;
  return (
    <div className="donutWrap">
      <div className="donut">
        <svg viewBox="0 0 120 120" aria-hidden>
          {list.map((x, i) => {
            const share = (100 * x.value) / (all || 1),
              from = offset;
            offset += share;
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r="51"
                fill="none"
                stroke={x.color}
                strokeWidth={focus === i ? 15 : 11}
                strokeDasharray={Math.max(0, share - 0.8) + " 100"}
                strokeDashoffset={-from}
                pathLength="100"
                transform="rotate(-90 60 60)"
                opacity={focus === -1 || focus === i ? 1 : 0.4}
              />
            );
          })}
        </svg>
        <div>
          {focus < 0 ? "Всего" : list[focus].name}
          <b>{cash(focus < 0 ? all : list[focus].value)}</b>
        </div>
      </div>
      <div className="legend">
        {list.map((x, i) => (
          <button
            key={x.name}
            onMouseEnter={() => set(i)}
            onMouseLeave={() => set(-1)}
            onFocus={() => set(i)}
            onBlur={() => set(-1)}
            onClick={() => go(2, x.name, period)}
          >
            <i style={{ background: x.color }} />
            {x.name}
            <b>{Math.round((100 * x.value) / (all || 1))}%</b>
          </button>
        ))}
      </div>
    </div>
  );
}
