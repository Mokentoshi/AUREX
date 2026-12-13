"use client";
import { useEffect, useRef } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  TrendingUp,
  Target,
  ShieldCheck,
  ChevronDown,
  Bell,
  Search,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useApp, paths, titles } from "./state";
import { Mark } from "./Visuals";
import {
  Overview,
  Cards,
  Transactions,
  Analytics,
  Portfolio,
  Goals,
  Security,
} from "./Pages";
import { Login, Dialog } from "./Dialogs";
import { rates, Unit } from "../lib/finance";
const icons = [
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  TrendingUp,
  Target,
  ShieldCheck,
];
const pages = [
  Overview,
  Cards,
  Transactions,
  Analytics,
  Portfolio,
  Goals,
  Security,
];
function Masthead() {
  const { page, go, menu, patch, open, user, unit } = useApp();
  const initials = user!.name
    .split(/\s+/)
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const sidebar = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (menu) sidebar.current?.showModal();
    else sidebar.current?.close();
  }, [menu]);
  const links = (
    <nav aria-label="Разделы кабинета">
      {titles.map((title, i) => {
        const Icon = icons[i];
        return (
          <button
            key={title}
            aria-current={page === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            <Icon />
            {i === 1 ? "Карты" : title}
          </button>
        );
      })}
    </nav>
  );
  return (
    <>
      <header className="mast">
        <div className="shell">
          <button
            className="mobile icon"
            aria-label="Меню"
            onClick={() => patch({ menu: true })}
          >
            <Menu />
          </button>
          <button
            className="home"
            aria-label="Aurex · Обзор"
            onClick={() => go(0)}
          >
            <Mark />
          </button>
          {links}
          <div className="tools">
            <button
              className="currency"
              aria-label={"Валюта " + unit}
              onClick={() => open("currency")}
            >
              {unit}
              <ChevronDown />
            </button>
            <button
              className="icon search"
              aria-label="Поиск операций Ctrl K"
              title="Поиск операций (Ctrl K)"
              aria-keyshortcuts="Control+k Meta+k"
              onClick={() => open("search")}
            >
              <Search />
            </button>
            <button
              className="icon"
              aria-label="События"
              title="События"
              onClick={() => open("activity")}
            >
              <Bell />
            </button>
            <button
              className="account"
              aria-label={"Мой профиль · " + initials}
              title="Мой профиль"
              onClick={() => open("profile")}
            >
              <span className="avatar">{initials}</span>
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="side"
        aria-label="Разделы"
        ref={sidebar}
        onCancel={() => patch({ menu: false })}
        onClick={(e) => {
          if (e.target === sidebar.current) patch({ menu: false });
        }}
      >
        <div>
          <div className="row">
            <Mark />
            <button
              className="icon"
              aria-label="Закрыть меню"
              onClick={() => patch({ menu: false })}
            >
              <X />
            </button>
          </div>
          {links}
          <button className="menuItem" onClick={() => open("profile")}>
            {user!.name} <ChevronRight />
          </button>
          <button className="menuItem" onClick={() => open("about")}>
            Демо-режим <ChevronRight />
          </button>
        </div>
      </dialog>
    </>
  );
}
export default function Dashboard() {
  const {
      ready,
      user,
      request,
      patch,
      open,
      page,
      panel,
      error,
      note,
      menu,
      view,
    } = useApp(),
    started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const sync = () =>
      patch({
        page: Math.max(0, paths.indexOf(location.hash.slice(1))),
        filter: "",
        days: 0,
        panel: "",
      });
    sync();
    const pref = localStorage.getItem("aurex-unit");
    if (pref && Object.hasOwn(rates, pref)) patch({ unit: pref as Unit });
    async function init() {
      if (
        (await request("status")) &&
        !useApp.getState().user &&
        !localStorage.getItem("aurex-visited")
      )
        await request("demo", { viewer: false });
    }
    init();
  }, []);
  useEffect(() => {
    function back() {
      patch({
        page: Math.max(0, paths.indexOf(location.hash.slice(1))),
        filter: "",
        days: 0,
        panel: "",
        menu: false,
      });
    }
    function key(e: KeyboardEvent) {
      if (
        user &&
        !panel &&
        !menu &&
        (e.ctrlKey || e.metaKey) &&
        e.code === "KeyK" &&
        !["INPUT", "SELECT"].includes(document.activeElement?.tagName || "")
      ) {
        e.preventDefault();
        open("search");
      }
    }
    addEventListener("keydown", key);
    addEventListener("popstate", back);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("popstate", back);
    };
  }, [user, menu, panel]);
  useEffect(() => {
    if (!user) return;
    let active = Date.now(),
      sent = active;
    const timeout = user.wallet.timeout * 60000;
    function check() {
      if (Date.now() - active >= timeout) {
        if (useApp.getState().pending) return;
        patch({ user: null, panel: "", menu: false });
        void request("logout");
        return;
      }
      if (
        active > sent &&
        Date.now() - sent > 30000 &&
        !useApp.getState().pending
      ) {
        sent = Date.now();
        void request("status");
      }
    }
    function touch() {
      if (Date.now() - active >= timeout) {
        check();
        return;
      }
      active = Date.now();
    }
    const timer = setInterval(check, 5000);
    addEventListener("keydown", touch);
    addEventListener("pointerdown", touch);
    addEventListener("wheel", touch);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      removeEventListener("keydown", touch);
      removeEventListener("pointerdown", touch);
      removeEventListener("wheel", touch);
      document.removeEventListener("visibilitychange", check);
    };
  }, [!!user, user?.wallet.timeout]);
  if (!ready)
    return (
      <div className="login">
        <Mark />
        <p role="status">Загружаем кабинет…</p>
      </div>
    );
  if (!user) return <Login />;
  const Page = pages[page];
  return (
    <MotionConfig reducedMotion="user">
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        К содержимому
      </a>
      <Masthead />
      <main id="content" className={"shell page" + page} tabIndex={-1}>
        <h1 className={page === 0 ? "sr" : ""}>{titles[page]}</h1>
        {useApp.getState().hidden && (
          <p className="readonly">
            Суммы скрыты.{" "}
            <button className="link" onClick={() => patch({ hidden: false })}>
              Показать суммы и включить управление лимитами
            </button>
          </p>
        )}
        {user.role === "viewer" && (
          <p className="readonly">Режим наблюдателя · только просмотр</p>
        )}
        {error && !panel && <p role="alert">{error}</p>}
        <motion.div
          key={page + "-" + view}
          initial={{ opacity: 0.55, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.23 }}
        >
          <Page />
        </motion.div>
        <footer>
          Демо-данные на 13 декабря 2026 г. · Без реальных транзакций{" "}
          <button className="link" onClick={() => open("about")}>
            О платформе
          </button>
        </footer>
      </main>
      {panel && <Dialog key={panel} />}
      {note && (
        <div className="toast" role="status">
          {note}
        </div>
      )}
    </MotionConfig>
  );
}
