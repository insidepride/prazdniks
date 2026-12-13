import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://event-aggregator-arkhangelsk.insideshminside.chatgpt.site"),
  title: "Праздникс — подрядчики для событий в Архангельске",
  description:
    "Каталог ведущих, фотографов, декораторов, площадок и других подрядчиков для событий в Архангельске и Архангельской области.",
  applicationName: "Праздникс",
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Праздникс — подрядчики Архангельска",
    description: "Ведущие, площадки, фотографы, декораторы и другие специалисты для событий в Архангельске и области.",
    url: "/",
    siteName: "Праздникс",
    locale: "ru_RU",
    type: "website",
  },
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
