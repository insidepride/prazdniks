import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Соберём — конструктор событий",
  description:
    "Демонстрационный прототип агрегатора услуг для мероприятий в Архангельске.",
  applicationName: "Соберём",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
