"use client";

/* eslint-disable @next/next/no-img-element -- images are local editorial assets */

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  BadgeCheck, Building2, CakeSlice, Camera, Car, ChevronDown, Heart,
  LayoutGrid, Lightbulb, List, MapPin, Menu, Mic2, Music2, Palette, PartyPopper, Search,
  ShieldCheck, Shirt, Sparkles, Store, Users, WandSparkles, X,
  type LucideIcon,
} from "lucide-react";
import { categories, cities, eventTypes, providers, searchAliases } from "@/lib/demo-data";
import type { CategoryId, DirectoryCategory, Provider } from "@/lib/marketplace-types";

const featuredCategoryIds: CategoryId[] = ["hosts", "photo-video", "decor", "venues", "catering", "shows"];
const featuredCategoryImages: Partial<Record<CategoryId, string>> = {
  hosts: "/images/category-hosts-editorial-v3.webp",
  "photo-video": "/images/category-photo-editorial-v3.webp",
  decor: "/images/category-decor-editorial-v3.webp",
  venues: "/images/category-venues-editorial-v3.webp",
  catering: "/images/category-catering-editorial-v3.webp",
  shows: "/images/category-shows-editorial-v3.webp",
};

const heroTiles: { id: CategoryId; src: string; label: string }[] = [
  { id: "hosts", src: "/images/category-hosts-editorial-v3.webp", label: "Ведущие" },
  { id: "decor", src: "/images/category-decor-editorial-v3.webp", label: "Декор" },
  { id: "photo-video", src: "/images/category-photo-editorial-v3.webp", label: "Фото и видео" },
  { id: "venues", src: "/images/category-venues-editorial-v3.webp", label: "Площадки" },
  { id: "shows", src: "/images/category-shows-editorial-v3.webp", label: "Шоу" },
];

const eventGuides = [
  { title: "Свадьба", eventType: "Свадьба", note: "Площадка, ведущий, фото, декор и команда дня" },
  { title: "День рождения", eventType: "День рождения", note: "От камерного ужина до большой вечеринки" },
  { title: "Корпоратив", eventType: "Корпоратив", note: "Программа, техника, кейтеринг и логистика" },
  { title: "Детский праздник", eventType: "Детский праздник", note: "Аниматоры, шоу, оформление и угощения" },
  { title: "Выпускной", eventType: "Выпускной", note: "Ведущий, музыка, площадка и съёмка" },
] as const;

type View = { kind: "home" } | { kind: "favorites" } | { kind: "category"; id: CategoryId } | { kind: "provider"; id: string };
type AuthState = { status: "loading" | "guest" | "signed-in"; displayName?: string };

const icons: Record<CategoryId, LucideIcon> = {
  planning: Users, hosts: Mic2, djs: Music2, musicians: Music2, shows: PartyPopper,
  "photo-video": Camera, decor: Palette, equipment: Lightbulb, venues: Building2,
  catering: Store, desserts: CakeSlice, kids: Sparkles, "beauty-fashion": Shirt,
  entertainment: WandSparkles, "transport-rentals": Car, other: ShieldCheck,
};

const parseHash = (): View => {
  if (typeof window === "undefined") return { kind: "home" };
  const hash = window.location.hash.replace(/^#/, "");
  if (hash === "favorites") return { kind: "favorites" };
  if (hash.startsWith("category/")) {
    const id = hash.slice(9) as CategoryId;
    if (categories.some((item) => item.id === id)) return { kind: "category", id };
  }
  if (hash.startsWith("provider/")) {
    const id = hash.slice(9);
    if (providers.some((item) => item.id === id)) return { kind: "provider", id };
  }
  return { kind: "home" };
};

const viewHash = (view: View) => view.kind === "home" ? "" : view.kind === "favorites" ? "favorites" : `${view.kind}/${view.id}`;

export function EventMarketplace() {
  const [view, setView] = useState<View>({ kind: "home" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CategoryId>("all");
  const [city, setCity] = useState("Все города");
  const [eventType, setEventType] = useState("Все события");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [auth, setAuth] = useState<AuthState>({ status: "loading" });
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setView(parseHash());
    window.addEventListener("hashchange", onHash);
    const timer = window.setTimeout(() => {
      onHash();
      const initialQuery = new URLSearchParams(window.location.search).get("q");
      if (initialQuery) setQuery(initialQuery);
      try { setFavorites(JSON.parse(localStorage.getItem("prazdniks-directory-favorites") ?? "[]")); } catch { setFavorites([]); }
      setFavoritesReady(true);
    }, 0);
    return () => { window.clearTimeout(timer); window.removeEventListener("hashchange", onHash); };
  }, []);
  useEffect(() => {
    if (!favoritesReady) return;
    localStorage.setItem("prazdniks-directory-favorites", JSON.stringify(favorites));
    if (auth.status !== "signed-in") return;
    const timer = window.setTimeout(() => {
      void fetch("/api/favorites", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: favorites }) });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [auth.status, favorites, favoritesReady]);
  useEffect(() => {
    if (!favoritesReady) return;
    let active = true;
    void (async () => {
      try {
        const me = await fetch("/api/me", { cache: "no-store" }).then((response) => response.json()) as { signedIn?: boolean; displayName?: string };
        if (!me.signedIn) { if (active) setAuth({ status: "guest" }); return; }
        const cloud = await fetch("/api/favorites", { cache: "no-store" }).then((response) => response.json()) as { ids?: string[] };
        if (!active) return;
        setFavorites((current) => [...new Set([...current, ...(cloud.ids ?? [])])]);
        setAuth({ status: "signed-in", displayName: me.displayName });
      } catch {
        if (active) setAuth({ status: "guest" });
      }
    })();
    return () => { active = false; };
  }, [favoritesReady]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [view]);

  const filtered = useMemo(() => {
    const raw = query.trim().toLocaleLowerCase("ru");
    const terms = new Set([raw]);
    Object.entries(searchAliases).forEach(([main, aliases]) => {
      if ([main, ...aliases].some((item) => raw.includes(item))) [main, ...aliases].forEach((item) => terms.add(item));
    });
    const matchingCategories = categories.filter((item) => [...terms].some((term) => term && [item.title, item.description, ...item.examples].join(" ").toLocaleLowerCase("ru").includes(term))).map((item) => item.id);
    return providers.filter((provider) => {
      const text = [provider.name, provider.description, provider.city, provider.coverage, ...provider.specialties, ...provider.services, ...provider.eventTypes].join(" ").toLocaleLowerCase("ru");
      const queryOk = !raw || [...terms].some((term) => term && text.includes(term)) || provider.categoryIds.some((id) => matchingCategories.includes(id));
      return queryOk
        && (category === "all" || provider.categoryIds.includes(category))
        && (city === "Все города" || provider.city === city || provider.coverage.includes(city))
        && (eventType === "Все события" || provider.eventTypes.includes(eventType));
    });
  }, [category, city, eventType, query]);

  const navigate = (next: View) => {
    const hash = viewHash(next);
    if (hash) window.location.hash = hash;
    else history.pushState(null, "", window.location.pathname + window.location.search);
    setView(next);
    setMenuOpen(false);
  };
  const openCatalog = () => {
    navigate({ kind: "home" });
    window.setTimeout(() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" }), 80);
  };
  const selectCategory = (id: CategoryId) => {
    setCategory(id); setQuery(""); setCity("Все города"); setEventType("Все события");
    navigate({ kind: "category", id });
  };
  const selectEventGuide = (value: string) => {
    setQuery(""); setCategory("all"); setCity("Все города"); setEventType(value);
    navigate({ kind: "home" });
    window.setTimeout(() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" }), 100);
  };
  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const selectedCategory = view.kind === "category" ? categories.find((item) => item.id === view.id) : undefined;
  const selectedProvider = view.kind === "provider" ? providers.find((item) => item.id === view.id) : undefined;

  return <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#f7f8f8] text-[#111314]">
    <Header favorites={favorites.length} auth={auth} menuOpen={menuOpen} onMenu={() => setMenuOpen((value) => !value)} onHome={() => navigate({ kind: "home" })} onCatalog={openCatalog} onFavorites={() => navigate({ kind: "favorites" })} onAdd={() => setAddOpen(true)} />
    {view.kind === "home" && <Home query={query} category={category} city={city} eventType={eventType} filtered={filtered} favorites={favorites} onQuery={setQuery} onCategory={selectCategory} onCategoryFilter={setCategory} onCity={setCity} onEventType={setEventType} onEventGuide={selectEventGuide} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} onAdd={() => setAddOpen(true)} />}
    {view.kind === "favorites" && <ProviderListPage title="Избранное" description="Профили, которые вы сохранили на этом устройстве." items={providers.filter((provider) => favorites.includes(provider.id))} favorites={favorites} onBack={openCatalog} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} />}
    {selectedCategory && <CategoryPage item={selectedCategory} items={providers.filter((provider) => provider.categoryIds.includes(selectedCategory.id))} favorites={favorites} onBack={() => navigate({ kind: "home" })} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} onAdd={() => setAddOpen(true)} />}
    {selectedProvider && <ProviderPage provider={selectedProvider} favorite={favorites.includes(selectedProvider.id)} favorites={favorites} onBack={openCatalog} onFavorite={() => toggleFavorite(selectedProvider.id)} onCategory={selectCategory} onProvider={(id) => navigate({ kind: "provider", id })} onToggleFavorite={toggleFavorite} />}
    <Footer onAdd={() => setAddOpen(true)} onHome={() => navigate({ kind: "home" })} />
    {addOpen && <AddCompanyModal onClose={() => setAddOpen(false)} />}
  </div>;
}

function Header({ favorites, auth, menuOpen, onMenu, onHome, onCatalog, onFavorites, onAdd }: { favorites: number; auth: AuthState; menuOpen: boolean; onMenu: () => void; onHome: () => void; onCatalog: () => void; onFavorites: () => void; onAdd: () => void }) {
  return <header className="sticky top-0 z-40 border-b border-[#dfe2e4] bg-white/90 backdrop-blur-xl">
    <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
      <button onClick={onHome} aria-label="На главную" className="font-display text-[27px] leading-none tracking-[-.045em]">Праздникс</button>
      <nav className="hidden items-center gap-7 md:flex"><button onClick={onCatalog} className="nav-link">Каталог</button><button onClick={onFavorites} className="nav-link">Избранное{favorites ? ` ${favorites}` : ""}</button>{auth.status === "signed-in" ? <a href="/signout-with-chatgpt?return_to=/" target="_top" className="nav-link" title={auth.displayName}>Выйти</a> : <a href="/signin-with-chatgpt?return_to=/" target="_top" className="nav-link">Войти</a>}<button onClick={onAdd} className="primary-button">Добавить компанию</button></nav>
      <button onClick={onMenu} className="grid size-11 place-items-center border border-[#d1cbc1] md:hidden" aria-label="Открыть меню">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
    {menuOpen && <div className="border-t border-[#dfe2e4] bg-white p-4 md:hidden"><button onClick={onCatalog} className="mobile-nav-link">Каталог</button><button onClick={onFavorites} className="mobile-nav-link">Избранное {favorites}</button>{auth.status === "signed-in" ? <a href="/signout-with-chatgpt?return_to=/" target="_top" className="mobile-nav-link">Выйти из аккаунта</a> : <a href="/signin-with-chatgpt?return_to=/" target="_top" className="mobile-nav-link">Войти и сохранить избранное</a>}<button onClick={onAdd} className="primary-button mt-3 w-full">Добавить компанию</button></div>}
  </header>;
}

function Home({ query, category, city, eventType, filtered, favorites, onQuery, onCategory, onCategoryFilter, onCity, onEventType, onEventGuide, onProvider, onFavorite, onAdd }: { query: string; category: "all" | CategoryId; city: string; eventType: string; filtered: Provider[]; favorites: string[]; onQuery: (value: string) => void; onCategory: (id: CategoryId) => void; onCategoryFilter: (id: "all" | CategoryId) => void; onCity: (value: string) => void; onEventType: (value: string) => void; onEventGuide: (value: string) => void; onProvider: (id: string) => void; onFavorite: (id: string) => void; onAdd: () => void }) {
  const [spotlightId, setSpotlightId] = useState<CategoryId>("hosts");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  return <main>
    <section className="hero-fresh overflow-hidden border-b border-[#dfe2e4]"><div className="mx-auto w-full max-w-[1320px] px-5 pb-12 pt-14 text-center sm:px-8 sm:pt-16 lg:px-10 lg:pb-20 lg:pt-24">
      <p className="eyebrow">Архангельск и область</p><h1 className="font-display mx-auto mt-7 max-w-5xl text-[clamp(43px,12vw,104px)] leading-[.92] tracking-[-.06em]">Люди, которые создают события</h1><p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-[#666a6e] sm:text-[18px] sm:leading-8">Современный каталог специалистов, компаний и площадок — с прямыми контактами и понятными направлениями.</p><div className="mx-auto mt-9 w-full max-w-3xl text-left sm:mt-10"><SearchPanel query={query} city={city} eventType={eventType} onQuery={onQuery} onCity={onCity} onEventType={onEventType} /></div>
      <div className="hero-gallery mt-14" aria-label="Направления каталога">{heroTiles.map((tile, index) => <button key={tile.id} onClick={() => onCategory(tile.id)} className="hero-tile" style={{ "--lift": `${Math.abs(index - 2) * 10}px`, "--angle": `${(index - 2) * 2}deg` } as React.CSSProperties}><span className="hero-tile-image"><img src={tile.src} alt="" /></span><span className="hero-tile-label">{tile.label}</span></button>)}</div>
    </div></section>

    <section className="border-b border-[#dfe2e4] bg-white"><div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <SectionHeading eyebrow="Быстрый старт" title="Какое событие вы готовите?" text="Выберите повод — каталог сразу оставит подрядчиков, которые работают с таким форматом." />
      <div className="event-guide-grid mt-8">{eventGuides.map((guide, index) => <button key={guide.eventType} onClick={() => onEventGuide(guide.eventType)} className="event-guide-card"><span>0{index + 1}</span><strong>{guide.title}</strong><small>{guide.note}</small><b>{providers.filter((provider) => provider.eventTypes.includes(guide.eventType)).length || "—"} профилей</b></button>)}</div>
    </div></section>

    <section className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow="Направления" title="Найдите свою команду" text="Переключайте направления и сразу смотрите, что входит в каждое из них." />
      <CategoryShowcase activeId={spotlightId} onActive={setSpotlightId} onOpen={onCategory} />
      <div className="mt-5 grid border-l border-t border-[#d8d2c8] sm:grid-cols-2 lg:grid-cols-5">{categories.filter((item) => !featuredCategoryIds.includes(item.id)).map((item) => <CategoryTile key={item.id} item={item} count={providers.filter((provider) => provider.categoryIds.includes(item.id)).length} onClick={() => onCategory(item.id)} />)}</div>
    </section>

    <section id="catalog" className="scroll-mt-24 border-y border-[#dfe2e4] bg-[#f0f2f3] py-16 lg:py-24"><div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><SectionHeading eyebrow="Каталог" title="Специалисты и компании" text="Партнёры отмечены отдельно. Остальные карточки собраны по открытым профессиональным источникам." /><button onClick={onAdd} className="outline-button shrink-0">Добавить компанию</button></div>
      <div className="mt-10 grid gap-3 lg:grid-cols-[1fr_260px_260px]"><label className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#2f5e51]" size={19} /><input value={query} onChange={(event) => onQuery(event.target.value)} className="form-control pl-12" placeholder="Кого или что вы ищете?" /></label><Select value={city} values={cities} onChange={onCity} /><Select value={eventType} values={eventTypes} onChange={onEventType} /></div>
      <div className="scrollbar-none mt-5 flex gap-2 overflow-x-auto pb-2"><FilterButton active={category === "all"} onClick={() => onCategoryFilter("all")}>Все</FilterButton>{categories.map((item) => <FilterButton key={item.id} active={category === item.id} onClick={() => onCategoryFilter(item.id)}>{item.shortTitle}</FilterButton>)}</div>
      <div className="mt-9 flex min-w-0 items-center justify-between gap-3 border-b border-[#c7c0b5] pb-4"><p className="shrink-0 text-sm font-semibold" aria-live="polite">Найдено: {filtered.length}</p><div className="flex min-w-0 items-center justify-end gap-3">{(category !== "all" || query || city !== "Все города" || eventType !== "Все события") && <button onClick={() => { onCategoryFilter("all"); onQuery(""); onCity("Все города"); onEventType("Все события"); }} className="text-link">Сбросить</button>}<div className="layout-switch shrink-0" aria-label="Вид каталога"><button className={layout === "grid" ? "is-active" : ""} onClick={() => setLayout("grid")} aria-label="Сетка"><LayoutGrid size={17} /></button><button className={layout === "list" ? "is-active" : ""} onClick={() => setLayout("list")} aria-label="Список"><List size={18} /></button></div></div></div>
      {filtered.length ? <div className={`provider-results mt-8 ${layout === "list" ? "is-list" : "is-grid"}`}>{filtered.map((provider, index) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} layout={layout} index={index} />)}</div> : <EmptyState title="Ничего не найдено" text="Попробуйте убрать часть фильтров или найти услугу другим словом." onAction={() => { onCategoryFilter("all"); onQuery(""); onCity("Все города"); onEventType("Все события"); }} action="Сбросить фильтры" />}
    </div></section>

    <section className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:px-10 lg:py-24"><div className="grid border border-[#d9e2dd] bg-white lg:grid-cols-[1.25fr_.75fr]"><div className="p-8 sm:p-12"><p className="eyebrow">Для подрядчиков</p><h2 className="font-display mt-5 max-w-2xl text-4xl leading-tight tracking-[-.035em] sm:text-5xl">Профиль в региональном каталоге</h2><p className="mt-6 max-w-2xl text-base leading-7 text-[#666a6e]">На старте размещение бесплатно. Публикуем услуги, географию и прямые контакты после проверки.</p><button onClick={onAdd} className="primary-button mt-8">Добавить компанию</button></div><div className="border-t border-[#d9e2dd] bg-[#dfe9e3] p-8 text-[#18382f] sm:p-12 lg:border-l lg:border-t-0"><p className="eyebrow !text-[#18382f]">Честная выдача</p><p className="mt-5 text-sm leading-7">Платное продвижение появится позже и будет явно отмечено. Полезность органической выдачи сохраняется.</p><div className="mt-7 border-t border-[#b9cec4] pt-6"><p className="text-xs font-semibold uppercase tracking-[.12em]">Как читать карточки</p><p className="mt-3 text-sm leading-6">«Данные от партнёра» — профиль подтверждён исполнителем. «Открытый источник» — мы указали ссылку, но ещё ждём подтверждения владельца.</p></div></div></div></section>
  </main>;
}

function SearchPanel({ query, city, eventType, onQuery, onCity, onEventType }: { query: string; city: string; eventType: string; onQuery: (value: string) => void; onCity: (value: string) => void; onEventType: (value: string) => void }) {
  return <div className="border border-[#cfd8d3] bg-white/95 shadow-[0_20px_70px_rgba(24,56,47,.09)]"><label className="relative block"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#2f5e51]" size={20} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Кого или что вы ищете?" className="h-16 w-full bg-transparent pl-12 pr-4 text-base outline-none" /></label><div className="grid border-t border-[#d9e2dd] sm:grid-cols-2"><Select value={city} values={cities} onChange={onCity} bare /><Select value={eventType} values={eventTypes} onChange={onEventType} bare border /></div></div>;
}

function CategoryTile({ item, count, onClick }: { item: DirectoryCategory; count: number; onClick: () => void }) {
  const Icon = icons[item.id];
  return <button onClick={onClick} className="group min-h-44 border-b border-r border-[#d9e2dd] bg-white p-6 text-left transition duration-300 hover:bg-[#e8f0ec] sm:p-7"><div className="flex items-start justify-between"><Icon size={22} strokeWidth={1.35} className="text-[#2f5e51] transition group-hover:text-[#18382f]" /><span className="text-xs text-[#8a9094] transition group-hover:text-[#18382f]">{count || "—"}</span></div><h3 className="font-display mt-9 text-2xl leading-tight tracking-[-.025em]">{item.shortTitle}</h3><p className="mt-3 text-sm leading-5 text-[#6b7074] transition group-hover:text-[#35453f]">{item.examples.slice(0, 3).join(", ")}</p></button>;
}

function CategoryShowcase({ activeId, onActive, onOpen }: { activeId: CategoryId; onActive: (id: CategoryId) => void; onOpen: (id: CategoryId) => void }) {
  const item = categories.find((categoryItem) => categoryItem.id === activeId)!;
  const image = featuredCategoryImages[activeId] ?? "/images/services-minimal.png";
  const count = providers.filter((provider) => provider.categoryIds.includes(activeId)).length;
  return <div className="category-showcase mt-11"><div className="category-tabs">{featuredCategoryIds.map((id) => { const categoryItem = categories.find((entry) => entry.id === id)!; return <button key={id} onMouseEnter={() => onActive(id)} onFocus={() => onActive(id)} onClick={() => onActive(id)} className={activeId === id ? "is-active" : ""}><span>{categoryItem.shortTitle}</span><small>{providers.filter((provider) => provider.categoryIds.includes(id)).length || "—"}</small></button>; })}</div><div className="category-stage"><MotionConfig reducedMotion="user"><AnimatePresence mode="wait" initial={false}><motion.button key={activeId} onClick={() => onOpen(activeId)} className="category-stage-inner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .3, ease: [.22, 1, .36, 1] }}><span className="category-stage-media"><img src={image} alt="" /></span><span className="category-stage-copy"><small>{count ? `${count} профилей` : "Раздел пополняется"}</small><strong>{item.title}</strong><em>{item.examples.slice(0, 4).join(" · ")}</em><b>Открыть раздел</b></span></motion.button></AnimatePresence></MotionConfig></div></div>;
}

function ProviderCard({ provider, favorite, onOpen, onFavorite, layout = "grid", index = 0 }: { provider: Provider; favorite: boolean; onOpen: () => void; onFavorite: () => void; layout?: "grid" | "list"; index?: number }) {
  return <article className={`provider-card-modern ${layout === "list" ? "is-list" : ""}`} style={{ "--delay": `${Math.min(index, 8) * 45}ms` } as React.CSSProperties}><div className="provider-card-media"><button onClick={onOpen} className="absolute inset-0" aria-label={`Открыть профиль ${provider.name}`}>{provider.cover ? <img src={provider.cover} alt="" /> : <span className="provider-monogram">{getInitials(provider.name)}</span>}</button><button onClick={onFavorite} className={`favorite-button ${favorite ? "is-active" : ""}`} aria-label="Добавить в избранное"><Heart size={18} fill={favorite ? "currentColor" : "none"} /></button></div><div className="provider-card-body"><div className="flex items-start justify-between gap-4"><div><p className="provider-kicker">{provider.specialties[0]}</p><h3 className="font-display mt-2 text-3xl leading-tight tracking-[-.04em]">{provider.name}</h3></div>{provider.verified && <BadgeCheck className="shrink-0 text-[#45634b]" size={20} />}</div><p className="mt-4 line-clamp-2 text-sm leading-6 text-[#64686c]">{provider.description}</p><div className="mt-5 flex items-center gap-2 border-t border-[#dfe2e4] pt-4 text-xs text-[#72777b]"><MapPin size={14} />{provider.coverage}</div><div className={`profile-status mt-4 ${provider.verified ? "is-verified" : ""}`}><ShieldCheck size={14} /><span>{provider.verified ? "Данные от партнёра" : "Открытый источник"}</span></div><button onClick={onOpen} className="mt-5 text-sm font-semibold text-[#2f5e51] underline decoration-[#b8d1c6] underline-offset-4">Открыть профиль</button></div></article>;
}

function CategoryPage({ item, items, favorites, onBack, onProvider, onFavorite, onAdd }: { item: DirectoryCategory; items: Provider[]; favorites: string[]; onBack: () => void; onProvider: (id: string) => void; onFavorite: (id: string) => void; onAdd: () => void }) {
  const Icon = icons[item.id];
  return <main><section className="border-b border-[#d9e2dd]"><div className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8 lg:px-10 lg:py-20"><button onClick={onBack} className="text-link">Все направления</button><div className="mt-12 grid gap-8 lg:grid-cols-[.8fr_1.2fr]"><div><Icon size={27} strokeWidth={1.25} className="text-[#2f5e51]" /><h1 className="font-display mt-6 text-5xl leading-[.98] tracking-[-.045em] sm:text-7xl">{item.title}</h1></div><div className="lg:pt-12"><p className="max-w-2xl text-lg leading-8 text-[#59645f]">{item.description}</p><p className="mt-5 text-sm text-[#727d78]">{items.length ? `Профилей в разделе: ${items.length}` : "Профили проходят проверку"}</p></div></div></div></section><section className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8 lg:px-10 lg:py-20"><SectionHeading eyebrow="Специализации" title="Что входит в раздел" text="Формулировки участвуют в поиске. Один подрядчик может одновременно работать в нескольких направлениях." /><div className="mt-8 flex flex-wrap gap-2">{item.examples.map((example) => <span key={example} className="tag">{example}</span>)}</div>{items.length ? <div className="mt-14 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{items.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <EmptyState title="Профили добавляются" text="Раздел уже доступен для поиска. Мы публикуем только реальные карточки с понятным источником." onAction={onAdd} action="Добавить компанию" />}</section></main>;
}

function ProviderPage({ provider, favorite, favorites, onBack, onFavorite, onCategory, onProvider, onToggleFavorite }: { provider: Provider; favorite: boolean; favorites: string[]; onBack: () => void; onFavorite: () => void; onCategory: (id: CategoryId) => void; onProvider: (id: string) => void; onToggleFavorite: (id: string) => void }) {
  const related = providers.filter((item) => item.id !== provider.id && item.categoryIds.some((id) => provider.categoryIds.includes(id))).slice(0, 3);
  return <main className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8 lg:px-10 lg:py-16"><button onClick={onBack} className="text-link">К каталогу</button><section className="mt-8 grid border border-[#d9e2dd] lg:grid-cols-[1fr_1fr]"><div className="relative min-h-[380px] overflow-hidden bg-[#e7ece9] lg:min-h-[650px]">{provider.cover ? <img src={provider.cover} alt="" className="absolute inset-0 size-full object-cover" /> : <div className="provider-monogram absolute inset-0">{getInitials(provider.name)}</div>}</div><div className="flex flex-col justify-between p-7 sm:p-10 lg:p-12"><div><div className="flex items-center justify-between"><p className="eyebrow">Профиль подрядчика</p><button onClick={onFavorite} className={`grid size-11 place-items-center border ${favorite ? "border-[#1f4439] bg-[#1f4439] text-white" : "border-[#c6d1cc]"}`} aria-label="Добавить в избранное"><Heart size={18} fill={favorite ? "currentColor" : "none"} /></button></div><h1 className="font-display mt-7 text-5xl leading-[.98] tracking-[-.045em] sm:text-6xl">{provider.name}</h1><p className="mt-5 flex items-center gap-2 text-sm text-[#66716c]"><MapPin size={15} />{provider.coverage}</p><div className={`profile-status mt-5 w-fit ${provider.verified ? "is-verified" : ""}`}><ShieldCheck size={14} /><span>{provider.verified ? "Данные предоставлены партнёром" : "Карточка собрана по открытому источнику"}</span></div><p className="mt-8 text-base leading-8 text-[#59645f]">{provider.description}</p><div className="mt-7 flex flex-wrap gap-2">{provider.specialties.map((item) => <span key={item} className="tag">{item}</span>)}</div></div><div className="mt-10 border-t border-[#d9e2dd] pt-7"><p className="text-sm">{provider.priceLabel}</p>{provider.contacts.map((contact) => <a key={contact.url} href={contact.url} target={contact.type === "phone" ? undefined : "_blank"} rel={contact.type === "phone" ? undefined : "noreferrer"} className="primary-button mr-2 mt-5 w-full sm:w-auto">{contact.label}</a>)}<p className="mt-4 text-xs leading-5 text-[#78837e]">Условия и расчёты обсуждаются напрямую с подрядчиком.</p></div></div></section><section className="grid gap-8 py-14 lg:grid-cols-[.65fr_1.35fr] lg:py-20"><div><p className="eyebrow">Услуги</p><h2 className="font-display mt-4 text-4xl">Что можно заказать</h2></div><div className="border-t border-[#d9e2dd]">{provider.services.map((service) => <div key={service} className="border-b border-[#d9e2dd] py-5 text-lg">{service}</div>)}</div></section><section className="border-t border-[#d9e2dd] py-10"><div className="flex flex-wrap gap-2">{provider.categoryIds.map((id) => <button key={id} onClick={() => onCategory(id)} className="outline-button">{categories.find((item) => item.id === id)?.shortTitle}</button>)}</div><p className="mt-7 text-xs text-[#78837e]">{provider.updatedLabel}</p></section>{related.length > 0 && <section className="border-t border-[#d9e2dd] py-14 lg:py-20"><SectionHeading eyebrow="Ещё в этом направлении" title="Похожие профили" text="Сравните специализации, географию и способ связи до обращения." /><div className="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{related.map((item) => <ProviderCard key={item.id} provider={item} favorite={favorites.includes(item.id)} onOpen={() => onProvider(item.id)} onFavorite={() => onToggleFavorite(item.id)} />)}</div></section>}</main>;
}

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("ru");
}

function ProviderListPage({ title, description, items, favorites, onBack, onProvider, onFavorite }: { title: string; description: string; items: Provider[]; favorites: string[]; onBack: () => void; onProvider: (id: string) => void; onFavorite: (id: string) => void }) {
  return <main className="mx-auto min-h-[70vh] max-w-[1320px] px-5 py-14 sm:px-8 lg:px-10 lg:py-20"><button onClick={onBack} className="text-link">К каталогу</button><div className="mt-10"><SectionHeading eyebrow="Подборка" title={title} text={description} /></div>{items.length ? <div className="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{items.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <EmptyState title="Здесь пока пусто" text="Сохраняйте профили сердцем, чтобы быстро вернуться к ним." onAction={onBack} action="Открыть каталог" />}</main>;
}

function AddCompanyModal({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState("sending"); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/company-applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      name: form.get("name"), profileType: form.get("profileType"), primaryCategory: form.get("primaryCategory"), specialties: form.get("specialties"), city: form.get("city"), coverage: form.get("coverage"), eventTypes: form.get("eventTypes"), description: form.get("description"), services: form.get("services"), priceLabel: form.get("priceLabel"), vkUrl: form.get("vkUrl"), phone: form.get("phone"), websiteUrl: form.get("websiteUrl"), telegramUrl: form.get("telegramUrl"), portfolioUrl: form.get("portfolioUrl"), website: form.get("website"), consent: form.get("consent") === "on",
    }) });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) { setError(result.error ?? "Не удалось отправить заявку."); setState("error"); return; }
    setState("success");
  };
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#101915]/70 p-3 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true"><div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto bg-[#f7f9f8] p-5 sm:p-9"><div className="flex items-start justify-between gap-5"><div><p className="eyebrow">Карточка подрядчика</p><h2 className="font-display mt-3 text-3xl sm:text-4xl">Добавить профиль</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#66716c]">Заполните то, что уже известно. Перед публикацией мы проверим контакты, описание и материалы.</p></div><button onClick={onClose} className="grid size-11 shrink-0 place-items-center border border-[#c7d2cd]" aria-label="Закрыть"><X size={19} /></button></div>{state === "success" ? <div className="py-14"><BadgeCheck size={30} className="text-[#2f5e51]" /><h3 className="font-display mt-5 text-4xl">Карточка принята</h3><p className="mt-5 text-base leading-7 text-[#5d6863]">Данные сохранены. Мы проверим их и свяжемся с вами перед публикацией профиля.</p><button onClick={onClose} className="primary-button mt-8">Готово</button></div> : <form onSubmit={submit} className="mt-8 grid gap-7"><FormSection title="Основное"><div className="grid gap-5 sm:grid-cols-2"><Field name="name" label="Имя или название бренда" placeholder="Анна Иванова / Event Studio" /><SelectField name="profileType" label="Тип профиля" values={[{ value: "specialist", label: "Специалист" }, { value: "company", label: "Компания или команда" }, { value: "venue", label: "Площадка" }]} /></div><div className="grid gap-5 sm:grid-cols-2"><SelectField name="primaryCategory" label="Основное направление" values={categories.map((item) => ({ value: item.id, label: item.title }))} /><Field name="specialties" label="Специализации" placeholder="Свадьбы, корпоративы, квизы" /></div></FormSection><FormSection title="География и события"><div className="grid gap-5 sm:grid-cols-2"><Field name="city" label="Основной город" placeholder="Архангельск" /><Field name="coverage" label="Где работаете" placeholder="Архангельск, Северодвинск и область" /></div><Field name="eventTypes" label="Для каких событий" placeholder="Свадьбы, дни рождения, корпоративы" /></FormSection><FormSection title="О профиле"><TextareaField name="description" required label="Короткое описание" placeholder="Чем вы полезны заказчику и чем отличаетесь" /><TextareaField name="services" label="Услуги" placeholder="Каждую услугу можно написать с новой строки" /><Field name="priceLabel" label="Ориентир стоимости" placeholder="От 15 000 ₽ / цена по запросу" /></FormSection><FormSection title="Контакты и портфолио"><p className="-mt-1 text-sm leading-6 text-[#66716c]">Укажите хотя бы один способ связи. Фото пока можно передать ссылкой на альбом или облачную папку.</p><div className="grid gap-5 sm:grid-cols-2"><Field name="vkUrl" label="ВКонтакте" placeholder="https://vk.ru/..." required={false} /><Field name="phone" label="Телефон" placeholder="+7 900 000-00-00" required={false} /><Field name="telegramUrl" label="Telegram" placeholder="https://t.me/..." required={false} /><Field name="websiteUrl" label="Сайт" placeholder="https://..." required={false} /></div><Field name="portfolioUrl" label="Портфолио или папка с фотографиями" placeholder="Альбом VK, Яндекс Диск или сайт" required={false} /></FormSection><label className="hidden" aria-hidden="true">Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label><label className="flex items-start gap-3 text-sm leading-6 text-[#5d6863]"><input required name="consent" type="checkbox" className="mt-1 size-4 accent-[#1f4439]" /><span>Согласен на обработку указанных данных для проверки и публикации профиля в каталоге.</span></label>{error && <p className="border border-[#a84958] bg-[#f5e8e9] p-3 text-sm text-[#7b2131]">{error}</p>}<button disabled={state === "sending"} type="submit" className="primary-button disabled:cursor-wait disabled:opacity-60">{state === "sending" ? "Сохраняем карточку…" : "Отправить карточку на проверку"}</button></form>}</div></div>;
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) { return <fieldset className="grid gap-5 border-t border-[#d6dfda] pt-6"><legend className="pr-4 text-xs font-semibold uppercase tracking-[.14em] text-[#2f5e51]">{title}</legend>{children}</fieldset>; }
function Field({ name, label, placeholder, required = true }: { name: string; label: string; placeholder: string; required?: boolean }) { return <label className="grid gap-2 text-sm font-semibold">{label}<input name={name} required={required} className="form-control" placeholder={placeholder} /></label>; }
function TextareaField({ name, label, placeholder, required = false }: { name: string; label: string; placeholder: string; required?: boolean }) { return <label className="grid gap-2 text-sm font-semibold">{label}<textarea name={name} required={required} className="form-textarea" placeholder={placeholder} /></label>; }
function SelectField({ name, label, values }: { name: string; label: string; values: { value: string; label: string }[] }) { return <label className="grid gap-2 text-sm font-semibold">{label}<span className="relative"><select name={name} required className="form-control appearance-none pr-10">{values.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" size={16} /></span></label>; }
function Select({ value, values, onChange, bare, border }: { value: string; values: string[]; onChange: (value: string) => void; bare?: boolean; border?: boolean }) { return <label className={`relative block ${border ? "sm:border-l sm:border-[#d7d0c6]" : ""}`}><select value={value} onChange={(event) => onChange(event.target.value)} className={`${bare ? "h-14" : "form-control"} w-full appearance-none bg-transparent px-4 pr-10 text-sm outline-none`}>{values.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" size={16} /></label>; }
function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) { return <button onClick={onClick} className={`shrink-0 border px-4 py-2.5 text-xs font-semibold transition ${active ? "border-[#1f4439] bg-[#1f4439] text-white" : "border-[#cbd6d1] bg-white text-[#52615b] hover:border-[#2f5e51]"}`}>{children}</button>; }
function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) { return <div className="max-w-3xl"><span className="eyebrow">{eyebrow}</span><h2 className="font-display mt-4 text-4xl leading-[1.04] tracking-[-.04em] sm:text-5xl">{title}</h2><p className="mt-5 max-w-2xl text-base leading-7 text-[#69625a]">{text}</p></div>; }
function EmptyState({ title, text, onAction, action }: { title: string; text: string; onAction: () => void; action: string }) { return <div className="mt-10 border border-dashed border-[#aebdb6] bg-[#f2f6f4] p-10 text-center sm:p-14"><Search className="mx-auto text-[#2f5e51]" size={25} /><h3 className="font-display mt-5 text-3xl">{title}</h3><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#5f6b65]">{text}</p><button onClick={onAction} className="outline-button mt-6">{action}</button></div>; }
function Footer({ onAdd, onHome }: { onAdd: () => void; onHome: () => void }) { return <footer className="border-t border-[#d1cbc0] bg-[#ece8e1]"><div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto] lg:px-10"><div><button onClick={onHome} className="font-display text-3xl">Праздникс</button><p className="mt-4 max-w-md text-sm leading-6 text-[#6e675f]">Каталог подрядчиков для мероприятий в Архангельске и Архангельской области.</p></div><button onClick={onAdd} className="outline-button self-start">Добавить компанию</button></div><div className="border-t border-[#d1cbc0] px-5 py-5 text-center text-xs text-[#777068]">Информационный каталог. Договор и расчёты происходят напрямую между посетителем и подрядчиком.</div></footer>; }
