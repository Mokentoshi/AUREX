"use client";
import { create } from "zustand";
import {
  money,
  type Profile,
  type Unit,
  type Entry,
  type Asset,
} from "../lib/finance";
export const titles = [
  "Обзор",
  "Мои карты",
  "Операции",
  "Аналитика",
  "Инвестиции",
  "Цели",
  "Безопасность",
];
export const paths = [
  "overview",
  "cards",
  "transactions",
  "analytics",
  "investments",
  "goals",
  "security",
];
type State = {
  user: Profile | null;
  ready: boolean;
  pending: boolean;
  error: string;
  note: string;
  unit: Unit;
  hidden: boolean;
  page: number;
  panel: string;
  card: number;
  entry?: Entry;
  asset?: Asset;
  goal: number;
  filter: string;
  days: number;
  view: number;
  menu: boolean;
  patch: (p: Partial<State>) => void;
  go: (page: number, filter?: string, days?: number) => void;
  open: (panel: string) => void;
  request: (
    action: string,
    fields?: Record<string, unknown>,
  ) => Promise<boolean>;
};
let timer: ReturnType<typeof setTimeout>;
export const useApp = create<State>((set, get) => ({
  user: null,
  ready: false,
  pending: false,
  error: "",
  note: "",
  unit: "RUB",
  hidden: false,
  page: 0,
  panel: "",
  card: 0,
  goal: 0,
  filter: "",
  days: 0,
  view: 0,
  menu: false,
  patch: set,
  open: (panel) => set({ panel, error: "", menu: false }),
  go: (page, filter = "", days = 0) => {
    history.pushState(null, "", "#" + paths[page]);
    set({
      page,
      filter,
      days,
      view: get().view + 1,
      menu: false,
      panel: "",
      error: "",
    });
    scrollTo(0, 0);
    requestAnimationFrame(() =>
      document.getElementById("content")?.focus({ preventScroll: true }),
    );
  },
  request: async (action, fields = {}) => {
    if (get().pending) return false;
    set({ pending: true, error: "" });
    try {
      const response = await fetch("/api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aurex-profile": get().user?.ref || "",
        },
        body: JSON.stringify({ action, ...fields }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401)
          set({ user: null, panel: "", menu: false });
        throw Error(data.error || "Ошибка сервера");
      }
      const reset = ["demo", "logout", "register", "login"].includes(action);
      if (reset) {
        localStorage.setItem("aurex-visited", "1");
        set({
          card: 0,
          goal: 0,
          filter: "",
          panel: "",
          menu: false,
          hidden: false,
          entry: undefined,
          asset: undefined,
        });
      }
      if (action === "status" && get().user && data.user) {
        const old = get().user!;
        if (
          old.ref !== data.user.ref ||
          old.role !== data.user.role ||
          old.wallet.cards.length > data.user.wallet.cards.length
        ) {
          location.reload();
          return true;
        }
        if (get().panel) return true;
      }
      set({ user: data.user, ready: true });
      if (!reset && action !== "status") {
        clearTimeout(timer);
        set({
          note:
            action === "revoke"
              ? "Другие сеансы завершены"
              : "Изменения сохранены",
          panel: "",
        });
        timer = setTimeout(() => set({ note: "" }), 2600);
      }
      return true;
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : "Повторите попытку",
        ready: true,
      });
      return false;
    } finally {
      set({ pending: false });
    }
  },
}));
export function useMoney() {
  const { unit, hidden } = useApp();
  return (value: number, digits = false) =>
    hidden ? "••••••" : money(value, unit, digits);
}
