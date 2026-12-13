import { EventMarketplace } from "@/components/event-marketplace";

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Праздникс",
    url: "https://event-aggregator-arkhangelsk.insideshminside.chatgpt.site/",
    description: "Каталог подрядчиков для мероприятий в Архангельске и Архангельской области.",
    areaServed: ["Архангельск", "Северодвинск", "Новодвинск", "Архангельская область"],
    potentialAction: {
      "@type": "SearchAction",
      target: "https://event-aggregator-arkhangelsk.insideshminside.chatgpt.site/?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} /><EventMarketplace /></>;
}
