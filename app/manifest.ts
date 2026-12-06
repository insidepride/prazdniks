import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Праздникс — подрядчики Архангельска",
    short_name: "Праздникс",
    description: "Каталог подрядчиков для событий в Архангельске и Архангельской области.",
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
