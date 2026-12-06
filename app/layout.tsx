import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Праздникс — подрядчики для событий в Архангельске",
  description:
    "Каталог ведущих, фотографов, декораторов, площадок и других подрядчиков для событий в Архангельске и Архангельской области.",
  applicationName: "Праздникс",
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
