"use client";

/* eslint-disable @next/next/no-img-element -- editorial art uses fixed local assets and CSS object-fit crops */

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CakeSlice, Camera, Car, ChevronDown, Heart, Lightbulb, MapPin, Menu, Mic2, Palette, PartyPopper, Search, ShieldCheck, Shirt, Sparkles, Store, TentTree, Users, WandSparkles, X, type LucideIcon } from "lucide-react";
import { categories, cities, providers } from "@/lib/demo-data";
import type { CategoryId, DirectoryCategory, Provider } from "@/lib/marketplace-types";

type View = { kind: "home" } | { kind: "favorites" } | { kind: "category"; id: CategoryId } | { kind: "provider"; id: string };
const icons: Record<CategoryId, LucideIcon> = { planning: Users, "hosts-music": Mic2, shows: PartyPopper, "photo-video": Camera, venues: Building2, food: CakeSlice, decor: Palette, equipment: Lightbulb, rentals: TentTree, transport: Car, beauty: WandSparkles, fashion: Shirt, "print-gifts": Sparkles, kids: Sparkles, staff: ShieldCheck, weddings: Heart, corporate: Store, other: Users };
const featuredIds: CategoryId[] = ["hosts-music", "photo-video", "venues", "food", "decor", "shows"];
const categoryImages: Partial<Record<CategoryId, string>> = {
  "hosts-music": "/images/category-hosts-music-v2.png",
  shows: "/images/category-shows-v2.png",
  "photo-video": "/images/category-photo-video-v2.png",
  venues: "/images/category-venues-v2.png",
  food: "/images/category-food-v2.png",
  decor: "/images/category-decor-v2.png",
};
const categoryImage = (id: CategoryId) => categoryImages[id] ?? "/images/prazdniks-editorial-space-v1.png";
const providerImage = (id: string) => id === "berry-balls" ? "/images/prazdniks-editorial-space-v1.png" : "/images/prazdniks-editorial-creative-v1.png";

export function EventMarketplace() {
  const [view, setView] = useState<View>({ kind: "home" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CategoryId>("all");
  const [city, setCity] = useState("Все города");
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(localStorage.getItem("prazdniks-directory-favorites") ?? "[]"); }
    catch { return []; }
  });
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { localStorage.setItem("prazdniks-directory-favorites", JSON.stringify(favorites)); }, [favorites]);
  useLayoutEffect(() => {
    const reset = () => window.scrollTo(0, 0);
    reset();
    const frame = requestAnimationFrame(reset);
    const timer = window.setTimeout(reset, 140);
    const anchorTimer = window.setTimeout(reset, 360);
    return () => { cancelAnimationFrame(frame); window.clearTimeout(timer); window.clearTimeout(anchorTimer); };
  }, [view]);

  const selected = view.kind === "provider" ? providers.find((item) => item.id === view.id) : undefined;
  const selectedDirectoryCategory = view.kind === "category" ? categories.find((item) => item.id === view.id) : undefined;
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru");
    const categoryMatches = categories.filter((item) => [item.title, item.shortTitle, item.description, ...item.examples].join(" ").toLocaleLowerCase("ru").includes(needle)).map((item) => item.id);
    return providers.filter((provider) => {
      const haystack = [provider.name, provider.description, provider.city, provider.coverage, ...provider.specialties, ...provider.services].join(" ").toLocaleLowerCase("ru");
      return (category === "all" || provider.categoryIds.includes(category)) && (city === "Все города" || provider.city === city || provider.coverage.includes(city)) && (!needle || haystack.includes(needle) || provider.categoryIds.some((id) => categoryMatches.includes(id)));
    });
  }, [category, city, query]);

  const navigate = (next: View) => { setView(next); setMenuOpen(false); };
  const openCatalog = () => { setView({ kind: "home" }); setMenuOpen(false); window.setTimeout(() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" }), 80); };
  const selectCategory = (id: CategoryId) => { setQuery(""); setCity("Все города"); setCategory(id); setView({ kind: "category", id }); setMenuOpen(false); };
  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  return <div className="min-h-screen bg-[#f3f0e9] text-[#1d1b19]">
    <Header favorites={favorites.length} menuOpen={menuOpen} onMenu={() => setMenuOpen((v) => !v)} onHome={() => navigate({ kind: "home" })} onCatalog={openCatalog} onFavorites={() => navigate({ kind: "favorites" })} onAdd={() => setAddOpen(true)} />
    {view.kind === "home" && <Home query={query} category={category} city={city} filtered={filtered} favorites={favorites} onQuery={setQuery} onCategory={selectCategory} onCategoryFilter={setCategory} onCity={setCity} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} onAdd={() => setAddOpen(true)} />}
    {view.kind === "favorites" && <Favorites items={providers.filter((provider) => favorites.includes(provider.id))} favorites={favorites} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} onCatalog={() => navigate({ kind: "home" })} />}
    {view.kind === "category" && selectedDirectoryCategory && <CategoryPage item={selectedDirectoryCategory} items={providers.filter((provider) => provider.categoryIds.includes(selectedDirectoryCategory.id))} favorites={favorites} onBack={() => navigate({ kind: "home" })} onProvider={(id) => navigate({ kind: "provider", id })} onFavorite={toggleFavorite} onAdd={() => setAddOpen(true)} />}
    {view.kind === "provider" && selected && <ProviderPage provider={selected} favorite={favorites.includes(selected.id)} onBack={() => navigate({ kind: "home" })} onFavorite={() => toggleFavorite(selected.id)} onCategory={selectCategory} />}
    <Footer onAdd={() => setAddOpen(true)} onHome={() => navigate({ kind: "home" })} />
    {addOpen && <AddCompanyModal onClose={() => setAddOpen(false)} />}
  </div>;
}

function Header({ favorites, menuOpen, onMenu, onHome, onCatalog, onFavorites, onAdd }: { favorites: number; menuOpen: boolean; onMenu: () => void; onHome: () => void; onCatalog: () => void; onFavorites: () => void; onAdd: () => void }) {
  return <header className="sticky top-0 z-40 border-b border-[#d9d3c8] bg-[#f3f0e9]/95 backdrop-blur-xl">
    <div className="mx-auto flex h-17 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
      <button onClick={onHome} className="flex items-baseline gap-3" aria-label="На главную"><span className="font-display text-[27px] leading-none tracking-[-.04em]">Праздникс</span><span className="hidden text-[10px] font-semibold uppercase tracking-[.19em] text-[#766f67] sm:inline">Архангельск · область</span></button>
      <nav className="hidden items-center gap-8 md:flex"><button onClick={onCatalog} className="nav-link">Каталог</button><button onClick={onFavorites} className="nav-link">Избранное{favorites ? ` · ${favorites}` : ""}</button><button onClick={onAdd} className="primary-button">Добавить профиль</button></nav>
      <button onClick={onMenu} className="grid size-11 place-items-center border border-[#cfc8bc] md:hidden" aria-label="Открыть меню">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
    {menuOpen && <div className="border-t border-[#d9d3c8] bg-[#f3f0e9] p-4 md:hidden"><button onClick={onCatalog} className="mobile-nav-link">Каталог</button><button onClick={onFavorites} className="mobile-nav-link">Избранное · {favorites}</button><button onClick={onAdd} className="primary-button mt-3 w-full">Добавить профиль</button></div>}
  </header>;
}

function Home({ query, category, city, filtered, favorites, onQuery, onCategory, onCategoryFilter, onCity, onProvider, onFavorite, onAdd }: { query: string; category: "all" | CategoryId; city: string; filtered: Provider[]; favorites: string[]; onQuery: (v: string) => void; onCategory: (id: CategoryId) => void; onCategoryFilter: (id: "all" | CategoryId) => void; onCity: (v: string) => void; onProvider: (id: string) => void; onFavorite: (id: string) => void; onAdd: () => void }) {
  const featured = categories.filter((item) => featuredIds.includes(item.id));
  const additional = categories.filter((item) => !featuredIds.includes(item.id));
  const selectedCategory = category === "all" ? undefined : categories.find((item) => item.id === category);
  return <main>
    <section className="border-b border-[#d9d3c8]"><div className="mx-auto grid min-h-[720px] max-w-[1440px] lg:grid-cols-[.96fr_1.04fr]">
      <div className="flex flex-col justify-between px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20"><div><p className="eyebrow">Городской гид · Архангельск и область</p><h1 className="font-display mt-9 max-w-3xl text-[48px] leading-[.94] tracking-[-.055em] sm:text-[70px] lg:text-[82px]">Люди, которые создают события</h1><p className="mt-8 max-w-xl text-[17px] leading-7 text-[#665f58]">Проверяем и собираем в одном месте специалистов и компании event-индустрии региона — от ведущих и фотографов до площадок, декора и техники.</p></div><div className="mt-12"><SearchBox query={query} city={city} onQuery={onQuery} onCity={onCity} /><p className="mt-5 max-w-lg text-xs leading-5 text-[#817970]">Ищите по услуге, имени или формату события. Профили ведут на прямые контакты подрядчиков.</p></div></div>
      <div className="relative min-h-[430px] overflow-hidden border-t border-[#d9d3c8] lg:min-h-full lg:border-l lg:border-t-0"><img src="/images/prazdniks-editorial-hero-v1.png" alt="Редакционная композиция Праздникс" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" /><div className="absolute bottom-5 left-5 right-5 flex items-end justify-between border-t border-white/55 pt-3 text-white sm:bottom-8 sm:left-8 sm:right-8"><span className="text-[10px] font-semibold uppercase tracking-[.18em]">Северный editorial</span><span className="font-display text-2xl italic">01</span></div></div>
    </div></section>

    <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28" id="directions">
      <SectionTitle number="01" eyebrow="Направления" title="Найдите нужную команду" text="Ключевые направления — крупно. Остальные услуги собраны ниже, чтобы каталог оставался лёгким и понятным." />
      <div className="mt-12 grid gap-px overflow-hidden border border-[#d1cbc0] bg-[#d1cbc0] md:grid-cols-2 lg:grid-cols-12">{featured.map((item, index) => <EditorialCategoryCard key={item.id} item={item} index={index} count={providers.filter((p) => p.categoryIds.includes(item.id)).length} onClick={() => onCategory(item.id)} />)}</div>
      <div className="mt-12 border-t border-[#bdb6ab]">{additional.map((item, index) => <CompactCategoryRow key={item.id} item={item} index={index + 7} count={providers.filter((p) => p.categoryIds.includes(item.id)).length} onClick={() => onCategory(item.id)} />)}</div>
    </section>

    <section id="catalog" className="scroll-mt-24 border-y border-[#d9d3c8] bg-[#e9e4dc] py-20 lg:py-28"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <SectionTitle number="02" eyebrow="Каталог" title="Проверенные профили" text="Публикуем только подтверждённые данные. Если компания ещё не передала фотографии, используем отдельную редакционную обложку и прямо это отмечаем." />
      <div className="scrollbar-none mt-9 flex gap-2 overflow-x-auto border-y border-[#c7c0b5] py-4"><FilterButton active={category === "all"} onClick={() => onCategoryFilter("all")}>Все</FilterButton>{categories.map((item) => <FilterButton key={item.id} active={category === item.id} onClick={() => onCategoryFilter(item.id)}>{item.shortTitle}</FilterButton>)}</div>
      {selectedCategory && <div className="mt-8 grid gap-8 border border-[#c7c0b5] bg-[#f3f0e9] p-6 sm:p-8 lg:grid-cols-[.7fr_1.3fr]"><div><p className="eyebrow">Что входит в раздел</p><h3 className="font-display mt-4 text-4xl leading-none">{selectedCategory.title}</h3><p className="mt-5 text-sm leading-6 text-[#69625a]">{selectedCategory.description}</p></div><div className="grid content-start gap-px bg-[#d2cbc0] sm:grid-cols-2">{selectedCategory.examples.map((item) => <div key={item} className="bg-[#f3f0e9] px-4 py-4 text-sm">{item}</div>)}</div></div>}
      <div className="mt-10 flex items-end justify-between gap-5"><p className="font-display text-3xl">{filtered.length ? `${filtered.length} ${filtered.length === 1 ? "профиль" : "профиля"}` : "Профилей пока нет"}</p>{(category !== "all" || query) && <button onClick={() => { onCategoryFilter("all"); onQuery(""); }} className="text-link">Сбросить фильтры</button>}</div>
      {filtered.length ? <div className="mt-8 grid gap-8 lg:grid-cols-2">{filtered.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <div className="mt-8"><EmptyState title="Компании ещё добавляются" text="Направление уже работает: выше можно посмотреть все специальности внутри него. Реальные профили появятся после проверки данных — без выдуманных названий и контактов." onAction={onAdd} action="Добавить профиль" /></div>}
    </div></section>

    <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28"><div className="grid bg-[#211f1d] text-[#f3f0e9] lg:grid-cols-[1.2fr_.8fr]">
      <div className="p-8 sm:p-12 lg:p-16"><p className="eyebrow !text-[#c99c78]">Для подрядчиков</p><h2 className="font-display mt-6 max-w-3xl text-4xl leading-[1.02] tracking-[-.04em] sm:text-6xl">Станьте частью городского event-гида</h2><p className="mt-7 max-w-2xl text-base leading-7 text-[#c8c0b6]">На старте размещение бесплатно. Мы проверим информацию и соберём аккуратный профиль с услугами, географией и прямыми контактами.</p><button onClick={onAdd} className="light-button mt-9">Добавить профиль <ArrowRight size={17} /></button></div>
      <div className="border-t border-white/15 bg-[#542432] p-8 sm:p-12 lg:border-l lg:border-t-0 lg:p-14"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#dec3ae]">Прозрачное продвижение</p><p className="font-display mt-8 text-3xl leading-tight">Платные позиции появятся позже и всегда будут отмечены.</p><p className="mt-6 text-sm leading-6 text-[#decfd0]">Органическая выдача продолжит учитывать соответствие запросу, полноту профиля, актуальность и отзывы — а не только оплату.</p></div>
    </div></section>
  </main>;
}

function SearchBox({ query, city, onQuery, onCity }: { query: string; city: string; onQuery: (v: string) => void; onCity: (v: string) => void }) {
  return <div className="border-y border-[#9f978b] py-2 sm:flex"><label className="relative flex min-h-16 flex-1 items-center"><Search className="absolute left-1 text-[#542432]" size={21} strokeWidth={1.6} /><input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Ведущий, фотограф, площадка…" className="h-16 w-full bg-transparent pl-10 pr-4 text-base outline-none placeholder:text-[#8e867c]" /></label><div className="relative border-t border-[#c9c2b8] sm:w-56 sm:border-l sm:border-t-0"><select value={city} onChange={(e) => onCity(e.target.value)} className="h-16 w-full appearance-none bg-transparent px-5 pr-10 text-sm font-semibold outline-none">{cities.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" size={17} /></div></div>;
}

function EditorialCategoryCard({ item, index, count, onClick }: { item: DirectoryCategory; index: number; count: number; onClick: () => void }) {
  const Icon = icons[item.id]; const large = index === 0 || index === 3;
  return <button onClick={onClick} className={`group relative min-h-[390px] overflow-hidden bg-[#1f1d1b] text-left text-white ${large ? "lg:col-span-7" : "lg:col-span-5"}`}><img src={categoryImage(item.id)} alt="" className="absolute inset-0 size-full object-cover opacity-65 transition duration-700 group-hover:scale-[1.025] group-hover:opacity-78" /><div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/20" /><div className="relative flex h-full min-h-[390px] flex-col justify-between p-7 sm:p-9"><div className="flex items-start justify-between"><span className="text-[11px] font-semibold tracking-[.18em]">0{index + 1}</span><Icon size={24} strokeWidth={1.25} /></div><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-white/65">{count ? `${count} проф.` : "Раздел каталога"}</p><h3 className="font-display mt-4 max-w-xl text-4xl leading-[1.02] tracking-[-.035em] sm:text-5xl">{item.shortTitle}</h3><p className="mt-4 max-w-xl text-sm leading-6 text-white/72">{item.description}</p></div></div></button>;
}

function CompactCategoryRow({ item, index, count, onClick }: { item: DirectoryCategory; index: number; count: number; onClick: () => void }) {
  const Icon = icons[item.id];
  return <button onClick={onClick} className="group grid w-full grid-cols-[36px_1fr_auto] items-center gap-4 border-b border-[#bdb6ab] py-5 text-left sm:grid-cols-[64px_1fr_180px_auto]"><span className="text-xs text-[#8b8379]">{String(index).padStart(2, "0")}</span><span className="font-display text-2xl tracking-[-.02em] sm:text-3xl">{item.shortTitle}</span><span className="hidden text-sm text-[#756d65] sm:block">{item.examples.slice(0, 2).join(" · ")}</span><span className="flex items-center gap-4"><span className="hidden text-[10px] uppercase tracking-[.15em] text-[#8b8379] md:block">{count ? `${count} проф.` : "скоро"}</span><Icon className="transition group-hover:translate-x-1" size={19} strokeWidth={1.3} /></span></button>;
}

function ProviderCard({ provider, favorite, onOpen, onFavorite }: { provider: Provider; favorite: boolean; onOpen: () => void; onFavorite: () => void }) {
  return <article className="provider-card"><div className="relative min-h-[300px] overflow-hidden bg-[#2b2825] sm:min-h-[380px]"><button onClick={onOpen} className="absolute inset-0" aria-label={`Открыть профиль ${provider.name}`}><img src={providerImage(provider.id)} alt="" className="size-full object-cover transition duration-700 hover:scale-[1.02]" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-5 pb-5 pt-20 text-left text-[10px] font-semibold uppercase tracking-[.15em] text-white/75">Редакционная обложка · фотографии профиля готовятся</span></button><button onClick={onFavorite} className={`absolute right-4 top-4 grid size-11 place-items-center border backdrop-blur ${favorite ? "border-[#542432] bg-[#542432] text-white" : "border-white/55 bg-white/80 text-[#211f1d]"}`} aria-label="Избранное"><Heart size={19} fill={favorite ? "currentColor" : "none"} strokeWidth={1.5} /></button></div><div className="border-x border-b border-[#c9c2b8] bg-[#f3f0e9] p-6 sm:p-8"><div className="flex items-start justify-between gap-5"><div><p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#7b3748]">{provider.specialties[0]}</p><h3 className="font-display mt-3 text-3xl leading-none tracking-[-.03em] sm:text-4xl">{provider.name}</h3></div>{provider.verified && <span className="mt-1 flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[.13em] text-[#4c5d50]"><BadgeCheck size={17} /> Проверено</span>}</div><p className="mt-6 line-clamp-3 text-sm leading-6 text-[#665f58]">{provider.description}</p><div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-y border-[#d5cec3] py-4 text-xs text-[#625b54]"><span className="flex items-center gap-2"><MapPin size={14} />{provider.coverage}</span><span>{provider.priceLabel}</span></div><button onClick={onOpen} className="mt-6 flex items-center gap-3 text-sm font-semibold uppercase tracking-[.11em] text-[#542432]">Смотреть профиль <ArrowRight size={16} /></button></div></article>;
}

function CategoryPage({ item, items, favorites, onBack, onProvider, onFavorite, onAdd }: { item: DirectoryCategory; items: Provider[]; favorites: string[]; onBack: () => void; onProvider: (id: string) => void; onFavorite: (id: string) => void; onAdd: () => void }) {
  const Icon = icons[item.id];
  return <main>
    <section className="border-b border-[#d1cbc0]"><div className="mx-auto grid min-h-[520px] max-w-[1440px] lg:grid-cols-[.9fr_1.1fr]">
      <div className="flex flex-col justify-between px-5 py-10 sm:px-8 lg:px-12 lg:py-14"><button onClick={onBack} className="text-link flex items-center gap-2 self-start"><ArrowLeft size={16} /> Все направления</button><div className="mt-16"><div className="flex items-center gap-3 text-[#7b3748]"><Icon size={22} strokeWidth={1.3} /><span className="eyebrow">Категория</span></div><h1 className="font-display mt-6 text-5xl leading-[.95] tracking-[-.045em] sm:text-7xl">{item.title}</h1><p className="mt-7 max-w-xl text-base leading-7 text-[#665f58]">{item.description}</p></div></div>
      <div className="relative min-h-[330px] overflow-hidden border-t border-[#d1cbc0] lg:border-l lg:border-t-0"><img src={categoryImage(item.id)} alt="" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" /><p className="absolute bottom-6 left-6 text-[10px] font-semibold uppercase tracking-[.18em] text-white">Праздникс · Архангельск и область</p></div>
    </div></section>
    <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"><SectionTitle number="01" eyebrow="Специализации" title="Кого можно найти" text="Выберите нужную услугу внутри направления. Поиск по конкретной специализации появится по мере наполнения профилей." /><div className="mt-10 grid gap-px border border-[#c7c0b5] bg-[#c7c0b5] sm:grid-cols-2 lg:grid-cols-3">{item.examples.map((example, index) => <div key={example} className="flex min-h-20 items-center gap-4 bg-[#f3f0e9] px-5 py-4"><span className="text-xs text-[#8b8379]">{String(index + 1).padStart(2, "0")}</span><span className="text-sm">{example}</span></div>)}</div></section>
    <section className="border-y border-[#d1cbc0] bg-[#e9e4dc] py-16 lg:py-24"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"><SectionTitle number="02" eyebrow="Профили" title={items.length ? `Подрядчики: ${items.length}` : "Подрядчики добавляются"} text="Партнёры отмечены отдельно. Карточки из открытых источников не означают согласованного сотрудничества и требуют подтверждения владельцем." />{items.length ? <div className="mt-10 grid gap-8 lg:grid-cols-2">{items.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <div className="mt-10"><EmptyState title="Пока нет опубликованных профилей" text="Направление уже создано. Мы проверяем местных специалистов и публикуем только карточки с понятным источником данных." onAction={onAdd} action="Добавить профиль" /></div>}</div></section>
  </main>;
}

function ProviderPage({ provider, favorite, onBack, onFavorite, onCategory }: { provider: Provider; favorite: boolean; onBack: () => void; onFavorite: () => void; onCategory: (id: CategoryId) => void }) {
  return <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 lg:py-14"><button onClick={onBack} className="text-link flex items-center gap-2"><ArrowLeft size={16} /> К каталогу</button><section className="mt-8 grid border border-[#c9c2b8] lg:grid-cols-[1.05fr_.95fr]"><div className="relative min-h-[430px] overflow-hidden lg:min-h-[690px]"><img src={providerImage(provider.id)} alt="" className="absolute inset-0 size-full object-cover" /><p className="absolute inset-x-5 bottom-5 border-t border-white/55 pt-3 text-[10px] font-semibold uppercase tracking-[.16em] text-white">Редакционная обложка · портфолио ожидается</p></div><div className="flex flex-col justify-between bg-[#f3f0e9] p-7 sm:p-11 lg:p-14"><div><div className="flex items-center justify-between gap-4"><p className="eyebrow">Профиль подрядчика</p><button onClick={onFavorite} className={`grid size-11 place-items-center border ${favorite ? "border-[#542432] bg-[#542432] text-white" : "border-[#bdb6ab]"}`}><Heart size={19} fill={favorite ? "currentColor" : "none"} /></button></div><h1 className="font-display mt-8 text-5xl leading-[.95] tracking-[-.045em] sm:text-7xl">{provider.name}</h1><div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs text-[#665f58]"><span className="flex items-center gap-2"><MapPin size={15} />{provider.coverage}</span>{provider.verified && <span className="flex items-center gap-2 text-[#4c5d50]"><BadgeCheck size={16} /> Данные проверены</span>}</div><p className="mt-10 max-w-2xl text-base leading-8 text-[#5f5851]">{provider.description}</p><div className="mt-9 flex flex-wrap gap-2">{provider.specialties.map((item) => <span key={item} className="tag">{item}</span>)}</div></div><div className="mt-12 border-t border-[#c9c2b8] pt-8"><p className="text-xs text-[#746d65]">{provider.priceLabel}</p>{provider.contacts.map((contact) => <a key={contact.url} href={contact.url} target="_blank" rel="noreferrer" className="primary-button mt-5 w-full sm:w-auto">Связаться с подрядчиком <ArrowRight size={16} /></a>)}<p className="mt-5 text-xs leading-5 text-[#817970]">Вы перейдёте на страницу подрядчика. Условия и расчёты обсуждаются напрямую.</p></div></div></section><section className="grid gap-12 py-16 lg:grid-cols-[.7fr_1.3fr] lg:py-24"><div><p className="eyebrow">Услуги</p><h2 className="font-display mt-4 text-4xl">Что можно заказать</h2></div><div className="border-t border-[#bdb6ab]">{provider.services.map((service, i) => <div key={service} className="flex items-center gap-5 border-b border-[#bdb6ab] py-5"><span className="text-xs text-[#8a8278]">{String(i + 1).padStart(2, "0")}</span><span className="text-lg">{service}</span></div>)}</div></section><section className="border-t border-[#bdb6ab] py-12"><p className="eyebrow">В каталоге</p><div className="mt-5 flex flex-wrap gap-3">{provider.categoryIds.map((id) => <button key={id} onClick={() => onCategory(id)} className="outline-button">{categories.find((item) => item.id === id)?.shortTitle}</button>)}</div><p className="mt-8 text-xs text-[#817970]">{provider.updatedLabel}</p></section></main>;
}

function Favorites({ items, favorites, onProvider, onFavorite, onCatalog }: { items: Provider[]; favorites: string[]; onProvider: (id: string) => void; onFavorite: (id: string) => void; onCatalog: () => void }) {
  return <main className="mx-auto min-h-[70vh] max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"><SectionTitle number="—" eyebrow="Избранное" title="Сохранённые профили" text="Подборка хранится только на этом устройстве." />{items.length ? <div className="mt-12 grid gap-8 lg:grid-cols-2">{items.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <div className="mt-12"><EmptyState title="Вы ещё никого не сохранили" text="Отмечайте интересные профили сердцем, чтобы быстро вернуться к ним позже." onAction={onCatalog} action="Открыть каталог" /></div>}</main>;
}

function AddCompanyModal({ onClose }: { onClose: () => void }) {
  const [sent, setSent] = useState(false);
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#171513]/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true"><div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-[#f3f0e9] p-6 sm:p-10"><div className="flex items-start justify-between gap-5"><div><p className="eyebrow">Праздникс</p><h2 className="font-display mt-4 text-4xl">Добавить профиль</h2></div><button onClick={onClose} className="grid size-11 place-items-center border border-[#bdb6ab]"><X size={19} /></button></div>{sent ? <div className="py-16 text-center"><BadgeCheck className="mx-auto text-[#4c5d50]" size={42} /><h3 className="font-display mt-6 text-4xl">Заявка сохранена</h3><p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[#6b645c]">Это тестовая форма: отправка на сервер пока не подключена. Данные не покидали ваше устройство.</p><button onClick={onClose} className="primary-button mt-8">Закрыть</button></div> : <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="mt-9 grid gap-5"><Field label="Название или имя" name="name" placeholder="Как вас знают клиенты" required /><div className="grid gap-5 sm:grid-cols-2"><Field label="Направление" name="category" placeholder="Например, фотограф" required /><Field label="Город" name="city" placeholder="Архангельск" required /></div><Field label="Ссылка для связи" name="contact" placeholder="VK, сайт или Telegram" required /><label className="grid gap-2 text-sm font-semibold">Коротко об услугах<textarea rows={4} className="form-textarea" placeholder="Что вы делаете и где работаете" /></label><p className="text-xs leading-5 text-[#7b746b]">Размещение на старте бесплатное. Перед публикацией мы проверим данные и свяжемся с вами.</p><button className="primary-button mt-2 w-full" type="submit">Сохранить заявку</button></form>}</div></div>;
}

function Field({ label, name, placeholder, required }: { label: string; name: string; placeholder: string; required?: boolean }) { return <label className="grid gap-2 text-sm font-semibold">{label}<input className="form-control" name={name} placeholder={placeholder} required={required} /></label>; }
function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) { return <button onClick={onClick} className={`shrink-0 border px-4 py-2.5 text-xs font-semibold uppercase tracking-[.08em] transition ${active ? "border-[#542432] bg-[#542432] text-white" : "border-[#c5beb3] text-[#5d5650] hover:border-[#542432]"}`}>{children}</button>; }
function SectionTitle({ number, eyebrow, title, text }: { number: string; eyebrow: string; title: string; text: string }) { return <div className="grid gap-7 md:grid-cols-[80px_1fr]"><span className="font-display text-2xl italic text-[#8b8379]">{number}</span><div className="max-w-3xl"><span className="eyebrow">{eyebrow}</span><h2 className="font-display mt-5 text-4xl leading-[1] tracking-[-.045em] sm:text-6xl">{title}</h2><p className="mt-5 max-w-2xl text-base leading-7 text-[#69625a]">{text}</p></div></div>; }
function EmptyState({ title, text, onAction, action }: { title: string; text: string; onAction: () => void; action: string }) { return <div className="border border-dashed border-[#aaa195] bg-[#f3f0e9] p-10 text-center sm:p-16"><Search className="mx-auto text-[#542432]" size={28} /><h3 className="font-display mt-6 text-4xl">{title}</h3><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#69625a]">{text}</p><button onClick={onAction} className="outline-button mt-7">{action}</button></div>; }
function Footer({ onAdd, onHome }: { onAdd: () => void; onHome: () => void }) { return <footer className="border-t border-[#d1cbc0] bg-[#e7e2da]"><div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.3fr_.7fr_.7fr] lg:px-12"><div><button onClick={onHome} className="font-display text-3xl">Праздникс</button><p className="mt-5 max-w-sm text-sm leading-6 text-[#6e675f]">Городской гид по подрядчикам для событий в Архангельске и Архангельской области.</p></div><div><p className="eyebrow">Посетителям</p><button onClick={onHome} className="mt-5 block text-sm">Каталог направлений</button></div><div><p className="eyebrow">Подрядчикам</p><button onClick={onAdd} className="mt-5 block text-sm">Добавить профиль бесплатно</button></div></div><div className="border-t border-[#d1cbc0] px-5 py-5 text-center text-[11px] text-[#777068]">Информационный каталог. Договор и расчёты происходят напрямую между посетителем и подрядчиком.</div></footer>; }
