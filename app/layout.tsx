import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "./style.css";
export const metadata = {
  title: "AUREX — Финансовый кабинет",
  description: "Демонстрация личного кабинета, карт, аналитики и инвестиций.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
