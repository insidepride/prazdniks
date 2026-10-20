import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Соберём — конструктор событий",
    short_name: "Соберём",
    description: "Демонстрационный прототип агрегатора услуг для мероприятий.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7fb",
    theme_color: "#17172b",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
