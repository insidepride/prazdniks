"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  CakeSlice,
  Camera,
  Car,
  Check,
  ChevronDown,
  CircleUserRound,
  Gift,
  Heart,
  Lightbulb,
  MapPin,
  Menu,
  Mic2,
  Palette,
  PartyPopper,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  Store,
  TentTree,
  Users,
  WandSparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { categories, cities, providers } from "@/lib/demo-data";
import type { CategoryId, DirectoryCategory, Provider } from "@/lib/marketplace-types";

type View = { kind: "home" } | { kind: "favorites" } | { kind: "provider"; id: string };

const categoryIcons: Record<CategoryId, LucideIcon> = {
  planning: Users,
  "hosts-music": Mic2,
  shows: PartyPopper,
  "photo-video": Camera,
  venues: Building2,
  food: CakeSlice,
  decor: Palette,
  equipment: Lightbulb,
  rentals: TentTree,
  transport: Car,
  beauty: WandSparkles,
  fashion: Shirt,
  "print-gifts": Gift,
  kids: Sparkles,
  staff: ShieldCheck,
  weddings: Heart,
  corporate: Store,
  other: CircleUserRound,
};

export function EventMarketplace() {
  const [view, setView] = useState<View>({ kind: "home" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CategoryId>("all");
  const [city, setCity] = useState("Все города");
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("prazdniks-directory-favorites") ?? "[]");
    } catch {
      return [];
    }
  });
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("prazdniks-directory-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useLayoutEffect(() => {
    const resetScroll = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    const frame = requestAnimationFrame(resetScroll);
    const timer = window.setTimeout(resetScroll, 160);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [view]);

  const selectedProvider = view.kind === "provider" ? providers.find((item) => item.id === view.id) : undefined;

  const filteredProviders = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru");
    const matchedCategoryIds = categories
      .filter((item) => [item.title, item.shortTitle, item.description, ...item.examples].join(" ").toLocaleLowerCase("ru").includes(needle))
      .map((item) => item.id);

    return providers.filter((provider) => {
      const matchesCategory = category === "all" || provider.categoryIds.includes(category);
      const matchesCity = city === "Все города" || provider.city === city || provider.coverage.includes(city);
      const haystack = [provider.name, provider.description, provider.city, provider.coverage, ...provider.specialties, ...provider.services]
        .join(" ")
        .toLocaleLowerCase("ru");
      const matchesQuery = !needle || haystack.includes(needle) || provider.categoryIds.some((id) => matchedCategoryIds.includes(id));
      return matchesCategory && matchesCity && matchesQuery;
    });
  }, [category, city, query]);

  const visibleCategories = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru");
    if (!needle) return categories;
    return categories.filter((item) => [item.title, item.shortTitle, item.description, ...item.examples].join(" ").toLocaleLowerCase("ru").includes(needle));
  }, [query]);

  function navigate(next: View) {
    setView(next);
    setMenuOpen(false);
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  function selectCategory(id: CategoryId) {
    setCategory(id);
    setView({ kind: "home" });
    requestAnimationFrame(() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <div className="min-h-screen bg-[#fff9f3] text-[#2e211d]">
      <Header
        favoritesCount={favorites.length}
        menuOpen={menuOpen}
        onMenu={() => setMenuOpen((value) => !value)}
        onHome={() => navigate({ kind: "home" })}
        onFavorites={() => navigate({ kind: "favorites" })}
        onAdd={() => setAddOpen(true)}
      />

      {view.kind === "home" && (
        <Home
          query={query}
          category={category}
          city={city}
          visibleCategories={visibleCategories}
          filteredProviders={filteredProviders}
          favorites={favorites}
          onQuery={setQuery}
          onCategory={selectCategory}
          onCategoryFilter={setCategory}
          onCity={setCity}
          onProvider={(id) => navigate({ kind: "provider", id })}
          onFavorite={toggleFavorite}
          onAdd={() => setAddOpen(true)}
        />
      )}

      {view.kind === "favorites" && (
        <Favorites
          items={providers.filter((provider) => favorites.includes(provider.id))}
          favorites={favorites}
          onProvider={(id) => navigate({ kind: "provider", id })}
          onFavorite={toggleFavorite}
          onCatalog={() => navigate({ kind: "home" })}
        />
      )}

      {view.kind === "provider" && selectedProvider && (
        <ProviderPage
          provider={selectedProvider}
          favorite={favorites.includes(selectedProvider.id)}
          onBack={() => navigate({ kind: "home" })}
          onFavorite={() => toggleFavorite(selectedProvider.id)}
          onCategory={selectCategory}
        />
      )}

      <Footer onAdd={() => setAddOpen(true)} onHome={() => navigate({ kind: "home" })} />
      {addOpen && <AddCompanyModal onClose={() => setAddOpen(false)} />}
    </div>
  );
}

function Header({
  favoritesCount,
  menuOpen,
  onMenu,
  onHome,
  onFavorites,
  onAdd,
}: {
  favoritesCount: number;
  menuOpen: boolean;
  onMenu: () => void;
  onHome: () => void;
  onFavorites: () => void;
  onAdd: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-orange-100/80 bg-[#fff9f3]/92 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button onClick={onHome} className="flex items-center gap-3" aria-label="На главную">
          <span className="grid size-10 place-items-center rounded-2xl bg-[#a74634] text-white shadow-lg shadow-orange-200/70"><PartyPopper size={20} /></span>
          <span className="text-left"><span className="block text-lg font-black tracking-tight">Праздникс</span><span className="block text-[11px] font-bold text-stone-500">подрядчики Архангельска</span></span>
        </button>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
          <button onClick={onHome} className="rounded-xl px-4 py-2 text-sm font-bold text-stone-700 hover:bg-orange-50">Каталог</button>
          <button onClick={onFavorites} className="relative rounded-xl px-4 py-2 text-sm font-bold text-stone-700 hover:bg-orange-50">Избранное{favoritesCount > 0 && <span className="ml-2 rounded-full bg-[#a74634] px-2 py-0.5 text-xs text-white">{favoritesCount}</span>}</button>
          <button onClick={onAdd} className="primary-button ml-2">Добавить компанию</button>
        </nav>
        <button onClick={onMenu} className="grid size-11 place-items-center rounded-2xl border border-orange-100 bg-white md:hidden" aria-label="Открыть меню">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      </div>
      {menuOpen && (
        <div className="border-t border-orange-100 bg-white p-3 md:hidden">
          <div className="mx-auto grid max-w-7xl gap-2">
            <button onClick={onHome} className="mobile-nav-link">Каталог подрядчиков</button>
            <button onClick={onFavorites} className="mobile-nav-link">Избранное · {favoritesCount}</button>
            <button onClick={onAdd} className="primary-button w-full">Добавить компанию</button>
          </div>
        </div>
      )}
    </header>
  );
}

function Home({
  query,
  category,
  city,
  visibleCategories,
  filteredProviders,
  favorites,
  onQuery,
  onCategory,
  onCategoryFilter,
  onCity,
  onProvider,
  onFavorite,
  onAdd,
}: {
  query: string;
  category: "all" | CategoryId;
  city: string;
  visibleCategories: DirectoryCategory[];
  filteredProviders: Provider[];
  favorites: string[];
  onQuery: (value: string) => void;
  onCategory: (id: CategoryId) => void;
  onCategoryFilter: (id: "all" | CategoryId) => void;
  onCity: (value: string) => void;
  onProvider: (id: string) => void;
  onFavorite: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <main>
      <section className="relative overflow-hidden border-b border-orange-100 bg-[#fff4ea]">
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <span className="eyebrow"><MapPin size={14} className="mr-2" />Архангельск и область</span>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-[1.04] tracking-[-.04em] sm:text-6xl">Все, кто нужен<br /><span className="text-gradient">для вашего события</span></h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-stone-600">Площадки, ведущие, фотографы, декораторы, кондитеры и десятки других направлений — в одном понятном каталоге.</p>
            <div className="mt-8 rounded-[26px] border border-white bg-white p-2 shadow-[0_20px_70px_rgba(115,59,35,.12)] sm:flex">
              <label className="relative flex min-h-14 flex-1 items-center">
                <Search className="absolute left-4 text-orange-700" size={21} />
                <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Кого ищете? Например, фотографа" className="h-14 w-full rounded-2xl bg-transparent pl-12 pr-4 text-base font-semibold outline-none placeholder:text-stone-400" />
              </label>
              <div className="relative border-t border-orange-100 sm:w-52 sm:border-l sm:border-t-0">
                <select value={city} onChange={(event) => onCity(event.target.value)} className="h-14 w-full appearance-none rounded-2xl bg-transparent px-4 pr-10 text-sm font-bold outline-none">
                  {cities.map((item) => <option key={item}>{item}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-stone-500" size={18} />
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold text-stone-600">
              <span className="summary-pill"><Check size={15} className="text-emerald-700" />18 направлений</span>
              <span className="summary-pill"><Check size={15} className="text-emerald-700" />только реальные контакты</span>
              <span className="summary-pill"><Check size={15} className="text-emerald-700" />бесплатно для посетителей</span>
            </div>
          </div>
          <div className="relative min-h-[360px] overflow-hidden rounded-[36px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(115,59,35,.16)] sm:min-h-[480px]">
            <div className="absolute inset-0 bg-[url('/images/prazdniks-hero-warm-v2.png')] bg-cover bg-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#371c16]/65 via-transparent to-transparent" />
            <div className="absolute inset-x-5 bottom-5 rounded-[24px] border border-white/25 bg-white/90 p-5 backdrop-blur-xl">
              <p className="text-xs font-black uppercase tracking-[.15em] text-orange-700">Каталог растёт вместе с городом</p>
              <p className="mt-2 text-xl font-black">Знаете хорошего подрядчика?</p>
              <button onClick={onAdd} className="mt-4 text-sm font-black text-[#963b2b] underline decoration-orange-200 underline-offset-4">Предложить компанию</button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" id="directions">
        <SectionTitle eyebrow="Все направления" title="С чего начинается ваш праздник" text="Выберите задачу — внутри будут компании и специалисты, которые её решают." />
        {visibleCategories.length > 0 ? (
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCategories.map((item) => <CategoryCard key={item.id} item={item} count={providers.filter((provider) => provider.categoryIds.includes(item.id)).length} onClick={() => onCategory(item.id)} />)}
          </div>
        ) : (
          <EmptyState title="Такого направления пока нет" text="Попробуйте другое слово или предложите новую категорию через форму добавления компании." onAction={onAdd} action="Предложить направление" />
        )}
      </section>

      <section id="catalog" className="scroll-mt-24 border-y border-orange-100 bg-white/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="Каталог" title="Подрядчики и компании" text="Сейчас показываем только тех, чьи данные уже подтверждены в проекте. Каталог будет пополняться." />
          <div className="scrollbar-none mt-7 flex gap-2 overflow-x-auto pb-2">
            <FilterButton active={category === "all"} onClick={() => onCategoryFilter("all")}>Все</FilterButton>
            {categories.map((item) => <FilterButton key={item.id} active={category === item.id} onClick={() => onCategoryFilter(item.id)}>{item.shortTitle}</FilterButton>)}
          </div>
          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-sm font-bold text-stone-500">Найдено: <span className="text-stone-900">{filteredProviders.length}</span></p>
            {(category !== "all" || query) && <button onClick={() => { onCategoryFilter("all"); onQuery(""); }} className="text-sm font-black text-orange-800 underline underline-offset-4">Сбросить фильтры</button>}
          </div>
          {filteredProviders.length > 0 ? (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {filteredProviders.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}
            </div>
          ) : (
            <div className="mt-6"><EmptyState title="Пока нет подтверждённых профилей" text="Направление уже предусмотрено в каталоге. Мы добавим компании после проверки данных, а подрядчик может подать заявку бесплатно." onAction={onAdd} action="Добавить компанию" /></div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-[36px] bg-[#3a211b] text-white lg:grid-cols-[1fr_.85fr]">
          <div className="p-7 sm:p-11">
            <span className="eyebrow !text-orange-200">Для подрядчиков</span>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Размещение на старте — бесплатно</h2>
            <p className="mt-5 max-w-2xl text-base leading-7 text-orange-50/75">Расскажите о компании, услугах и географии работы. Мы проверим информацию и подготовим понятный профиль для каталога.</p>
            <button onClick={onAdd} className="mt-7 inline-flex min-h-12 items-center justify-center rounded-2xl bg-white px-6 py-3 text-sm font-black text-[#3a211b]">Подать заявку</button>
          </div>
          <div className="border-t border-white/10 bg-[#4b2a22] p-7 sm:p-11 lg:border-l lg:border-t-0">
            <p className="text-sm font-black uppercase tracking-[.12em] text-orange-200">Как будет работать продвижение</p>
            <p className="mt-4 text-lg font-bold leading-7">Позже появятся платные места выше в выдаче. Они всегда будут помечены словом «Продвижение».</p>
            <p className="mt-4 text-sm leading-6 text-orange-50/65">Обычные профили останутся в каталоге: поиск продолжит учитывать соответствие запросу, полноту данных и отзывы.</p>
          </div>
        </div>
      </section>
    </main>
  );
}

function CategoryCard({ item, count, onClick }: { item: DirectoryCategory; count: number; onClick: () => void }) {
  const Icon = categoryIcons[item.id];
  return (
    <button onClick={onClick} className={`group min-h-64 rounded-[28px] border border-orange-100 bg-gradient-to-br ${item.tone} p-6 text-left shadow-[0_14px_45px_rgba(100,50,25,.07)] transition hover:-translate-y-1 hover:shadow-xl`}>
      <span className="grid size-12 place-items-center rounded-2xl bg-white/80 text-[#a74634] shadow-sm"><Icon size={23} /></span>
      <h3 className="mt-7 text-xl font-black tracking-tight">{item.title}</h3>
      <p className="mt-3 text-sm leading-6 text-stone-600">{item.description}</p>
      <div className="mt-5 flex flex-wrap gap-2">{item.examples.slice(0, 3).map((example) => <span key={example} className="rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold text-stone-600">{example}</span>)}</div>
      <p className="mt-5 text-xs font-black uppercase tracking-[.12em] text-orange-800">{count > 0 ? `${count} ${count === 1 ? "профиль" : "профиля"}` : "набираем подрядчиков"}</p>
    </button>
  );
}

function ProviderCard({ provider, favorite, onOpen, onFavorite }: { provider: Provider; favorite: boolean; onOpen: () => void; onFavorite: () => void }) {
  return (
    <article className="service-card grid min-h-[330px] sm:grid-cols-[220px_1fr]">
      <button onClick={onOpen} className="relative min-h-56 bg-cover bg-center sm:min-h-full" style={{ backgroundImage: `url('${provider.cover}')` }} aria-label={`Открыть профиль ${provider.name}`}>
        <span className="absolute left-4 top-4 rounded-full bg-white/92 px-3 py-1.5 text-xs font-black text-[#8d3729] shadow-sm">Партнёр проекта</span>
      </button>
      <div className="flex flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-black uppercase tracking-[.12em] text-orange-700">{provider.specialties[0]}</p><h3 className="mt-2 text-2xl font-black tracking-tight">{provider.name}</h3></div>
          <button onClick={onFavorite} className={`grid size-11 shrink-0 place-items-center rounded-2xl border ${favorite ? "border-rose-200 bg-rose-50 text-rose-600" : "border-stone-200 bg-white text-stone-500"}`} aria-label={favorite ? "Убрать из избранного" : "Добавить в избранное"}><Heart size={20} fill={favorite ? "currentColor" : "none"} /></button>
        </div>
        <p className="mt-4 line-clamp-3 text-sm leading-6 text-stone-600">{provider.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">{provider.specialties.slice(0, 3).map((item) => <span key={item} className="detail-chip text-xs font-bold text-stone-600">{item}</span>)}</div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
          <div><p className="flex items-center gap-1 text-xs font-bold text-stone-500"><MapPin size={14} />{provider.coverage}</p><p className="mt-2 text-sm font-black text-stone-900">{provider.priceLabel}</p></div>
          <button onClick={onOpen} className="secondary-button">Открыть профиль</button>
        </div>
      </div>
    </article>
  );
}

function ProviderPage({ provider, favorite, onBack, onFavorite, onCategory }: { provider: Provider; favorite: boolean; onBack: () => void; onFavorite: () => void; onCategory: (id: CategoryId) => void }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <button onClick={onBack} className="text-sm font-black text-orange-800 underline decoration-orange-200 underline-offset-4">Вернуться в каталог</button>
      <div className="mt-7 overflow-hidden rounded-[36px] border border-orange-100 bg-white shadow-[0_25px_80px_rgba(100,50,25,.10)]">
        <div className="relative min-h-[300px] bg-cover bg-center sm:min-h-[430px]" style={{ backgroundImage: `url('${provider.cover}')` }}>
          <div className="absolute inset-0 bg-gradient-to-t from-[#2f1712]/75 via-transparent to-transparent" />
          <div className="absolute inset-x-6 bottom-6 text-white sm:inset-x-10 sm:bottom-9">
            <div className="flex flex-wrap gap-2"><span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-black text-[#8d3729]">Партнёр проекта</span>{provider.verified && <span className="flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-black"><BadgeCheck size={14} />данные подтверждены</span>}</div>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">{provider.name}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm font-bold text-white/80"><MapPin size={17} />{provider.coverage}</p>
          </div>
        </div>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_340px]">
          <div>
            <p className="text-lg leading-8 text-stone-700">{provider.description}</p>
            <h2 className="mt-9 text-2xl font-black">Что можно заказать</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">{provider.services.map((service) => <div key={service} className="flex items-center gap-3 rounded-2xl bg-orange-50 p-4 text-sm font-bold"><span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white text-orange-700"><Check size={16} /></span>{service}</div>)}</div>
            <h2 className="mt-9 text-2xl font-black">Направления</h2>
            <div className="mt-4 flex flex-wrap gap-2">{provider.categoryIds.map((id) => { const item = categories.find((category) => category.id === id); return item ? <button key={id} onClick={() => onCategory(id)} className="rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-bold text-orange-800">{item.title}</button> : null; })}</div>
            <div className="mt-9 rounded-[24px] border border-orange-100 bg-[#fff9f3] p-5"><p className="flex items-center gap-2 text-sm font-black"><Star size={17} className="text-orange-600" />Отзывов в каталоге пока нет</p><p className="mt-2 text-sm leading-6 text-stone-600">Мы не переносим и не придумываем оценки. Отзывы появятся после подключения проверяемой системы публикации.</p></div>
          </div>
          <aside className="h-fit rounded-[28px] border border-orange-100 bg-[#fff8f1] p-6 lg:sticky lg:top-24">
            <p className="text-xs font-black uppercase tracking-[.12em] text-orange-700">Ориентир</p>
            <p className="mt-2 text-xl font-black">{provider.priceLabel}</p>
            <p className="mt-3 text-sm leading-6 text-stone-600">Напишите подрядчику и уточните дату, состав услуги и итоговую стоимость.</p>
            <div className="mt-6 grid gap-3">{provider.contacts.map((contact) => <a key={contact.url} href={contact.url} target="_blank" rel="noreferrer" className="primary-button w-full">{contact.label}</a>)}</div>
            <button onClick={onFavorite} className="secondary-button mt-3 w-full"><Heart size={18} fill={favorite ? "currentColor" : "none"} />{favorite ? "В избранном" : "Сохранить"}</button>
            <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-stone-500"><ShieldCheck size={15} className="mt-0.5 shrink-0" />{provider.updatedLabel}. «Праздникс» не принимает оплату и не является стороной договора.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Favorites({ items, favorites, onProvider, onFavorite, onCatalog }: { items: Provider[]; favorites: string[]; onProvider: (id: string) => void; onFavorite: (id: string) => void; onCatalog: () => void }) {
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionTitle eyebrow="Сохранённое" title="Избранные подрядчики" text="Список хранится только в этом браузере и помогает быстро вернуться к выбранным профилям." />
      {items.length > 0 ? <div className="mt-9 grid gap-6 lg:grid-cols-2">{items.map((provider) => <ProviderCard key={provider.id} provider={provider} favorite={favorites.includes(provider.id)} onOpen={() => onProvider(provider.id)} onFavorite={() => onFavorite(provider.id)} />)}</div> : <div className="mt-9"><EmptyState title="Здесь пока пусто" text="Сохраняйте понравившиеся компании кнопкой с сердцем." onAction={onCatalog} action="Открыть каталог" /></div>}
    </main>
  );
}

function AddCompanyModal({ onClose }: { onClose: () => void }) {
  const [sent, setSent] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const lead = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), company: form.get("company"), category: form.get("category"), city: form.get("city"), contact: form.get("contact"), note: form.get("note") };
    const current = JSON.parse(localStorage.getItem("prazdniks-provider-leads") ?? "[]");
    localStorage.setItem("prazdniks-provider-leads", JSON.stringify([lead, ...current]));
    setSent(true);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#2b1712]/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Добавить компанию">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[32px] bg-[#fffaf6] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><span className="eyebrow">Для подрядчиков</span><h2 className="mt-3 text-3xl font-black tracking-tight">Добавить компанию</h2></div><button onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-2xl border border-orange-100 bg-white" aria-label="Закрыть"><X size={20} /></button></div>
        {sent ? (
          <div className="mt-8 rounded-[26px] border border-emerald-100 bg-emerald-50 p-6"><span className="grid size-12 place-items-center rounded-2xl bg-emerald-700 text-white"><Check size={22} /></span><h3 className="mt-5 text-2xl font-black">Черновик сохранён</h3><p className="mt-3 text-sm leading-6 text-stone-600">Сейчас форма работает в тестовом режиме и сохраняет данные только на этом устройстве. Серверную отправку подключим на следующем этапе — до этого сообщение ещё не поступило администратору.</p><button onClick={onClose} className="primary-button mt-6">Понятно</button></div>
        ) : (
          <form onSubmit={submit} className="mt-7 grid gap-4">
            <Field label="Название компании или имя" name="company" placeholder="Например, студия или фотограф" required />
            <label className="grid gap-2 text-sm font-black">Направление<select name="category" required className="form-control"><option value="">Выберите категорию</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
            <Field label="Город" name="city" placeholder="Архангельск" required />
            <Field label="Как с вами связаться" name="contact" placeholder="Телефон, VK, Telegram или сайт" required />
            <label className="grid gap-2 text-sm font-black">Коротко об услугах<textarea name="note" rows={4} className="min-h-28 rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-50" placeholder="Что вы делаете и где работаете" /></label>
            <p className="text-xs leading-5 text-stone-500">Размещение на старте бесплатное. Отправляя форму, вы подтверждаете, что можете предоставлять указанные услуги.</p>
            <button className="primary-button mt-2 w-full" type="submit">Сохранить заявку</button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, name, placeholder, required }: { label: string; name: string; placeholder: string; required?: boolean }) {
  return <label className="grid gap-2 text-sm font-black">{label}<input className="form-control" name={name} placeholder={placeholder} required={required} /></label>;
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-bold transition ${active ? "border-[#a74634] bg-[#a74634] text-white" : "border-orange-100 bg-white text-stone-600 hover:border-orange-300"}`}>{children}</button>;
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <div className="max-w-3xl"><span className="eyebrow">{eyebrow}</span><h2 className="mt-3 text-3xl font-black tracking-[-.03em] sm:text-4xl">{title}</h2><p className="mt-4 text-base leading-7 text-stone-600">{text}</p></div>;
}

function EmptyState({ title, text, onAction, action }: { title: string; text: string; onAction: () => void; action: string }) {
  return <div className="rounded-[30px] border border-dashed border-orange-200 bg-[#fff8f1] p-8 text-center sm:p-12"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-orange-700 shadow-sm"><Search size={24} /></span><h3 className="mt-5 text-2xl font-black">{title}</h3><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-stone-600">{text}</p><button onClick={onAction} className="secondary-button mt-6">{action}</button></div>;
}

function Footer({ onAdd, onHome }: { onAdd: () => void; onHome: () => void }) {
  return (
    <footer className="border-t border-orange-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div><button onClick={onHome} className="flex items-center gap-3 text-lg font-black"><span className="grid size-9 place-items-center rounded-xl bg-[#a74634] text-white"><PartyPopper size={18} /></span>Праздникс</button><p className="mt-4 max-w-sm text-sm leading-6 text-stone-500">Каталог подрядчиков для событий в Архангельске и Архангельской области.</p></div>
        <div><p className="text-sm font-black">Посетителям</p><button onClick={onHome} className="mt-4 block text-sm font-bold text-stone-600 hover:text-orange-800">Каталог направлений</button></div>
        <div><p className="text-sm font-black">Подрядчикам</p><button onClick={onAdd} className="mt-4 block text-sm font-bold text-orange-800 underline underline-offset-4">Добавить компанию бесплатно</button></div>
      </div>
      <div className="border-t border-orange-100 px-4 py-5 text-center text-xs leading-5 text-stone-500">«Праздникс» — информационный каталог. Договор и расчёты происходят напрямую между посетителем и подрядчиком.</div>
    </footer>
  );
}
