export const rates = { RUB: 1, USD: 90, EUR: 100, CNY: 12.5 };
export type Unit = keyof typeof rates;
export const symbols = { RUB: "₽", USD: "$", EUR: "€", CNY: "¥" };
export const money = (n: number, u: Unit, precise = false) =>
  new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: precise ? 2 : 0,
    maximumFractionDigits: precise ? 2 : 0,
  }).format(n / 100 / rates[u]) +
  " " +
  symbols[u];
export const categories = [
  "Продукты",
  "Транспорт",
  "Покупки",
  "Кафе и рестораны",
  "Подписки",
  "Другое",
  "Доход",
];
export const colors = [
  "#7ba994",
  "#cf984e",
  "#0c634f",
  "#8291a4",
  "#b5a7cb",
  "#c8775f",
  "#0c634f",
];
export const base = "2026-12-13";
export function day(offset: number) {
  return new Date(Date.parse(base) - offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
export const datestr = (d: string, year = false) =>
  new Date(d + "T12:00Z")
    .toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
      year: year ? "numeric" : undefined,
      timeZone: "UTC",
    })
    .replace(" г.", "");
export const percent = (n: number) =>
  (n > 0 ? "+" : "") + n.toFixed(2).replace(".", ",") + "%";
export type Entry = {
  id: string;
  name: string;
  date: string;
  time: string;
  amount: number;
  cat: number;
  card: string;
};
export type Card = {
  id: string;
  label: string;
  limit: number;
  frozen: boolean;
  online: boolean;
};
export type Goal = { title: string; target: number; saved: number };
export type Asset = {
  code: string;
  name: string;
  type: string;
  count: number;
  entry: number;
  value: number;
};
export type Wallet = {
  cards: Card[];
  goals: Goal[];
  entries: Entry[];
  assets: Asset[];
  cash: number;
  changes: { text: string; at: string }[];
  timeout: number;
};
export type Profile = {
  ref: string;
  role: "owner" | "viewer";
  name: string;
  login: string | null;
  wallet: Wallet;
  version: number;
  sessions: number;
};
export function sum<T>(a: T[], f: (i: T) => number) {
  return a.reduce((s, i) => s + f(i), 0);
}
export const invested = (w: Wallet) => sum(w.assets, (a) => a.value * a.count);
export const saved = (w: Wallet) => sum(w.goals, (g) => g.saved);
export const balance = (w: Wallet) => invested(w) + saved(w) + w.cash;
export function seed(): Wallet {
  const shops: [string, number, number][] = [
    ["Яндекс Go", 1, 648],
    ["ВкусВилл", 0, 3284.51],
    ["Оплата проекта", 6, 185000],
    ["Яндекс Плюс", 4, 399],
    ["Ozon", 2, 7450],
    ["Surf Coffee", 3, 740],
    ["Азбука вкуса", 0, 5170],
    ["Метро", 1, 280],
    ["Кинотеатр", 5, 1750],
    ["Самокат", 0, 2440],
    ["Ламода", 2, 5400],
    ["Такси", 1, 1520],
    ["Ресторан «Север»", 3, 2590],
    ["Аптека", 5, 940],
    ["Сервис музыки", 4, 699],
    ["Заправка", 1, 3750],
  ];
  const entries: Entry[] = [];
  function add(d: number, h: number, item: number, factor = 1) {
    const [name, cat, amt] = shops[item];
    entries.push({
      id: "AX-" + (98761 - entries.length),
      name,
      date: day(d),
      time:
        String(h).padStart(2, "0") +
        ":" +
        String((entries.length * 13 + 24) % 60).padStart(2, "0"),
      amount: Math.round((cat === 6 ? 1 : -1) * amt * 100 * factor),
      cat,
      card: cat === 6 ? "" : item % 3 === 1 ? "9264" : "4829",
    });
  }
  add(0, 14, 0);
  add(0, 11, 1);
  add(1, 18, 2, 0.22);
  add(1, 13, 3);
  add(2, 17, 4);
  add(2, 10, 5);
  for (let d = 3; d <= 365; d++) {
    if ([1, 5, 11, 21, 26].includes(d % 30))
      add(d, 19, 2, d % 30 === 1 ? 0.22 : 0.24);
    if (d % 30 === 16) add(d, 18, 2, 0.34);
    add(d, 16, 4 + ((d * 7) % 12), 0.6 + ((d * 13) % 17) / 17);
    if (d % 3 !== 0)
      add(d, 9, [0, 1, 6, 9, 15, 12, 10][d % 7], 0.55 + (d % 8) / 10);
  }
  return {
    cards: [
      {
        id: "4829",
        label: "Aurex Black",
        limit: 25000000,
        frozen: false,
        online: true,
      },
      {
        id: "9264",
        label: "Для покупок",
        limit: 9500000,
        frozen: false,
        online: true,
      },
    ],
    goals: [
      { title: "Путешествие в Японию", target: 35000000, saved: 21800000 },
      { title: "Финансовая подушка", target: 60000000, saved: 34500000 },
      { title: "Новый ноутбук", target: 24000000, saved: 7200000 },
    ],
    assets: [
      {
        code: "NOVA",
        name: "Nova Technology",
        type: "Акции",
        count: 40,
        entry: 614000,
        value: 728500,
      },
      {
        code: "AUG",
        name: "Aurum Gold",
        type: "Металлы",
        count: 16,
        entry: 992000,
        value: 1150000,
      },
      {
        code: "IDX",
        name: "Global Equity",
        type: "Фонды",
        count: 56,
        entry: 421000,
        value: 458900,
      },
      {
        code: "BND",
        name: "Horizon Bonds",
        type: "Облигации",
        count: 120,
        entry: 102000,
        value: 98800,
      },
    ],
    entries,
    cash: 136034675,
    timeout: 30,
    changes: [],
  };
}
// A synthetic marked-to-market series, anchored to the displayed balance.
export function series(w: Wallet, range: number, portfolio = false) {
  let cash = balance(w) - invested(w);
  const market = invested(w),
    history = new Map<string, number>();
  for (const tx of w.entries)
    history.set(tx.date, (history.get(tx.date) || 0) + tx.amount);
  const points = [];
  for (let i = 0; i <= range; i++) {
    const drift =
      1 -
      i * 0.00093 +
      0.022 * Math.sin(i * 0.72) +
      0.014 * Math.sin(i * 1.93) -
      0.008 * Math.sin(i * 3.4);
    const value = Math.round(market * drift) + (portfolio ? 0 : cash);
    points.push({ date: day(i), value });
    cash -= history.get(day(i)) || 0;
  }
  return points.reverse();
}
export function breakdown(entries: Entry[]) {
  return categories
    .slice(0, 6)
    .map((name, i) => ({
      name,
      value: -sum(
        entries.filter((e) => e.cat === i),
        (e) => e.amount,
      ),
      color: colors[i],
    }))
    .sort((a, b) => b.value - a.value);
}
