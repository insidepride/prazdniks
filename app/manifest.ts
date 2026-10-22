import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Праздникс — конструктор событий",
    short_name: "Праздникс",
    description: "Демонстрационный прототип агрегатора услуг для мероприятий.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8f1",
    theme_color: "#7a2e24",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
