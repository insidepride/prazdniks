"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarCheck2,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock3,
  Filter,
  Heart,
  Home,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Menu,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  UsersRound,
  WandSparkles,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  categories,
  defaultDraft,
  demoInquiries,
  demoServices,
  demoVendorResponses,
} from "@/lib/demo-data";
import type {
  CategoryId,
  DemoInquiry,
  EventDraft,
  RequestStatus,
  Review,
  Service,
  AvailabilityState,
  VendorResponseStatus,
} from "@/lib/marketplace-types";

type Screen =
  | "home"
  | "builder"
  | "catalog"
  | "provider"
  | "favorites"
  | "cart"
  | "success"
  | "vendor"
  | "admin";

type SortOrder = "recommended" | "price-asc" | "price-desc";

type CartCustomization = {
  quantity: number;
  addOnIds: string[];
  note: string;
};

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const searchVocabulary: Record<CategoryId, string> = {
  venues: "зал помещение аренда лофт студия кафе ресторан база дом коттедж шатер загородная площадка",
  entertainment:
    "ведущий диджей dj аниматор персонаж ростовая кукла дед мороз снегурочка программа шоу кавер группа музыкант вокалист саксофонист фокусник иллюзионист танцы огненное световое научное бумажное шоу мастер класс квест",
  food: "еда меню банкет фуршет доставка кейтеринг торт напитки на гостей бар бармен официант кофе брейк сладкий стол",
  decor: "украшение шары фотозона оформление сервировка декор декоратор флористика цветы полиграфия приглашения рассадка",
  media: "фотограф видео оператор видеограф reels рилс контент аэросъемка дрон фотобудка видеоспиннер моментальная печать",
  equipment: "звук свет аппаратура сцена экран проектор микрофон led шатер мебель посуда генератор обогреватель аренда оборудование",
  logistics: "координатор организатор транспорт трансфер автобус микроавтобус водитель персонал официант гардероб уборка охрана няня грузчики доставка",
};

function formatEventDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "дата уточняется";
  }

  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "дата уточняется"
    : date.toLocaleDateString("ru-RU");
}

function quantityLabel(model: "hourly" | "per_guest", value: number) {
  if (model === "hourly") return `${value} ч`;
  const lastTwo = value % 100;
  const last = value % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${value} гостей`;
  if (last === 1) return `${value} гость`;
  if (last >= 2 && last <= 4) return `${value} гостя`;
  return `${value} гостей`;
}

function serviceImage(service: Service) {
  return service.image ?? null;
}

const statusMeta: Record<RequestStatus, { label: string; tone: string }> = {
  submitted: { label: "Получена", tone: "bg-sky-50 text-sky-700" },
  awaiting_vendors: {
    label: "Ждём исполнителей",
    tone: "bg-amber-50 text-amber-800",
  },
  partially_confirmed: {
    label: "Частично подтверждена",
    tone: "bg-violet-50 text-violet-700",
  },
  confirmed: { label: "Подтверждена", tone: "bg-emerald-50 text-emerald-700" },
  needs_replacement: {
    label: "Нужна замена",
    tone: "bg-rose-50 text-rose-700",
  },
  completed: { label: "Завершена", tone: "bg-zinc-100 text-zinc-700" },
  cancelled: { label: "Отменена", tone: "bg-zinc-100 text-zinc-500" },
};

const vendorStatusMeta: Record<
  VendorResponseStatus,
  { label: string; tone: string }
> = {
  awaiting: { label: "Ждём ответ", tone: "bg-amber-100 text-amber-900" },
  confirmed: {
    label: "Подтверждено",
    tone: "bg-emerald-100 text-emerald-900",
  },
  declined: { label: "Отказ", tone: "bg-rose-100 text-rose-900" },
  replacement: {
    label: "Ищем замену",
    tone: "bg-violet-100 text-violet-900",
  },
};

export function EventMarketplace() {
  const [screen, setScreen] = useState<Screen>("home");
  const [builderStep, setBuilderStep] = useState(1);
  const [draft, setDraft] = useState<EventDraft>(defaultDraft);
  const [cart, setCart] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const [budgetOnly, setBudgetOnly] = useState(false);
  const [partnerOnly, setPartnerOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("recommended");
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [submittedId, setSubmittedId] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    try {
      const validIds = new Set(demoServices.map((service) => service.id));
      const savedCart = JSON.parse(localStorage.getItem("prazdniks-cart") ?? localStorage.getItem("soberyom-cart") ?? "[]");
      const savedFavorites = JSON.parse(
        localStorage.getItem("prazdniks-favorites") ?? localStorage.getItem("soberyom-favorites") ?? "[]",
      );
      if (Array.isArray(savedCart)) {
        // Восстановление внешнего browser storage — единственная цель этого mount-effect.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(savedCart.filter((id): id is string => typeof id === "string" && validIds.has(id)));
      }
      if (Array.isArray(savedFavorites)) {
        setFavorites(
          savedFavorites.filter(
            (id): id is string => typeof id === "string" && validIds.has(id),
          ),
        );
      }
      const savedReviews = JSON.parse(
        localStorage.getItem("prazdniks-reviews") ?? "[]",
      );
      if (Array.isArray(savedReviews)) {
        setReviews(
          savedReviews.filter(
            (review): review is Review =>
              review &&
              typeof review.id === "string" &&
              typeof review.provider === "string" &&
              typeof review.rating === "number",
          ),
        );
      }
    } catch {
      // Повреждённое локальное состояние не должно ломать прототип.
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    localStorage.setItem("prazdniks-cart", JSON.stringify(cart));
    localStorage.setItem("prazdniks-favorites", JSON.stringify(favorites));
    localStorage.setItem("prazdniks-reviews", JSON.stringify(reviews));
  }, [cart, favorites, reviews, storageReady]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      });
    });
    const timer = window.setTimeout(
      () => window.scrollTo({ top: 0, left: 0, behavior: "auto" }),
      120,
    );
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [screen, selectedProvider, builderStep]);

  const cartServices = useMemo(
    () =>
      cart
        .map((id) => demoServices.find((service) => service.id === id))
        .filter(Boolean) as Service[],
    [cart],
  );
  const total = cartServices.reduce((sum, service) => sum + service.priceFrom, 0);

  const filteredServices = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru-RU");
    const result = demoServices.filter((service) => {
      const category = categories.find((item) => item.id === service.category);
      const matchesCategory =
        categoryFilter === "all" || service.category === categoryFilter;
      const matchesQuery =
        !normalized ||
        `${service.title} ${service.summary} ${service.provider} ${service.inclusions.join(" ")} ${category?.title ?? ""} ${searchVocabulary[service.category]}`
          .toLocaleLowerCase("ru-RU")
          .includes(normalized);
      const matchesBudget =
        !budgetOnly || service.priceOnRequest || service.priceFrom <= draft.budget;
      const matchesPartner = !partnerOnly || service.isPartner;
      return matchesCategory && matchesQuery && matchesBudget && matchesPartner;
    });

    if (sortOrder === "price-asc") {
      return [...result].sort((a, b) => a.priceFrom - b.priceFrom);
    }
    if (sortOrder === "price-desc") {
      return [...result].sort((a, b) => b.priceFrom - a.priceFrom);
    }
    return result;
  }, [budgetOnly, categoryFilter, draft.budget, partnerOnly, query, sortOrder]);

  function go(next: Screen) {
    setScreen(next);
    setMobileMenu(false);
  }

  function startBuilder(eventType?: string) {
    if (eventType) {
      setDraft((current) => ({ ...current, eventType }));
    }
    setBuilderStep(1);
    go("builder");
  }

  function toggleCategory(id: CategoryId) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.includes(id)
        ? current.categories.filter((category) => category !== id)
        : [...current.categories, id],
    }));
  }

  function toggleCart(id: string) {
    setCart((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function showCatalog(category: CategoryId | "all" = "all") {
    setCategoryFilter(category);
    setSelectedProvider(null);
    go("catalog");
  }

  function openProvider(provider: string) {
    setSelectedProvider(provider);
    go("provider");
  }

  return (
    <div className={`min-h-screen bg-[#fff8f1] text-[#2f211d] ${screen === "admin" || screen === "vendor" ? "" : "pb-20 md:pb-0"}`}>
      <SiteHeader
        screen={screen}
        cartCount={cart.length}
        favoriteCount={favorites.length}
        onNavigate={go}
        onStart={startBuilder}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
      />

      {screen === "home" && (
        <HomeScreen
          onStart={startBuilder}
          onCatalog={showCatalog}
          onAdmin={() => go("admin")}
          onToggleCart={toggleCart}
          onToggleFavorite={toggleFavorite}
          onOpenProvider={openProvider}
          cart={cart}
          favorites={favorites}
        />
      )}
      {screen === "builder" && (
        <BuilderScreen
          step={builderStep}
          draft={draft}
          setDraft={setDraft}
          onToggleCategory={toggleCategory}
          onBack={() =>
            builderStep === 1 ? go("home") : setBuilderStep(1)
          }
          onNext={() =>
            builderStep === 1 ? setBuilderStep(2) : showCatalog("all")
          }
        />
      )}
      {screen === "catalog" && (
        <CatalogScreen
          draft={draft}
          services={filteredServices}
          query={query}
          setQuery={setQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          cart={cart}
          onToggleCart={toggleCart}
          onOpenCart={() => go("cart")}
          total={total}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          budgetOnly={budgetOnly}
          setBudgetOnly={setBudgetOnly}
          partnerOnly={partnerOnly}
          setPartnerOnly={setPartnerOnly}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          onOpenProvider={openProvider}
        />
      )}
      {screen === "provider" && selectedProvider && (
        <ProviderScreen
          provider={selectedProvider}
          services={demoServices.filter(
            (service) => service.provider === selectedProvider,
          )}
          cart={cart}
          favorites={favorites}
          onToggleCart={toggleCart}
          onToggleFavorite={toggleFavorite}
          onBack={() => go("catalog")}
          onOpenCart={() => go("cart")}
          reviews={reviews.filter((review) => review.provider === selectedProvider)}
          onAddReview={(review) => setReviews((current) => [review, ...current])}
        />
      )}
      {screen === "favorites" && (
        <FavoritesScreen
          services={demoServices.filter((service) => favorites.includes(service.id))}
          cart={cart}
          favorites={favorites}
          onToggleCart={toggleCart}
          onToggleFavorite={toggleFavorite}
          onCatalog={() => showCatalog("all")}
        />
      )}
      {screen === "cart" && (
        <CartScreen
          services={cartServices}
          budget={draft.budget}
          draft={draft}
          onRemove={toggleCart}
          onBack={() => go("catalog")}
          onSubmitted={(id) => {
            setSubmittedId(id);
            setCart([]);
            go("success");
          }}
        />
      )}
      {screen === "success" && (
        <SuccessScreen
          id={submittedId}
          onHome={() => go("home")}
          onAdmin={() => go("admin")}
        />
      )}
      {screen === "vendor" && <VendorPortal onBack={() => go("home")} />}
      {screen === "admin" && <AdminScreen onBack={() => go("home")} />}

      {screen !== "admin" && screen !== "vendor" && (
        <SiteFooter onAdmin={() => go("admin")} onVendor={() => go("vendor")} />
      )}
      {screen !== "admin" && screen !== "vendor" && (
        <MobileDock
          screen={screen}
          cartCount={cart.length}
          favoriteCount={favorites.length}
          onNavigate={go}
        />
      )}
    </div>
  );
}

function SiteHeader({
  screen,
  cartCount,
  favoriteCount,
  onNavigate,
  onStart,
  mobileMenu,
  setMobileMenu,
}: {
  screen: Screen;
  cartCount: number;
  favoriteCount: number;
  onNavigate: (screen: Screen) => void;
  onStart: (eventType?: string) => void;
  mobileMenu: boolean;
  setMobileMenu: (open: boolean) => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/88 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-5 lg:px-8">
        <button
          className="group flex items-center gap-2.5"
          onClick={() => onNavigate("home")}
          aria-label="На главную"
        >
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#b64f3b] via-[#d66f4f] to-[#b98945] text-white shadow-lg shadow-orange-200 transition-transform group-hover:-rotate-3">
            <Sparkles size={19} />
          </span>
          <span className="text-left leading-none">
            <span className="block text-lg font-black tracking-normal">
              Праздникс
            </span>
            <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">
              праздники Архангельска
            </span>
          </span>
        </button>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Основная навигация"
        >
          <NavButton
            active={screen === "catalog" || screen === "provider"}
            onClick={() => onNavigate("catalog")}
          >
            Каталог
          </NavButton>
          <NavButton active={screen === "builder"} onClick={() => onStart()}>
            Собрать праздник
          </NavButton>
          <NavButton
            active={screen === "vendor"}
            onClick={() => onNavigate("vendor")}
          >
            Исполнителям
          </NavButton>
          <NavButton
            active={screen === "admin"}
            onClick={() => onNavigate("admin")}
          >
            Для владельца
          </NavButton>
        </nav>

        <div className="flex items-center gap-2">
          <button
            className="relative hidden h-10 w-10 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:border-rose-200 hover:text-rose-500 sm:grid"
            onClick={() => onNavigate("favorites")}
            aria-label={`Подборки, сохранено: ${favoriteCount}`}
          >
            <Heart size={18} className={favoriteCount ? "fill-current" : ""} />
            {favoriteCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white">
                {favoriteCount}
              </span>
            )}
          </button>
          <button
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:border-indigo-200 hover:text-indigo-600"
            onClick={() => onNavigate("cart")}
            aria-label={`Заявка, выбрано позиций: ${cartCount}`}
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#b64f3b] px-1 text-[10px] font-black text-white">
                {cartCount}
              </span>
            )}
          </button>
          <button
            className="hidden rounded-xl bg-[#3f211c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#b64f3b] sm:block"
            onClick={() => onStart()}
          >
            Собрать праздник
          </button>
          <button
            className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 md:hidden"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-expanded={mobileMenu}
            aria-label="Открыть меню"
          >
            {mobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {mobileMenu && (
        <nav
          className="border-t border-zinc-100 bg-white px-5 py-4 md:hidden"
          aria-label="Мобильная навигация"
        >
          <div className="mx-auto grid max-w-[1240px] gap-2">
            <button
              className="mobile-nav-link"
              onClick={() => onNavigate("vendor")}
            >
              Кабинет исполнителя
            </button>
            <button
              className="mobile-nav-link"
              onClick={() => onNavigate("catalog")}
            >
              Каталог
            </button>
            <button className="mobile-nav-link" onClick={() => onStart()}>
              Собрать праздник
            </button>
            <button
              className="mobile-nav-link"
              onClick={() => onNavigate("admin")}
            >
              Для владельца
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

function NavButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-indigo-50 text-indigo-700"
          : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function HomeScreen({
  onStart,
  onCatalog,
  onAdmin,
  onToggleCart,
  onToggleFavorite,
  cart,
  favorites,
  onOpenProvider,
}: {
  onStart: (eventType?: string) => void;
  onCatalog: (category?: CategoryId | "all") => void;
  onAdmin: () => void;
  onToggleCart: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  cart: string[];
  favorites: string[];
  onOpenProvider: (provider: string) => void;
}) {
  const partnerGroups = useMemo(() => {
    const groups = new Map<string, Service[]>();
    demoServices
      .filter((service) => service.isPartner)
      .forEach((service) => {
        groups.set(service.provider, [...(groups.get(service.provider) ?? []), service]);
      });
    return Array.from(groups.entries());
  }, []);

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-[#fff8f1]">
        <img
          src="/images/prazdniks-hero-warm-v2.png"
          alt="Минималистичная композиция для конструктора праздника"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[64%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-white/48 lg:bg-transparent" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#fff8f1_0%,rgba(255,248,241,.98)_38%,rgba(255,248,241,.68)_56%,rgba(255,248,241,0)_78%)]" />
        <div className="mx-auto grid min-h-[660px] max-w-[1320px] items-center gap-12 px-5 py-16 lg:grid-cols-[.9fr_1.1fr] lg:px-10 lg:py-20">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-3.5 py-2 text-xs font-bold text-blue-800 shadow-sm backdrop-blur">
              <MapPin size={14} /> Архангельск · сервис для города
            </div>
            <h1 className="max-w-[760px] text-[clamp(3.3rem,7vw,6.8rem)] font-black leading-[.92] tracking-normal text-[#2f211d]">
              Всё для праздника
              <br />
              <span className="text-[#b64f3b]">в одном месте</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Выберите повод, дату и бюджет. Затем добавьте услуги конкретных компаний в одну заявку — без десятков звонков и потерянных переписок.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button className="primary-button" onClick={() => onStart()}>
                Подобрать всё для праздника <ArrowRight size={18} />
              </button>
              <button
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white/90 px-6 py-3.5 text-sm font-black text-slate-800 shadow-sm backdrop-blur transition hover:border-blue-200 hover:text-blue-700"
                onClick={() => onCatalog("all")}
              >
                Сначала посмотреть варианты
              </button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-600">
              <TrustPoint
                icon={<ShieldCheck size={17} />}
                text="Без предоплаты до подтверждения"
              />
              <TrustPoint
                icon={<CircleAlert size={17} />}
                text="Дата и время согласуются с исполнителем"
              />
            </div>
          </div>

          <div className="hidden">
            <div className="relative overflow-hidden rounded-[36px] border border-white/20 bg-[#3f211c]/88 p-7 text-white shadow-[0_35px_100px_rgba(0,0,0,.35)] backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.13em] text-white/70">
                  Живой конструктор
                </span>
                <span className="flex items-center gap-1.5 text-xs text-white/60">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  предварительный расчёт
                </span>
              </div>
              <div className="mt-10 grid gap-3 sm:grid-cols-2">
                <MiniField
                  label="Событие"
                  value="Детский день рождения"
                  icon={<Sparkles size={16} />}
                />
                <MiniField
                  label="Бюджет"
                  value="до 25 000 ₽"
                  icon={<ShoppingBag size={16} />}
                />
                <MiniField
                  label="Гостей"
                  value="10 человек"
                  icon={<UsersRound size={16} />}
                />
                <MiniField
                  label="Дата"
                  value="выберите дату"
                  icon={<CalendarDays size={16} />}
                />
              </div>
              <div className="mt-6 rounded-[24px] bg-white p-5 text-[#3f211c]">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">Черновик события</span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[.1em] text-amber-700">
                    не забронировано
                  </span>
                </div>
                <div className="mt-5 space-y-4">
                  <ProgressRow
                    label="Площадка"
                    value="7 000 ₽"
                    color="bg-sky-500"
                    width="45%"
                  />
                  <ProgressRow
                    label="Развлечения"
                    value="4 500 ₽"
                    color="bg-fuchsia-500"
                    width="29%"
                  />
                  <ProgressRow
                    label="Еда"
                    value="5 500 ₽"
                    color="bg-orange-400"
                    width="35%"
                  />
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                  <span className="text-sm text-zinc-500">Ориентировочно от</span>
                  <span className="text-xl font-black">17 000 ₽</span>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-5 hidden rotate-[-4deg] rounded-2xl border border-white bg-white px-4 py-3 text-[#3f211c] shadow-xl sm:block">
              <span className="block text-[10px] font-bold uppercase tracking-[.12em] text-zinc-400">
                Главное правило
              </span>
              <span className="mt-1 flex items-center gap-2 text-sm font-extrabold">
                <CircleAlert size={17} className="text-violet-600" /> сначала
                подтверждение
              </span>
            </div>
          </div>
        </div>
        <div className="mx-auto -mt-12 max-w-[1240px] px-5 pb-14 lg:px-8">
          <div className="rounded-[28px] border border-white bg-white/90 p-4 shadow-[0_22px_65px_rgba(23,86,201,.12)] backdrop-blur sm:p-5">
            <p className="px-2 pb-3 text-xs font-black uppercase tracking-[.14em] text-slate-400">
              Что отмечаем?
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Детский день рождения", "Игры, торт и яркие эмоции"],
                ["Семейный праздник", "Уютно для детей и взрослых"],
                ["Новогодний праздник", "Дед Мороз, Снегурочка и шоу"],
                ["Корпоратив", "Площадка, программа и еда"],
              ].map(([title, text]) => (
                <button
                  key={title}
                  onClick={() => onStart(title)}
                  className="group rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 text-left transition hover:border-blue-200 hover:bg-blue-50"
                >
                  <span className="flex items-center justify-between text-sm font-black text-slate-900">
                    {title}
                    <ArrowRight size={15} className="text-blue-600 transition group-hover:translate-x-1" />
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-orange-100 bg-[#fff8f1] py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <SectionHeading
            eyebrow="Категории"
            title="Что добавим в ваш праздник?"
            text="Можно начать с одного пункта или собрать событие целиком. Внутри каждой сферы — отдельные компании и специалисты со своими услугами, поэтому предложения не смешиваются в одну бесконечную ленту."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {categories.map((category, index) => (
              <button
                key={category.id}
                onClick={() => onCatalog(category.id)}
                className={`category-card group text-left ${index < 2 || index > 4 ? "lg:col-span-3" : "lg:col-span-2"}`}
              >
                <span className="relative block h-32 overflow-hidden rounded-[22px] bg-slate-50">
                  <img
                    src={category.image}
                    alt=""
                    className="h-full w-full scale-[1.35] object-cover transition duration-500 group-hover:scale-[1.42]"
                    style={{ objectPosition: category.imagePosition }}
                  />
                  <span className={`absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br text-lg font-black shadow-sm ${category.tone}`}>
                    {category.glyph}
                  </span>
                </span>
                <span className="mt-5 flex items-start justify-between gap-4">
                  <span>
                    <span className="block text-xl font-black tracking-normal">{category.title}</span>
                    <span className="mt-1 block text-sm leading-5 text-zinc-500">{category.subtitle}</span>
                  </span>
                  <ArrowRight size={18} className="mt-1 shrink-0 text-blue-600 transition-transform group-hover:translate-x-1" />
                </span>
                <span className="mt-4 flex flex-wrap gap-1.5">
                  {category.examples.map((example) => (
                    <span key={example} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                      {example}
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-7 rounded-[28px] border border-slate-200 bg-white p-5 sm:p-7">
            <div className="grid gap-5 lg:grid-cols-[.72fr_1.28fr] lg:items-center">
              <div>
                <span className="eyebrow">Неочевидное, но важное</span>
                <h3 className="mt-3 text-2xl font-black tracking-normal text-slate-950">
                  Праздник держится не только на ведущем
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Координатор, трансфер, гардероб, уборка, няня, монтажники и резервное питание часто незаметны гостям — и именно они спасают сложный день.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["координатор", "трансфер гостей", "официанты", "гардероб", "няня", "монтаж и демонтаж", "генератор", "охрана", "клининг", "доставка и грузчики"].map((role) => (
                  <span key={role} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Первые партнёры"
              title="Уже можно собирать живую заявку"
              text="В каталоге появились первые компании, готовые получать обращения через Праздникс. Если цена зависит от сценария, мы честно показываем «по расчёту»."
            />
            <button
              className="secondary-button shrink-0"
              onClick={() => onCatalog("all")}
            >
              Весь каталог <ArrowRight size={17} />
            </button>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {partnerGroups.map(([provider, services]) => (
              <ProviderCard
                key={provider}
                provider={provider}
                services={services}
                onOpen={() => onOpenProvider(provider)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#3f211c] py-20 text-white">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <span className="eyebrow text-violet-300">Как это работает</span>
              <h2 className="mt-4 text-4xl font-black tracking-normal sm:text-5xl">
                Понятный путь до подтверждения
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/60">
                Все выбранные услуги складываются в одну заявку. Сначала вы проверяете состав и смету, затем исполнители подтверждают цену, дату и время.
              </p>
              <button
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#3f211c] transition hover:bg-orange-100"
                onClick={() => onStart()}
              >
                Собрать праздник <ArrowRight size={17} />
              </button>
            </div>
            <ol className="grid gap-4 sm:grid-cols-2">
              <StepCard
                number="01"
                title="Задайте рамки"
                text="Дата, гости, возраст и бюджет формируют основу подбора."
              />
              <StepCard
                number="02"
                title="Сравните варианты"
                text="Состав услуги и способ расчёта видны до добавления. Если фиксированной цены нет, отправим партнёру запрос."
              />
              <StepCard
                number="03"
                title="Проверьте заявку"
                text="Все услуги, дополнения, дата и контакты собраны на одном экране."
              />
              <StepCard
                number="04"
                title="Получите подтверждение"
                text="Оператор связывается с исполнителями; заявка не выдаётся за бронь."
              />
            </ol>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-[#fff8f1] py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <SectionHeading
            eyebrow="Расчёты и доверие"
            title="Сначала понятная смета — потом деньги"
            text="До подтверждения исполнителя деньги не списываются. Вы видите предварительную смету и понимаете, за что платите."
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            <PaymentStep
              number="01"
              title="Заявка и расчёт"
              text="Клиент задаёт часы, количество гостей и дополнения. Праздникс показывает предварительную смету."
              tone="from-violet-100 to-fuchsia-50"
            />
            <PaymentStep
              number="02"
              title="Подтверждение подрядчиков"
              text="Каждый исполнитель подтверждает свою часть. На пилоте клиент оплачивает услугу напрямую подрядчику."
              tone="from-sky-100 to-cyan-50"
            />
            <PaymentStep
              number="03"
              title="Комиссия за результат"
              text="Праздникс получает вознаграждение только по выполненным заказам. Позже можно подключить безопасную сделку и единый платёж."
              tone="from-amber-100 to-orange-50"
            />
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-6 text-zinc-500">
            На первом этапе оплата проходит напрямую исполнителю после согласования. Единый платёж появится после подключения безопасной сделки и юридической схемы.
          </p>
        </div>
      </section>

      <section className="bg-[#fff8f1] py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="overflow-hidden rounded-[36px] bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 p-7 text-white shadow-[0_30px_80px_rgba(85,64,210,.2)] sm:p-12">
            <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
              <div>
                <span className="eyebrow text-white/65">Режим помощи</span>
                <h2 className="mt-4 max-w-3xl text-4xl font-black tracking-normal sm:text-5xl">
                  Не знаете, с чего начать? Составим черновик вместе.
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/75">
                  Ответьте на несколько вопросов — мы подскажем нужные категории и соберём выбранные услуги в одну заявку.
                </p>
              </div>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-black text-indigo-700 transition hover:-translate-y-0.5"
                onClick={() => onStart()}
              >
                <WandSparkles size={18} /> Начать подбор
              </button>
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button
              className="text-xs font-semibold text-zinc-400 underline-offset-4 hover:text-zinc-700 hover:underline"
              onClick={onAdmin}
            >
              Центр владельца
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function BuilderScreen({
  step,
  draft,
  setDraft,
  onToggleCategory,
  onBack,
  onNext,
}: {
  step: number;
  draft: EventDraft;
  setDraft: React.Dispatch<React.SetStateAction<EventDraft>>;
  onToggleCategory: (id: CategoryId) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const canContinue =
    step === 1
      ? Boolean(
          draft.eventType && draft.date && draft.guests > 0 && draft.budget > 0,
        )
      : draft.categories.length > 0;
  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff8f1] py-10 sm:py-14">
      <div className="mx-auto max-w-[980px] px-5 lg:px-8">
        <button
          className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-zinc-900"
          onClick={onBack}
        >
          <ArrowLeft size={17} /> Назад
        </button>
        <div className="grid gap-3 sm:grid-cols-2">
          <BuilderProgress
            active={step >= 1}
            current={step === 1}
            number="1"
            title="Параметры события"
          />
          <BuilderProgress
            active={step >= 2}
            current={step === 2}
            number="2"
            title="Что понадобится"
          />
        </div>

        <div className="mt-6 rounded-[32px] border border-zinc-200/80 bg-white p-6 shadow-[0_25px_70px_rgba(28,28,70,.08)] sm:p-10">
          {step === 1 ? (
            <div>
              <span className="eyebrow">Шаг 1 из 2</span>
              <h1 className="mt-3 text-3xl font-black tracking-normal sm:text-5xl">
                Расскажите, каким будет праздник
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Ответьте на несколько простых вопросов. Мы используем их, чтобы
                показать подходящие варианты и не выйти за ваш бюджет.
              </p>
              <div className="mt-9 grid gap-5 sm:grid-cols-2">
                <Field label="Формат события" htmlFor="event-type">
                  <select
                    id="event-type"
                    className="form-control"
                    value={draft.eventType}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        eventType: event.target.value,
                      }))
                    }
                  >
                    <option>Детский день рождения</option>
                    <option>Семейный праздник</option>
                    <option>Новогодний праздник</option>
                    <option>Корпоратив</option>
                    <option>Выпускной</option>
                    <option>Другое событие</option>
                  </select>
                </Field>
                <Field
                  label="Желаемая дата"
                  htmlFor="event-date"
                  hint="Обязательное поле"
                >
                  <input
                    id="event-date"
                    type="date"
                    className="form-control"
                    value={draft.date}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        date: event.target.value,
                      }))
                    }
                    required
                  />
                </Field>
                <NumberField
                  id="guests"
                  label="Количество гостей"
                  value={draft.guests}
                  min={1}
                  max={100}
                  onChange={(guests) =>
                    setDraft((current) => ({ ...current, guests }))
                  }
                />
                <NumberField
                  id="age"
                  label="Возраст ребёнка"
                  value={draft.childAge}
                  min={1}
                  max={17}
                  onChange={(childAge) =>
                    setDraft((current) => ({ ...current, childAge }))
                  }
                />
                <Field label="Район или выезд" htmlFor="district">
                  <select
                    id="district"
                    className="form-control"
                    value={draft.district}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        district: event.target.value,
                      }))
                    }
                  >
                    <option>Любой район</option>
                    <option>Октябрьский округ</option>
                    <option>Ломоносовский округ</option>
                    <option>Майская Горка</option>
                    <option>Варавино-Фактория</option>
                    <option>Выезд за город</option>
                  </select>
                </Field>
                <Field
                  label="Ориентир по бюджету"
                  htmlFor="budget"
                  hint="Сервис предупредит о превышении"
                >
                  <div className="relative">
                    <input
                      id="budget"
                      type="number"
                      min="5000"
                      step="1000"
                      className="form-control pr-12"
                      value={draft.budget}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          budget: Number(event.target.value) || 0,
                        }))
                      }
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-zinc-400">
                      ₽
                    </span>
                  </div>
                </Field>
              </div>
            </div>
          ) : (
            <div>
              <span className="eyebrow">Шаг 2 из 2</span>
              <h1 className="mt-3 text-3xl font-black tracking-normal sm:text-5xl">
                Что хочется добавить?
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Отметьте всё, что может понадобиться. Вы сможете спокойно
                сравнить варианты, изменить количество гостей и убрать лишнее.
              </p>
              <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => {
                  const active = draft.categories.includes(category.id);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleCategory(category.id)}
                      className={`relative rounded-3xl border p-5 text-left transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50/70 shadow-[0_14px_34px_rgba(92,72,210,.12)]"
                          : "border-zinc-200 bg-white hover:border-indigo-200"
                      }`}
                    >
                      <span
                        className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-xl font-black ${category.tone}`}
                      >
                        {category.glyph}
                      </span>
                      <span className="mt-5 block font-black">
                        {category.title}
                      </span>
                      <span className="mt-1 block text-sm leading-5 text-zinc-500">
                        {category.subtitle}
                      </span>
                      <span
                        className={`absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full border ${
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-zinc-200 text-transparent"
                        }`}
                      >
                        <Check size={14} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="mt-10 flex flex-col-reverse justify-between gap-3 border-t border-zinc-100 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs leading-5 text-zinc-400">
              Нажимая «Продолжить», вы ничего не бронируете.
            </p>
            <button
              className="primary-button disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!canContinue}
              onClick={onNext}
            >
              {step === 1 ? "Продолжить" : "Перейти к каталогу"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function CatalogScreen({
  draft,
  services,
  query,
  setQuery,
  categoryFilter,
  setCategoryFilter,
  cart,
  onToggleCart,
  onOpenCart,
  total,
  favorites,
  onToggleFavorite,
  budgetOnly,
  setBudgetOnly,
  partnerOnly,
  setPartnerOnly,
  sortOrder,
  setSortOrder,
  onOpenProvider,
}: {
  draft: EventDraft;
  services: Service[];
  query: string;
  setQuery: (value: string) => void;
  categoryFilter: CategoryId | "all";
  setCategoryFilter: (value: CategoryId | "all") => void;
  cart: string[];
  onToggleCart: (id: string) => void;
  onOpenCart: () => void;
  total: number;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  budgetOnly: boolean;
  setBudgetOnly: (value: boolean) => void;
  partnerOnly: boolean;
  setPartnerOnly: (value: boolean) => void;
  sortOrder: SortOrder;
  setSortOrder: (value: SortOrder) => void;
  onOpenProvider: (provider: string) => void;
}) {
  const providerGroups = useMemo(() => {
    const groups = new Map<string, Service[]>();
    services.forEach((service) => {
      groups.set(service.provider, [...(groups.get(service.provider) ?? []), service]);
    });
    return Array.from(groups.entries()).map(([provider, items]) => ({
      provider,
      services: items,
    }));
  }, [services]);

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff8f1] pb-28">
      <section className="border-b border-zinc-200/70 bg-white py-12">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <span className="eyebrow">Исполнители Архангельска</span>
          <div className="mt-3 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="text-4xl font-black tracking-normal sm:text-6xl">
                Сначала выберите исполнителя
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Откройте профиль компании или специалиста, сравните его услуги и только потом
                добавляйте нужное в заявку. Так предложения разных исполнителей не смешиваются.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold text-zinc-600">
              <span className="summary-pill">
                <UsersRound size={14} /> {draft.guests} гостей
              </span>
              <span className="summary-pill">
                <ShoppingBag size={14} /> до {money.format(draft.budget)}
              </span>
              {draft.date && (
                <span className="summary-pill">
                  <CalendarDays size={14} />{" "}
                  {formatEventDate(draft.date)}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-8 lg:px-8">
        <div className="flex flex-col gap-3 rounded-[24px] border border-zinc-200 bg-white p-3 shadow-sm md:flex-row md:items-center">
          <label
            className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-3"
            htmlFor="catalog-search"
          >
            <Search size={18} className="shrink-0 text-zinc-400" />
            <span className="sr-only">Поиск по каталогу</span>
            <input
              id="catalog-search"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400"
              placeholder="Компания, услуга или идея для праздника"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2 md:flex">
            <label
              className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3"
              htmlFor="category-filter"
            >
              <Filter size={17} className="text-zinc-400" />
              <span className="sr-only">Категория</span>
              <select
                id="category-filter"
                className="min-w-0 bg-transparent text-sm font-bold outline-none"
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(event.target.value as CategoryId | "all")
                }
              >
                <option value="all">Все категории</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.title}
                  </option>
                ))}
              </select>
            </label>
            <label
              className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3"
              htmlFor="catalog-sort"
            >
              <span className="text-xs font-bold text-zinc-400">Сначала</span>
              <select
                id="catalog-sort"
                className="min-w-0 bg-transparent text-sm font-bold outline-none"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              >
                <option value="recommended">Рекомендуемые</option>
                <option value="price-asc">С меньшей цены</option>
                <option value="price-desc">С большей цены</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 scrollbar-none" aria-label="Быстрые фильтры">
          <FilterChip
            active={partnerOnly}
            onClick={() => setPartnerOnly(!partnerOnly)}
          >
            Только партнёры
          </FilterChip>
          <FilterChip
            active={budgetOnly}
            onClick={() => setBudgetOnly(!budgetOnly)}
          >
            До бюджета · {money.format(draft.budget)}
          </FilterChip>
          <FilterChip
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
          >
            Все
          </FilterChip>
          {categories.map((category) => (
            <FilterChip
              key={category.id}
              active={categoryFilter === category.id}
              onClick={() => setCategoryFilter(category.id)}
            >
              {category.title}
            </FilterChip>
          ))}
        </div>

        {providerGroups.length ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {providerGroups.map((group) => (
              <ProviderCard
                key={group.provider}
                provider={group.provider}
                services={group.services}
                onOpen={() => onOpenProvider(group.provider)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-[28px] border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <Search className="mx-auto text-zinc-300" size={32} />
            <h2 className="mt-4 text-xl font-black">Ничего не найдено</h2>
            <p className="mt-2 text-sm text-zinc-500">
              Измените запрос или выберите другую категорию.
            </p>
          </div>
        )}
      </section>

      {cart.length > 0 && (
        <div className="fixed bottom-20 left-1/2 z-30 w-[min(680px,calc(100%-24px))] -translate-x-1/2 rounded-[22px] border border-white/60 bg-[#3f211c]/95 p-3 text-white shadow-[0_18px_60px_rgba(78,38,27,.3)] backdrop-blur-xl md:bottom-4">
          <button
            className="flex w-full items-center justify-between gap-4 rounded-2xl px-2 py-1 text-left"
            onClick={onOpenCart}
          >
            <span className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10">
                <ShoppingBag size={20} />
              </span>
              <span>
                <span className="block text-xs text-white/55">
                  В заявке: {cart.length}
                </span>
                <span className="block font-black">
                  {demoServices.some(
                    (service) => cart.includes(service.id) && service.priceOnRequest,
                  )
                    ? `${money.format(total)} + по расчёту`
                    : `от ${money.format(total)}`}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-[#3f211c]">
              Проверить <ArrowRight size={16} />
            </span>
          </button>
        </div>
      )}
    </main>
  );
}

function ProviderCard({
  provider,
  services,
  onOpen,
}: {
  provider: string;
  services: Service[];
  onOpen: () => void;
}) {
  const lead = services[0];
  const fixedPrices = services
    .filter((service) => !service.priceOnRequest)
    .map((service) => service.priceFrom);
  const minPrice = fixedPrices.length ? Math.min(...fixedPrices) : null;
  const categoryTitles = Array.from(
    new Set(
      services.map(
        (service) =>
          categories.find((category) => category.id === service.category)?.title,
      ),
    ),
  ).filter(Boolean);

  return (
    <article className="group overflow-hidden rounded-[28px] border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <button className="block w-full text-left" onClick={onOpen}>
        <span className="relative block h-48 overflow-hidden bg-slate-100">
          {serviceImage(lead) ? (
            <img
              src={serviceImage(lead) ?? ""}
              alt=""
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <span className={`grid h-full place-items-center bg-gradient-to-br text-6xl ${lead.accent}`}>
              {lead.glyph}
            </span>
          )}
          <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-[11px] font-black ${lead.isPartner ? "bg-emerald-500 text-white" : "bg-white/90 text-zinc-700"}`}>
            {lead.isPartner ? "Партнёр Праздникса" : "Пример профиля"}
          </span>
        </span>
        <span className="block p-5">
          <span className="flex items-start justify-between gap-4">
            <span className="text-xl font-black tracking-normal text-zinc-950">{provider}</span>
            <ArrowRight className="mt-1 shrink-0 text-blue-600 transition group-hover:translate-x-1" size={19} />
          </span>
          <span className="mt-2 block text-sm leading-6 text-zinc-500">
            {lead.coverage} · {services.length} {services.length === 1 ? "предложение" : "предложений"}
          </span>
          <span className="mt-4 flex flex-wrap gap-1.5">
            {categoryTitles.map((title) => (
              <span key={title} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                {title}
              </span>
            ))}
          </span>
          <span className="mt-4 block text-sm font-black text-zinc-900">
            {minPrice === null ? "Стоимость по расчёту" : `от ${money.format(minPrice)}`}
          </span>
          <span className="mt-4 block rounded-2xl bg-blue-50 px-4 py-3 text-center text-sm font-black text-blue-700">
            Открыть профиль и услуги
          </span>
        </span>
      </button>
    </article>
  );
}

function ProviderScreen({
  provider,
  services,
  cart,
  favorites,
  onToggleCart,
  onToggleFavorite,
  onBack,
  onOpenCart,
  reviews,
  onAddReview,
}: {
  provider: string;
  services: Service[];
  cart: string[];
  favorites: string[];
  onToggleCart: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  onOpenCart: () => void;
  reviews: Review[];
  onAddReview: (review: Review) => void;
}) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewOrder, setReviewOrder] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewSent, setReviewSent] = useState(false);
  const lead = services[0];
  if (!lead) return null;
  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewName.trim() || !reviewOrder.trim() || !reviewText.trim()) return;
    onAddReview({
      id: `review-${Date.now()}`,
      provider,
      orderId: reviewOrder.trim(),
      author: reviewName.trim(),
      rating: reviewRating,
      text: reviewText.trim(),
      createdAt: new Date().toLocaleDateString("ru-RU"),
      verified: false,
    });
    setReviewName("");
    setReviewOrder("");
    setReviewText("");
    setReviewRating(5);
    setReviewOpen(false);
    setReviewSent(true);
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff8f1] pb-28">
      <section className="border-b border-zinc-200/70 bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-8 lg:px-8 lg:py-12">
          <button className="inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-blue-700" onClick={onBack}>
            <ArrowLeft size={17} /> Вернуться к исполнителям
          </button>
          <div className="mt-7 grid gap-7 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1.5 text-[11px] font-black ${lead.isPartner ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-600"}`}>
                  {lead.isPartner ? "Проверенный партнёр" : "Пример профиля"}
                </span>
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-black text-blue-700">
                  {services.length} {services.length === 1 ? "услуга" : "предложений"}
                </span>
              </div>
              <h1 className="mt-4 text-4xl font-black tracking-normal sm:text-6xl">{provider}</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-500">
                {lead.summary.replace(/[.!?]+$/, "")}. Выберите подходящее предложение этого исполнителя — другие профили здесь не смешиваются.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-bold text-zinc-600">
                <span className="summary-pill"><MapPin size={14} /> {lead.coverage}</span>
                <span className="summary-pill">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  {reviews.length ? `${averageRating.toFixed(1)} · ${reviews.length}` : "Отзывов пока нет"}
                </span>
                {lead.providerUrl && (
                  <a className="summary-pill transition hover:text-blue-700" href={lead.providerUrl} target="_blank" rel="noreferrer">
                    Страница исполнителя <ArrowRight size={14} />
                  </a>
                )}
              </div>
            </div>
            <div className="h-56 overflow-hidden rounded-[28px] bg-slate-100 sm:h-72">
              {serviceImage(lead) ? (
                <img src={serviceImage(lead) ?? ""} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className={`grid h-full place-items-center bg-gradient-to-br text-7xl ${lead.accent}`}>{lead.glyph}</div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-10 lg:px-8">
        <div className="mb-6">
          <span className="eyebrow">Профиль исполнителя</span>
          <h2 className="mt-2 text-3xl font-black">Что можно заказать</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              inCart={cart.includes(service.id)}
              onToggle={() => onToggleCart(service.id)}
              isFavorite={favorites.includes(service.id)}
              onFavorite={() => onToggleFavorite(service.id)}
            />
          ))}
        </div>
        <BookingPicker
          provider={provider}
          services={services}
          cart={cart}
          onAdd={onToggleCart}
          onOpenRequest={onOpenCart}
        />
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pb-10 lg:px-8">
        <div className="rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="eyebrow">Отзывы после заказа</span>
              <h2 className="mt-2 text-3xl font-black">Опыт заказчиков</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
                Отзыв можно оставить после завершённого заказа. Номер заказа помогает нам проверить, что услуга действительно была оказана.
              </p>
            </div>
            <button className="secondary-button" onClick={() => setReviewOpen((value) => !value)}>
              <Star size={17} /> {reviewOpen ? "Закрыть форму" : "Оставить отзыв"}
            </button>
          </div>

          {reviewSent && (
            <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900">
              Спасибо! Отзыв принят и ожидает проверки номера заказа.
            </div>
          )}

          {reviewOpen && (
            <form className="mt-6 grid gap-4 rounded-[24px] bg-[#fff8f1] p-5 sm:grid-cols-2" onSubmit={submitReview}>
              <Field label="Ваше имя" htmlFor="review-name">
                <input id="review-name" className="form-control" value={reviewName} onChange={(event) => setReviewName(event.target.value)} required />
              </Field>
              <Field label="Номер завершённого заказа" htmlFor="review-order" hint="для проверки">
                <input id="review-order" className="form-control" placeholder="например, PRZ-1042" value={reviewOrder} onChange={(event) => setReviewOrder(event.target.value)} required />
              </Field>
              <div className="sm:col-span-2">
                <p className="mb-2 text-sm font-black">Оценка</p>
                <div className="flex gap-2" aria-label="Оценка от 1 до 5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" className={`grid h-11 w-11 place-items-center rounded-xl border ${value <= reviewRating ? "border-amber-300 bg-amber-50 text-amber-500" : "border-zinc-200 bg-white text-zinc-300"}`} onClick={() => setReviewRating(value)} aria-label={`${value} из 5`}>
                      <Star size={20} className={value <= reviewRating ? "fill-current" : ""} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Field label="Что понравилось или что улучшить" htmlFor="review-text">
                  <textarea id="review-text" className="min-h-28 w-full rounded-2xl border border-zinc-200 bg-white p-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-50" value={reviewText} onChange={(event) => setReviewText(event.target.value)} required />
                </Field>
              </div>
              <button className="primary-button sm:col-span-2 sm:justify-self-start" type="submit">
                Отправить на проверку
              </button>
            </form>
          )}

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {reviews.length ? reviews.map((review) => (
              <article key={review.id} className="rounded-[22px] border border-zinc-100 bg-[#fffaf5] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((value) => <Star key={value} size={15} className={value <= review.rating ? "fill-current" : "text-zinc-200"} />)}
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black text-amber-900">Ожидает проверки</span>
                </div>
                <p className="mt-4 text-sm leading-6 text-zinc-700">{review.text}</p>
                <p className="mt-4 text-xs font-bold text-zinc-400">{review.author} · {review.createdAt}</p>
              </article>
            )) : (
              <p className="rounded-[22px] border border-dashed border-orange-200 bg-[#fffaf5] p-6 text-sm leading-6 text-zinc-500 md:col-span-2">
                Здесь появятся только отзывы, связанные с выполненными заказами. Мы не добавляем выдуманные оценки исполнителям.
              </p>
            )}
          </div>
        </div>
      </section>

      {cart.length > 0 && (
        <button
          className="fixed bottom-20 left-1/2 z-30 flex w-[min(520px,calc(100%-24px))] -translate-x-1/2 items-center justify-between rounded-[20px] bg-[#3f211c] px-5 py-4 text-left text-white shadow-2xl md:bottom-5"
          onClick={onOpenCart}
        >
          <span><span className="block text-xs text-white/55">В общей заявке</span><span className="font-black">{cart.length} позиций</span></span>
          <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-black text-zinc-900">Проверить <ArrowRight size={16} /></span>
        </button>
      )}
    </main>
  );
}

function BookingPicker({
  provider,
  services,
  cart,
  onAdd,
  onOpenRequest,
}: {
  provider: string;
  services: Service[];
  cart: string[];
  onAdd: (id: string) => void;
  onOpenRequest: () => void;
}) {
  const instantServices = services.filter(
    (service) =>
      service.bookingMode === "instant" ||
      (!service.bookingMode && ["venues", "media"].includes(service.category) && !service.priceOnRequest),
  );
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() + index);
        return {
          key: date.toISOString().slice(0, 10),
          week: date.toLocaleDateString("ru-RU", { weekday: "short" }),
          day: date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
        };
      }),
    [],
  );
  const times = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
  const [selectedService, setSelectedService] = useState(instantServices[0]?.id ?? services[0]?.id ?? "");
  const [selectedDate, setSelectedDate] = useState(days[0]?.key ?? "");
  const [selectedTime, setSelectedTime] = useState("");
  const [availability, setAvailability] = useState<Record<string, AvailabilityState>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("prazdniks-availability") ?? "{}");
      if (saved && typeof saved === "object") {
        // Восстановление внешнего browser storage — единственная цель эффекта.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAvailability(saved);
      }
    } catch {
      setAvailability({});
    }
  }, [provider]);

  if (!instantServices.length) return null;
  const service = instantServices.find((item) => item.id === selectedService) ?? instantServices[0];
  const stateFor = (time: string) =>
    availability[`${provider}::${selectedDate}::${time}`] ??
    availability[`${provider}::${selectedDate}`] ??
    "request";

  function addBooking() {
    if (!cart.includes(service.id)) onAdd(service.id);
    localStorage.setItem(
      `prazdniks-booking-${service.id}`,
      JSON.stringify({ provider, serviceId: service.id, date: selectedDate, time: selectedTime }),
    );
    onOpenRequest();
  }

  return (
    <div className="mt-9 rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow">Дата и время</span>
          <h2 className="mt-2 text-3xl font-black">Выберите удобный слот</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-500">Свободные часы можно выбрать сразу. Слоты «по запросу» исполнитель подтвердит после отправки заявки.</p>
        </div>
        {instantServices.length > 1 && (
          <select className="form-control sm:max-w-xs" value={service.id} onChange={(event) => { setSelectedService(event.target.value); setSelectedTime(""); }}>
            {instantServices.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        )}
      </div>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {days.map((date) => (
          <button key={date.key} type="button" onClick={() => { setSelectedDate(date.key); setSelectedTime(""); }} className={`min-w-[94px] rounded-2xl border px-3 py-3 text-left transition ${selectedDate === date.key ? "border-[#b64f3b] bg-[#fff1e8] text-[#7a2e24]" : "border-zinc-200 bg-white text-zinc-600"}`}>
            <span className="block text-xs font-bold capitalize">{date.week}</span>
            <span className="mt-1 block font-black">{date.day}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {times.map((time) => {
          const state = stateFor(time);
          const disabled = state === "busy";
          return (
            <button key={time} type="button" disabled={disabled} onClick={() => setSelectedTime(time)} className={`rounded-xl border px-3 py-3 text-sm font-black transition ${disabled ? "cursor-not-allowed border-zinc-100 bg-zinc-100 text-zinc-300 line-through" : selectedTime === time ? "border-[#b64f3b] bg-[#b64f3b] text-white" : state === "available" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {time}
              <span className="mt-1 block text-[9px] font-bold opacity-70">{disabled ? "занято" : state === "available" ? "свободно" : "уточнить"}</span>
            </button>
          );
        })}
      </div>
      <button type="button" disabled={!selectedTime} onClick={addBooking} className="primary-button mt-6 w-full disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
        Добавить дату и время в заявку <ArrowRight size={17} />
      </button>
    </div>
  );
}

function ServiceCard({
  service,
  inCart,
  onToggle,
  isFavorite,
  onFavorite,
}: {
  service: Service;
  inCart: boolean;
  onToggle: () => void;
  isFavorite: boolean;
  onFavorite: () => void;
}) {
  const category = categories.find((item) => item.id === service.category);
  const image = serviceImage(service);
  return (
    <article className="service-card group">
      <div
        className={`relative h-56 overflow-hidden bg-gradient-to-br ${service.accent}`}
      >
        {image ? (
          <img
            src={image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_35%),radial-gradient(circle_at_80%_70%,white_0,transparent_28%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
        <span className="absolute left-5 top-5 rounded-full border border-white/30 bg-black/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em] text-white backdrop-blur">
          {service.isPartner ? "Партнёр" : "Пример услуги"}
        </span>
        <button
          className={`absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full bg-white/90 transition hover:scale-105 ${
            isFavorite ? "text-rose-500" : "text-zinc-700 hover:text-rose-500"
          }`}
          onClick={onFavorite}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? "Убрать из подборки" : "Сохранить в подборку"}
        >
          <Heart size={17} className={isFavorite ? "fill-current" : ""} />
        </button>
        {!image && (
          <span className="absolute bottom-5 left-5 text-6xl font-black text-white/90">
            {service.glyph}
          </span>
        )}
        <span className="absolute bottom-5 right-5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
          {category?.title}
        </span>
      </div>
      <div className="p-5">
        {service.providerUrl ? (
          <a
            href={service.providerUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[11px] font-bold uppercase tracking-[.12em] text-blue-600 hover:underline"
          >
            {service.provider} · открыть VK
          </a>
        ) : (
          <p className="text-[11px] font-bold uppercase tracking-[.12em] text-zinc-400">
            {service.provider}
          </p>
        )}
        <h2 className="mt-2 text-xl font-black tracking-normal">
          {service.title}
        </h2>
        <p className="mt-3 min-h-[60px] text-sm leading-5 text-zinc-500">
          {service.summary}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-zinc-500">
          <span className="detail-chip">
            <Clock3 size={13} /> {service.duration}
          </span>
          <span className="detail-chip">
            <MapPin size={13} /> {service.coverage}
          </span>
          {service.pricing && (
            <span className="detail-chip text-violet-700">
              {money.format(service.pricing.unitPrice)} / {service.pricing.unitLabel}
            </span>
          )}
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-zinc-100 pt-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[.12em] text-zinc-400">
              {service.priceOnRequest ? "Стоимость" : "Стоимость от"}
            </span>
            <span className="mt-1 block text-xl font-black">
              {service.priceOnRequest ? "По расчёту" : money.format(service.priceFrom)}
            </span>
          </div>
          <button
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-black transition ${
              inCart
                ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700"
                : "bg-[#3f211c] text-white hover:bg-[#b64f3b]"
            }`}
            onClick={onToggle}
          >
            {inCart ? (
              <>
                <Check size={16} /> Добавлено
              </>
            ) : (
              <>
                <Plus size={16} /> В заявку
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

function FavoritesScreen({
  services,
  cart,
  favorites,
  onToggleCart,
  onToggleFavorite,
  onCatalog,
}: {
  services: Service[];
  cart: string[];
  favorites: string[];
  onToggleCart: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onCatalog: () => void;
}) {
  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff8f1] py-10 sm:py-14">
      <section className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <span className="eyebrow">Личная подборка</span>
        <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
          Сохранённые варианты
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-500">
          Отмечайте сердцем подходящие услуги и возвращайтесь к сравнению перед отправкой заявки.
        </p>
        {services.length ? (
          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                inCart={cart.includes(service.id)}
                onToggle={() => onToggleCart(service.id)}
                isFavorite={favorites.includes(service.id)}
                onFavorite={() => onToggleFavorite(service.id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-9 rounded-[32px] border border-violet-100 bg-gradient-to-br from-white to-violet-50 px-6 py-16 text-center shadow-sm">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-rose-400 shadow-lg shadow-violet-100">
              <Heart size={34} />
            </span>
            <h2 className="mt-6 text-2xl font-black">Подборка пока пустая</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-500">
              В каталоге нажмите на сердечко у понравившейся услуги — она сохранится на этом устройстве.
            </p>
            <button className="primary-button mt-7" onClick={onCatalog}>
              Перейти в каталог <ArrowRight size={17} />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function MobileDock({
  screen,
  cartCount,
  favoriteCount,
  onNavigate,
}: {
  screen: Screen;
  cartCount: number;
  favoriteCount: number;
  onNavigate: (screen: Screen) => void;
}) {
  const items: Array<{
    id: Screen;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: "home", label: "Главная", icon: <Home size={19} /> },
    { id: "catalog", label: "Каталог", icon: <Search size={19} /> },
    { id: "favorites", label: "Подборки", icon: <Heart size={19} />, count: favoriteCount },
    { id: "cart", label: "Заявка", icon: <ShoppingBag size={19} />, count: cartCount },
  ];
  return (
    <nav className="fixed inset-x-3 bottom-3 z-50 grid grid-cols-4 rounded-[24px] border border-white/80 bg-white/95 p-1.5 shadow-[0_18px_55px_rgba(31,25,74,.2)] backdrop-blur-xl md:hidden" aria-label="Мобильная навигация">
      {items.map((item) => {
        const active = screen === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-[18px] text-[10px] font-bold transition ${active ? "bg-violet-50 text-violet-700" : "text-zinc-500"}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {!!item.count && (
              <span className="absolute right-[22%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] text-white">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

function PaymentStep({ number, title, text, tone }: { number: string; title: string; text: string; tone: string }) {
  return (
    <article className={`rounded-[30px] border border-white bg-gradient-to-br ${tone} p-6 shadow-sm`}>
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-xs font-black text-violet-700 shadow-sm">{number}</span>
      <h3 className="mt-8 text-xl font-black">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-zinc-600">{text}</p>
    </article>
  );
}

function CartScreen({
  services,
  budget,
  draft,
  onRemove,
  onBack,
  onSubmitted,
}: {
  services: Service[];
  budget: number;
  draft: EventDraft;
  onRemove: (id: string) => void;
  onBack: () => void;
  onSubmitted: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [contactMode, setContactMode] = useState<"phone" | "vk">("phone");
  const [bookingSelections, setBookingSelections] = useState<
    Record<string, { date: string; time: string }>
  >({});
  const [customizations, setCustomizations] = useState<
    Record<string, CartCustomization>
  >(() =>
    Object.fromEntries(
      services.map((service) => [
        service.id,
        {
          quantity: service.pricing?.defaultQuantity ?? 1,
          addOnIds: [],
          note: "",
        },
      ]),
    ),
  );

  useEffect(() => {
    const restored: Record<string, { date: string; time: string }> = {};
    services.forEach((service) => {
      try {
        const saved = JSON.parse(localStorage.getItem(`prazdniks-booking-${service.id}`) ?? "null");
        if (saved && typeof saved.date === "string" && typeof saved.time === "string") {
          restored[service.id] = { date: saved.date, time: saved.time };
        }
      } catch {
        // Повреждённая запись одного слота не должна ломать всю заявку.
      }
    });
    // Восстанавливаем выбранные пользователем слоты из локального хранилища.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBookingSelections(restored);
  }, [services]);

  function customizationFor(service: Service) {
    return (
      customizations[service.id] ?? {
        quantity: service.pricing?.defaultQuantity ?? 1,
        addOnIds: [],
        note: "",
      }
    );
  }

  function serviceTotal(service: Service) {
    const customization = customizationFor(service);
    const base = service.pricing
      ? service.pricing.unitPrice * customization.quantity
      : service.priceFrom;
    const addOns = (service.addOns ?? []).reduce(
      (sum, addOn) =>
        customization.addOnIds.includes(addOn.id)
          ? sum +
            addOn.price *
              (addOn.priceMode === "per_unit" ? customization.quantity : 1)
          : sum,
      0,
    );
    return base + addOns;
  }

  const configuredTotal = services.reduce(
    (sum, service) => sum + serviceTotal(service),
    0,
  );
  const hasPriceOnRequest = services.some((service) => service.priceOnRequest);
  const configuredRemaining = budget - configuredTotal;

  function updateCustomization(
    service: Service,
    update: (current: CartCustomization) => CartCustomization,
  ) {
    setCustomizations((current) => {
      const existing = current[service.id] ?? {
        quantity: service.pricing?.defaultQuantity ?? 1,
        addOnIds: [],
        note: "",
      };
      return { ...current, [service.id]: update(existing) };
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!services.length || !name.trim() || !phone.trim() || !consent) return;
    // Идентификатор создаётся только по действию пользователя, не во время рендера.
    // eslint-disable-next-line react-hooks/purity
    const id = `PRZ-${Date.now().toString().slice(-6)}`;
    const stored = JSON.parse(localStorage.getItem("prazdniks-local-inquiries") ?? "[]");
    const inquiry = {
      id,
      createdAt: new Date().toISOString(),
      customer: name.trim(),
      contact: phone.trim(),
      contactMode,
      draft,
      services: services.map((service) => ({
        id: service.id,
        provider: service.provider,
        title: service.title,
        customization: customizationFor(service),
        booking: JSON.parse(localStorage.getItem(`prazdniks-booking-${service.id}`) ?? "null"),
      })),
      total: configuredTotal,
    };
    localStorage.setItem("prazdniks-local-inquiries", JSON.stringify([inquiry, ...(Array.isArray(stored) ? stored : [])]));
    onSubmitted(id);
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff8f1] py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px] px-5 lg:px-8">
        <button
          className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-zinc-900"
          onClick={onBack}
        >
          <ArrowLeft size={17} /> Вернуться в каталог
        </button>
        <div className="grid gap-6 lg:grid-cols-[1fr_390px] lg:items-start">
          <section>
            <span className="eyebrow">Ваша заявка</span>
            <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
              Проверьте состав
            </h1>
            <p className="mt-4 max-w-2xl text-zinc-500">
              Это предварительный расчёт. Для услуг «по расчёту» подрядчик
              подтвердит стоимость после уточнения сценария. Заявка пока не является бронью.
            </p>

            {!services.length ? (
              <div className="mt-8 rounded-[28px] border border-dashed border-zinc-300 bg-white p-10 text-center">
                <ShoppingBag className="mx-auto text-zinc-300" size={34} />
                <h2 className="mt-4 text-xl font-black">
                  В заявке пока ничего нет
                </h2>
                <p className="mt-2 text-sm text-zinc-500">
                  Добавьте хотя бы одну услугу.
                </p>
                <button className="secondary-button mt-6" onClick={onBack}>
                  Открыть каталог
                </button>
              </div>
            ) : (
              <div className="mt-8 space-y-3">
                {services.map((service) => {
                  const customization = customizationFor(service);
                  return (
                    <article
                      key={service.id}
                      className="rounded-[26px] border border-zinc-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex gap-4 sm:items-center">
                        <span
                          className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl font-black text-white ${service.accent}`}
                        >
                          {service.glyph}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black uppercase tracking-[.12em] text-violet-600">
                            {service.isPartner ? "Партнёр · заявка на расчёт" : "Настраиваемая услуга"}
                          </span>
                          <h2 className="mt-1 font-black leading-snug">
                            {service.title}
                          </h2>
                          <p className="mt-1 text-xs text-zinc-500">
                            {service.coverage}
                          </p>
                          {bookingSelections[service.id] && (
                            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                              <CalendarCheck2 size={13} /> {formatEventDate(bookingSelections[service.id].date)} · {bookingSelections[service.id].time}
                            </p>
                          )}
                        </div>
                        <div className="ml-auto flex flex-col items-end gap-2">
                          <span className="text-lg font-black">
                            {service.priceOnRequest
                              ? "По расчёту"
                              : money.format(serviceTotal(service))}
                          </span>
                          <button
                            className="inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-rose-600"
                            onClick={() => onRemove(service.id)}
                          >
                            <Trash2 size={14} /> Удалить
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 rounded-2xl bg-[#fff3e8] p-4">
                        {service.pricing && (
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-extrabold">
                                {service.pricing.model === "hourly"
                                  ? "Сколько часов нужно"
                                  : "Количество гостей"}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500">
                                {money.format(service.pricing.unitPrice)} за {service.pricing.unitLabel}
                                {service.pricing.model === "hourly"
                                  ? ` · минимум ${service.pricing.minQuantity} часа`
                                  : ` · минимум ${service.pricing.minQuantity} гостей`}
                              </p>
                            </div>
                            <div className="inline-flex w-fit items-center gap-1 rounded-2xl border border-violet-100 bg-white p-1">
                              <button
                                type="button"
                                className="grid h-9 w-9 place-items-center rounded-xl text-violet-700 hover:bg-violet-50 disabled:opacity-30"
                                aria-label={`Уменьшить: ${service.title}`}
                                disabled={
                                  customization.quantity <=
                                  service.pricing.minQuantity
                                }
                                onClick={() =>
                                  updateCustomization(service, (current) => ({
                                    ...current,
                                    quantity: Math.max(
                                      service.pricing!.minQuantity,
                                      current.quantity - 1,
                                    ),
                                  }))
                                }
                              >
                                <Minus size={15} />
                              </button>
                              <span className="min-w-20 text-center text-sm font-black">
                                {quantityLabel(
                                  service.pricing.model,
                                  customization.quantity,
                                )}
                              </span>
                              <button
                                type="button"
                                className="grid h-9 w-9 place-items-center rounded-xl text-violet-700 hover:bg-violet-50 disabled:opacity-30"
                                aria-label={`Увеличить: ${service.title}`}
                                disabled={
                                  customization.quantity >=
                                  service.pricing.maxQuantity
                                }
                                onClick={() =>
                                  updateCustomization(service, (current) => ({
                                    ...current,
                                    quantity: Math.min(
                                      service.pricing!.maxQuantity,
                                      current.quantity + 1,
                                    ),
                                  }))
                                }
                              >
                                <Plus size={15} />
                              </button>
                            </div>
                          </div>
                        )}

                        {!!service.addOns?.length && (
                          <fieldset>
                            <legend className="text-sm font-extrabold">
                              Дополнить заказ
                            </legend>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {service.addOns.map((addOn) => {
                                const checked = customization.addOnIds.includes(
                                  addOn.id,
                                );
                                return (
                                  <label
                                    key={addOn.id}
                                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition ${
                                      checked
                                        ? "border-violet-300 bg-white text-violet-950"
                                        : "border-transparent bg-white/65 text-zinc-600 hover:border-violet-200"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="mt-0.5 accent-violet-600"
                                      checked={checked}
                                      onChange={() =>
                                        updateCustomization(
                                          service,
                                          (current) => ({
                                            ...current,
                                            addOnIds: checked
                                              ? current.addOnIds.filter(
                                                  (id) => id !== addOn.id,
                                                )
                                              : [...current.addOnIds, addOn.id],
                                          }),
                                        )
                                      }
                                    />
                                    <span>
                                      <strong className="block">
                                        {addOn.title}
                                      </strong>
                                      <span className="mt-1 block text-zinc-400">
                                        +{money.format(addOn.price)}
                                        {addOn.priceMode === "per_unit"
                                          ? ` за ${service.pricing?.unitLabel ?? "единицу"}`
                                          : ""}
                                      </span>
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </fieldset>
                        )}

                        <label className="text-xs font-bold text-zinc-600">
                          Пожелания подрядчику
                          <textarea
                            className="mt-2 min-h-20 w-full resize-y rounded-xl border border-violet-100 bg-white px-3 py-2.5 text-sm font-normal text-zinc-900 outline-none focus:border-violet-400"
                            placeholder="Например: нужна детская мебель или меню без орехов"
                            value={customization.note}
                            onChange={(event) =>
                              updateCustomization(service, (current) => ({
                                ...current,
                                note: event.target.value,
                              }))
                            }
                          />
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {services.length > 0 && (
              <div
                className={`mt-5 rounded-[22px] border p-4 ${
                  configuredRemaining >= 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                <div className="flex gap-3">
                  {configuredRemaining >= 0 ? (
                    <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                  ) : (
                    <CircleAlert size={20} className="mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="font-black">
                      {hasPriceOnRequest
                        ? `Известная часть сметы: ${money.format(configuredTotal)}`
                        : configuredRemaining >= 0
                        ? `В пределах ориентира остаётся ${money.format(configuredRemaining)}`
                        : `Расчёт выше бюджета на ${money.format(Math.abs(configuredRemaining))}`}
                    </p>
                    <p className="mt-1 text-sm opacity-75">
                      Бюджет: {money.format(budget)}. {hasPriceOnRequest
                        ? "Партнёры пришлют стоимость после уточнения деталей."
                        : "Итог изменится после уточнения состава и условий."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <aside className="rounded-[30px] border border-zinc-200 bg-white p-6 shadow-[0_24px_65px_rgba(26,26,68,.08)] lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">Отправить запрос</h2>
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[.1em] text-violet-700">2 шага</span>
            </div>
            <div className="mt-5 space-y-3 rounded-2xl bg-zinc-50 p-4 text-sm">
              <SummaryLine label="Услуг" value={String(services.length)} />
              <SummaryLine
                label="Дата"
                value={
                  draft.date ? formatEventDate(draft.date) : "не указана"
                }
              />
              <SummaryLine
                label="Предварительный расчёт"
                value={hasPriceOnRequest
                  ? `${money.format(configuredTotal)} + по расчёту`
                  : money.format(configuredTotal)}
                strong
              />
            </div>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <Field label="Как к вам обращаться" htmlFor="contact-name">
                <input
                  id="contact-name"
                  className="form-control"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                  placeholder="Имя"
                />
              </Field>
              <Field
                label="Телефон или ссылка VK"
                htmlFor="contact-value"
                hint="для связи по этой заявке"
              >
                <input
                  id="contact-value"
                  className="form-control"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  required
                  placeholder={
                    contactMode === "phone" ? "+7 900 000-00-00" : "vk.com/…"
                  }
                />
              </Field>
              <fieldset>
                <legend className="mb-2 text-xs font-bold text-zinc-500">
                  Удобный способ связи
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <ChoiceButton
                    active={contactMode === "phone"}
                    onClick={() => setContactMode("phone")}
                  >
                    Телефон
                  </ChoiceButton>
                  <ChoiceButton
                    active={contactMode === "vk"}
                    onClick={() => setContactMode("vk")}
                  >
                    ВКонтакте
                  </ChoiceButton>
                </div>
              </fieldset>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-zinc-200 p-3 text-xs leading-5 text-zinc-500">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-indigo-600"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  required
                />
                <span>
                  Я согласен на обработку введённых данных для ответа на этот
                  запрос и связь со мной по выбранному способу.
                </span>
              </label>
              <button
                type="submit"
                disabled={
                  !services.length ||
                  !name.trim() ||
                  !phone.trim() ||
                  !consent
                }
                className="primary-button w-full disabled:cursor-not-allowed disabled:opacity-40"
              >
                Отправить заявку <ArrowRight size={17} />
              </button>
            </form>
            <p className="mt-4 text-[11px] leading-4 text-zinc-400">
              Юридические документы и реальная политика обработки данных должны
              быть утверждены до запуска формы в продакшене.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}

function SuccessScreen({
  id,
  onHome,
  onAdmin,
}: {
  id: string;
  onHome: () => void;
  onAdmin: () => void;
}) {
  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#fff8f1] px-5 py-12">
      <section className="w-full max-w-[720px] rounded-[36px] border border-zinc-200 bg-white p-7 text-center shadow-[0_30px_90px_rgba(25,25,65,.1)] sm:p-12">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-[28px] bg-emerald-50 text-emerald-600">
          <PackageCheck size={38} />
        </span>
        <span className="eyebrow mt-7">Черновик сохранён</span>
        <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
          Заявка собрана
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-zinc-500">
          На тестовом запуске заявка сохранена на этом устройстве. После подключения серверной отправки оператор получит её, проверит выбранные слоты и запросит подтверждение у исполнителей.
        </p>
        <div className="mx-auto mt-7 max-w-md rounded-2xl bg-zinc-50 p-4 text-left">
          <SummaryLine label="Номер" value={id || "PRZ-LOCAL"} strong />
          <SummaryLine label="Статус" value="Сохранена · отправка не подключена" />
          <SummaryLine label="Бронь" value="Не создана" />
        </div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="primary-button" onClick={onHome}>
            На главную
          </button>
          <button className="secondary-button" onClick={onAdmin}>
            Центр владельца
          </button>
        </div>
      </section>
    </main>
  );
}

function VendorPortal({ onBack }: { onBack: () => void }) {
  const providers = useMemo(
    () => Array.from(new Set(demoServices.map((service) => service.provider))),
    [],
  );
  const [provider, setProvider] = useState(
    providers.includes("ЕЖЕВИКА ШОУ") ? "ЕЖЕВИКА ШОУ" : providers[0] ?? "",
  );
  const [availability, setAvailability] = useState<Record<string, AvailabilityState>>({});
  const [responses, setResponses] = useState(demoVendorResponses);
  const [ready, setReady] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const days = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() + index);
        return {
          key: date.toISOString().slice(0, 10),
          week: date.toLocaleDateString("ru-RU", { weekday: "short" }),
          day: date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
        };
      }),
    [],
  );

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("prazdniks-availability") ?? "{}");
      if (saved && typeof saved === "object") {
        // Восстановление внешнего browser storage — единственная цель этого mount-effect.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAvailability(saved);
      }
    } catch {
      // Демо продолжает работать даже после повреждения локального состояния.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("prazdniks-availability", JSON.stringify(availability));
  }, [availability, ready]);

  const providerServices = demoServices.filter((service) => service.provider === provider);
  const providerResponses = responses.filter((response) => response.provider === provider);
  const activeDate = selectedDate || days[0]?.key || "";
  const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

  function availabilityKey(date: string, time?: string) {
    return time ? `${provider}::${date}::${time}` : `${provider}::${date}`;
  }

  function setDay(date: string, state: AvailabilityState) {
    setAvailability((current) => {
      const next = { ...current, [availabilityKey(date)]: state };
      timeSlots.forEach((time) => { next[availabilityKey(date, time)] = state; });
      return next;
    });
  }

  function setSlot(date: string, time: string, state: AvailabilityState) {
    setAvailability((current) => ({ ...current, [availabilityKey(date, time)]: state }));
  }

  function answer(id: string, status: VendorResponseStatus) {
    setResponses((current) => current.map((response) => response.id === id ? { ...response, status, respondBy: status === "confirmed" ? "подтверждено исполнителем" : "исполнитель отказал" } : response));
  }

  return (
    <main className="min-h-screen bg-[#fff7ef] p-4 sm:p-6">
      <div className="mx-auto max-w-[1380px] overflow-hidden rounded-[30px] border border-orange-100 bg-white shadow-[0_24px_80px_rgba(102,51,28,.12)]">
        <header className="flex flex-col gap-4 border-b border-orange-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#7a2e24] text-white"><CalendarCheck2 size={20} /></span>
            <div>
              <h1 className="font-black">Кабинет исполнителя</h1>
              <p className="text-xs text-zinc-500">Даты, услуги и ответы на заявки в одном месте</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">Тестовый кабинет · изменения сохраняются на этом устройстве</span>
            <button className="secondary-button !px-4 !py-2.5" onClick={onBack}>Выйти</button>
          </div>
        </header>

        <div className="grid lg:grid-cols-[280px_1fr]">
          <aside className="border-b border-orange-100 bg-[#fffaf5] p-5 lg:border-b-0 lg:border-r">
            <label className="text-xs font-black uppercase tracking-[.12em] text-zinc-400" htmlFor="vendor-provider">Профиль компании</label>
            <select id="vendor-provider" className="form-control mt-2" value={provider} onChange={(event) => setProvider(event.target.value)}>
              {providers.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <div className="mt-6 space-y-2">
              <AdminNav active icon={<CalendarDays size={17} />} label="Календарь" count="14 дней" />
              <AdminNav icon={<ClipboardList size={17} />} label="Новые заявки" count={String(providerResponses.filter((item) => item.status === "awaiting").length)} />
              <AdminNav icon={<ListChecks size={17} />} label="Мои услуги" count={String(providerServices.length)} />
            </div>
            <div className="mt-7 rounded-2xl border border-orange-100 bg-white p-4 text-xs leading-5 text-zinc-600">
              <strong className="block text-zinc-900">Как это будет работать</strong>
              Точные слоты можно бронировать сразу. Сложные программы и расчёты сначала приходят исполнителю на подтверждение.
            </div>
          </aside>

          <section className="min-w-0 p-5 sm:p-7">
            <div className="grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
              <div>
                <span className="eyebrow">Доступность</span>
                <h2 className="mt-2 text-3xl font-black">Дни и часы работы</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-500">Выберите день, затем отметьте каждый час: свободен, занят или доступен только после подтверждения.</p>
                <div className="mt-6 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {days.map((date) => (
                    <button key={date.key} type="button" onClick={() => setSelectedDate(date.key)} className={`min-w-[94px] rounded-2xl border px-3 py-3 text-left transition ${activeDate === date.key ? "border-[#b64f3b] bg-[#fff1e8] text-[#7a2e24]" : "border-orange-100 bg-white text-zinc-600"}`}>
                      <span className="block text-xs font-bold capitalize">{date.week}</span>
                      <span className="mt-1 block font-black">{date.day}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="rounded-xl bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-800" onClick={() => setDay(activeDate, "available")}>Открыть весь день</button>
                  <button type="button" className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-black text-rose-800" onClick={() => setDay(activeDate, "busy")}>Закрыть весь день</button>
                  <button type="button" className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-900" onClick={() => setDay(activeDate, "request")}>Всё по запросу</button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {timeSlots.map((time) => {
                    const state = availability[availabilityKey(activeDate, time)] ?? availability[availabilityKey(activeDate)] ?? "request";
                    const nextState: AvailabilityState = state === "available" ? "busy" : state === "busy" ? "request" : "available";
                    return (
                      <button key={time} type="button" onClick={() => setSlot(activeDate, time, nextState)} className={`rounded-2xl border p-3 text-left transition ${state === "available" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : state === "busy" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-amber-200 bg-amber-50 text-amber-950"}`}>
                        <span className="block font-black">{time}</span>
                        <span className="mt-1 block text-[10px] font-bold opacity-70">{state === "available" ? "Свободно" : state === "busy" ? "Занято" : "По запросу"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <aside className="rounded-[26px] bg-[#3f211c] p-5 text-white">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[.12em] text-white/45">Входящие запросы</p>
                    <h3 className="mt-2 text-xl font-black">{provider}</h3>
                  </div>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-black">{providerResponses.length}</span>
                </div>
                <div className="mt-5 space-y-3">
                  {providerResponses.length ? providerResponses.map((response) => (
                    <article key={response.id} className="rounded-2xl border border-white/10 bg-white/7 p-4">
                      <p className="font-black">{response.service}</p>
                      <p className="mt-1 text-xs text-white/50">Заявка {response.inquiryId} · от {money.format(response.priceFrom)}</p>
                      <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black ${vendorStatusMeta[response.status].tone}`}>{vendorStatusMeta[response.status].label}</span>
                      {response.status === "awaiting" && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#3f211c]" onClick={() => answer(response.id, "confirmed")}>Подтвердить</button>
                          <button className="rounded-xl bg-white/10 px-3 py-2 text-xs font-black" onClick={() => answer(response.id, "declined")}>Отказать</button>
                        </div>
                      )}
                    </article>
                  )) : (
                    <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm leading-6 text-white/55">Для этого профиля новых запросов пока нет.</p>
                  )}
                </div>
              </aside>
            </div>

            <div className="mt-8">
              <span className="eyebrow">Витрина</span>
              <h2 className="mt-2 text-2xl font-black">Услуги и режим бронирования</h2>
              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {providerServices.map((service) => {
                  const instant = service.bookingMode === "instant" || (!service.bookingMode && ["venues", "media"].includes(service.category) && !service.priceOnRequest);
                  return (
                    <article key={service.id} className="rounded-[22px] border border-zinc-100 bg-white p-5 shadow-sm">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${instant ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{instant ? "Точный слот" : "После подтверждения"}</span>
                      <h3 className="mt-4 font-black">{service.title}</h3>
                      <p className="mt-2 text-xs leading-5 text-zinc-500">{service.duration} · {service.priceOnRequest ? "индивидуальный расчёт" : `от ${money.format(service.priceFrom)}`}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function AdminScreen({ onBack }: { onBack: () => void }) {
  const [selected, setSelected] = useState(demoInquiries[0]);
  const [vendorResponses, setVendorResponses] = useState(demoVendorResponses);

  const selectedResponses = vendorResponses.filter(
    (response) => response.inquiryId === selected.id,
  );

  function inquiryStatus(inquiry: DemoInquiry): RequestStatus {
    const responses = vendorResponses.filter(
      (response) => response.inquiryId === inquiry.id,
    );
    if (!responses.length) return inquiry.status;
    if (responses.every((response) => response.status === "confirmed")) {
      return "confirmed";
    }
    if (
      responses.some(
        (response) =>
          response.status === "declined" || response.status === "replacement",
      )
    ) {
      return "needs_replacement";
    }
    if (responses.some((response) => response.status === "confirmed")) {
      return "partially_confirmed";
    }
    return "awaiting_vendors";
  }

  function updateVendorResponse(
    id: string,
    status: VendorResponseStatus,
  ) {
    setVendorResponses((current) =>
      current.map((response) =>
        response.id === id
          ? {
              ...response,
              status,
              respondBy:
                status === "confirmed"
                  ? "подтверждено оператором"
                  : status === "declined"
                    ? "исполнитель отказал"
                    : status === "replacement"
                      ? "оператор ищет замену"
                      : response.respondBy,
              provider:
                response.status === "replacement" && status === "confirmed"
                  ? "Демо-исполнитель на замену"
                  : response.provider,
            }
          : response,
      ),
    );
  }

  const selectedStatus = inquiryStatus(selected);
  const confirmedCount = selectedResponses.filter(
    (response) => response.status === "confirmed",
  ).length;
  const providerCount = new Set(demoServices.map((service) => service.provider)).size;
  const attentionCount = demoInquiries.filter((inquiry) => inquiryStatus(inquiry) === "needs_replacement").length;
  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#fff7ef] p-4 sm:p-6">
      <div className="mx-auto max-w-[1380px] overflow-hidden rounded-[28px] border border-orange-100 bg-white shadow-[0_24px_80px_rgba(102,51,28,.12)]">
        <header className="flex flex-col gap-4 border-b border-zinc-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#7a2e24] text-white">
              <LayoutDashboard size={19} />
            </span>
            <div>
              <h1 className="font-black">Центр владельца «Праздникс»</h1>
              <p className="text-xs text-zinc-400">Заказы, исполнители, сроки ответа и замены</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
              Не подключён к БД
            </span>
            <button
              className="secondary-button !px-4 !py-2.5"
              onClick={onBack}
            >
              Выйти
            </button>
          </div>
        </header>
        <div className="grid min-h-[680px] lg:grid-cols-[220px_1fr]">
          <aside className="border-b border-zinc-200 bg-[#fafafa] p-4 lg:border-b-0 lg:border-r">
            <nav className="space-y-1" aria-label="Разделы админки">
              <AdminNav
                active
                icon={<ClipboardList size={17} />}
                label="Заявки"
                count="3"
              />
              <AdminNav
                icon={<UsersRound size={17} />}
                label="Подрядчики"
                count={String(providerCount)}
              />
              <AdminNav
                icon={<PackageCheck size={17} />}
                label="Услуги"
                count={String(demoServices.length)}
              />
            </nav>
            <div className="mt-8 rounded-2xl border border-orange-100 bg-orange-50 p-4 text-xs leading-5 text-orange-950">
              <strong className="block">Автоматизация с контролем</strong>
              Система раздаёт позиции подрядчикам и напоминает о сроке. Владелец вмешивается при отказе, просрочке или споре.
            </div>
          </aside>
          <section className="min-w-0 p-4 sm:p-7">
            <div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Новых заявок", String(demoInquiries.length), "Сегодня и ближайшие события"],
                ["Нужны действия", String(attentionCount), "Отказы и поиск замены"],
                ["Исполнителей", String(providerCount), "Партнёры и кандидаты"],
                ["Ответ в срок", "2 часа", "После — напоминание оператору"],
              ].map(([label, value, hint]) => (
                <article key={label} className="rounded-[22px] border border-orange-100 bg-[#fffaf5] p-4">
                  <p className="text-[10px] font-black uppercase tracking-[.12em] text-zinc-400">{label}</p>
                  <p className="mt-2 text-2xl font-black text-[#7a2e24]">{value}</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">{hint}</p>
                </article>
              ))}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="eyebrow">Операции</span>
                <h2 className="mt-2 text-3xl font-black tracking-normal">
                  Входящие заявки
                </h2>
              </div>
              <button className="secondary-button">
                <Filter size={16} /> Фильтры
              </button>
            </div>
            <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
              <div className="overflow-hidden rounded-[22px] border border-zinc-200">
                <div className="hidden grid-cols-[1fr_150px_150px_52px] gap-4 border-b border-zinc-200 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-[.12em] text-zinc-400 sm:grid">
                  <span>Заявка</span>
                  <span>Дата события</span>
                  <span>Статус</span>
                  <span />
                </div>
                {demoInquiries.map((inquiry) => {
                  const meta = statusMeta[inquiryStatus(inquiry)];
                  const active = inquiry.id === selected.id;
                  return (
                    <button
                      key={inquiry.id}
                      className={`grid w-full gap-3 border-b border-zinc-100 px-5 py-4 text-left transition last:border-0 sm:grid-cols-[1fr_150px_150px_52px] sm:items-center ${
                        active ? "bg-orange-50/70" : "hover:bg-zinc-50"
                      }`}
                      onClick={() => setSelected(inquiry)}
                    >
                      <span>
                        <span className="block font-black">{inquiry.id}</span>
                        <span className="mt-1 block text-xs text-zinc-500">
                          {inquiry.event} · {inquiry.itemCount} услуги
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-zinc-700">
                        {inquiry.date}
                      </span>
                      <span
                        className={`w-fit rounded-full px-2.5 py-1.5 text-[10px] font-black ${meta.tone}`}
                      >
                        {meta.label}
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-200 bg-white">
                        <ArrowRight size={15} />
                      </span>
                    </button>
                  );
                })}
              </div>
              <aside className="rounded-[22px] bg-[#3f211c] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/50">
                    {selected.id}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-black ${statusMeta[selectedStatus].tone}`}
                  >
                    {statusMeta[selectedStatus].label}
                  </span>
                </div>
                <h3 className="mt-5 text-2xl font-black">{selected.event}</h3>
                <p className="mt-1 text-sm text-white/50">
                  {selected.customer}
                </p>
                <div className="mt-6 space-y-3 rounded-2xl bg-white/7 p-4">
                  <SummaryLine label="Дата" value={selected.date} dark />
                  <SummaryLine
                    label="Позиций"
                    value={String(selected.itemCount)}
                    dark
                  />
                  <SummaryLine
                    label="Расчёт от"
                    value={money.format(selected.total)}
                    dark
                    strong
                  />
                </div>
                <div className="mt-6">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[.13em] text-white/40">
                        Позиции подрядчиков
                      </p>
                      <p className="mt-1 text-xs text-white/55">
                        Подтверждено {confirmedCount} из {selectedResponses.length}
                      </p>
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-black">
                      SLA ответа: 2 часа
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {selectedResponses.map((response) => {
                      const responseMeta = vendorStatusMeta[response.status];
                      return (
                        <article
                          key={response.id}
                          className="rounded-2xl border border-white/10 bg-white/6 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-black leading-5">
                                {response.service}
                              </p>
                              <p className="mt-1 text-xs text-white/50">
                                {response.provider} · от {money.format(response.priceFrom)}
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-black ${responseMeta.tone}`}
                            >
                              {responseMeta.label}
                            </span>
                          </div>
                          <p className="mt-3 flex items-center gap-2 text-[11px] text-white/45">
                            <Clock3 size={12} /> {response.respondBy}
                          </p>
                          {response.status === "awaiting" && (
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#3f211c]"
                                onClick={() =>
                                  updateVendorResponse(response.id, "confirmed")
                                }
                              >
                                Подтвердить
                              </button>
                              <button
                                type="button"
                                className="rounded-xl bg-white/10 px-3 py-2 text-xs font-black text-white"
                                onClick={() =>
                                  updateVendorResponse(response.id, "declined")
                                }
                              >
                                Отметить отказ
                              </button>
                            </div>
                          )}
                          {response.status === "declined" && (
                            <button
                              type="button"
                              className="mt-3 w-full rounded-xl bg-rose-500 px-3 py-2 text-xs font-black text-white"
                              onClick={() =>
                                updateVendorResponse(response.id, "replacement")
                              }
                            >
                              Подобрать замену
                            </button>
                          )}
                          {response.status === "replacement" && (
                            <button
                              type="button"
                              className="mt-3 w-full rounded-xl bg-violet-400 px-3 py-2 text-xs font-black text-violet-950"
                              onClick={() =>
                                updateVendorResponse(response.id, "confirmed")
                              }
                            >
                              Назначить демо-исполнителя
                            </button>
                          )}
                          {response.status === "confirmed" && (
                            <p className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-300">
                              <Check size={13} /> Ответ зафиксирован
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-5 rounded-2xl border border-sky-300/15 bg-sky-300/8 p-4 text-xs leading-5 text-sky-100">
                  Клиент получит единое подтверждение только после согласования
                  всех позиций. До этого бронь не считается созданной.
                </div>
              </aside>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function SiteFooter({ onAdmin, onVendor }: { onAdmin: () => void; onVendor: () => void }) {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-black">
            <Sparkles size={18} className="text-indigo-600" /> Праздникс
            <span className="text-xs font-semibold text-zinc-400">
              рабочее название
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-500">
            Площадки, артисты, оформление, еда и специалисты Архангельска в одной заявке. Свободные даты и итоговые цены подтверждает исполнитель.
          </p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[.12em] text-zinc-400">
            Важно
          </p>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>Не является офертой</li>
            <li>Нет онлайн-оплаты</li>
            <li>Доступность не подтверждена</li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[.12em] text-zinc-400">
            Кабинеты
          </p>
          <button
            className="mt-3 text-sm font-bold text-indigo-600 hover:underline"
            onClick={onAdmin}
          >
            Центр владельца
          </button>
          <button className="mt-3 block text-sm font-bold text-orange-700 hover:underline" onClick={onVendor}>Кабинет исполнителя</button>
          <p className="mt-3 text-xs text-zinc-400">Архангельск · 2026</p>
        </div>
      </div>
    </footer>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="text-sm font-black" htmlFor={htmlFor}>
          {label}
        </label>
        {hint && (
          <span className="text-[10px] font-semibold text-zinc-400">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex h-[50px] items-center rounded-2xl border border-zinc-200 bg-white px-2 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50">
        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-xl text-zinc-500 hover:bg-zinc-100"
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Уменьшить: ${label}`}
        >
          <Minus size={16} />
        </button>
        <input
          id={id}
          className="min-w-0 flex-1 bg-transparent text-center font-black outline-none"
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(event) =>
            onChange(
              Math.min(max, Math.max(min, Number(event.target.value) || min)),
            )
          }
        />
        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-xl text-zinc-500 hover:bg-zinc-100"
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`Увеличить: ${label}`}
        >
          <Plus size={16} />
        </button>
      </div>
    </Field>
  );
}

function BuilderProgress({
  active,
  current,
  number,
  title,
}: {
  active: boolean;
  current: boolean;
  number: string;
  title: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-3 ${
        current
          ? "border-indigo-200 bg-indigo-50"
          : active
            ? "border-emerald-200 bg-emerald-50"
            : "border-zinc-200 bg-white"
      }`}
    >
      <span
        className={`grid h-8 w-8 place-items-center rounded-xl text-xs font-black ${
          current
            ? "bg-indigo-600 text-white"
            : active
              ? "bg-emerald-600 text-white"
              : "bg-zinc-100 text-zinc-400"
        }`}
      >
        {active && !current ? <Check size={15} /> : number}
      </span>
      <span className="text-sm font-black">{title}</span>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div className="max-w-3xl">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-500">{text}</p>
    </div>
  );
}

function TrustPoint({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-2">
      {icon}
      <span>{text}</span>
    </span>
  );
}

function MiniField({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/7 p-4">
      <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-white/45">
        {icon}
        {label}
      </span>
      <span className="mt-2 block text-sm font-black">{value}</span>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  color,
  width,
}: {
  label: string;
  value: string;
  color: string;
  width: string;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs">
        <span className="font-bold">{label}</span>
        <span className="text-zinc-500">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full rounded-full ${color}`} style={{ width }} />
      </div>
    </div>
  );
}

function StepCard({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <li className="rounded-[24px] border border-white/10 bg-white/5 p-5">
      <span className="text-sm font-black text-violet-300">{number}</span>
      <h3 className="mt-6 text-lg font-black">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
    </li>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      className={`shrink-0 rounded-full px-4 py-2 text-xs font-black transition ${
        active
          ? "bg-[#3f211c] text-white"
          : "border border-zinc-200 bg-white text-zinc-600 hover:border-indigo-200"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function SummaryLine({
  label,
  value,
  strong,
  dark,
}: {
  label: string;
  value: string;
  strong?: boolean;
  dark?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-1 ${dark ? "text-white/60" : "text-zinc-500"}`}
    >
      <span className="text-xs">{label}</span>
      <span
        className={`${strong ? "font-black" : "font-bold"} text-right text-sm ${dark ? "text-white" : "text-zinc-900"}`}
      >
        {value}
      </span>
    </div>
  );
}

function ChoiceButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rounded-xl border px-3 py-2.5 text-xs font-black ${
        active
          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
          : "border-zinc-200 text-zinc-500"
      }`}
      onClick={onClick}
      aria-pressed={active}
    >
      {children}
    </button>
  );
}

function AdminNav({
  active,
  icon,
  label,
  count,
}: {
  active?: boolean;
  icon: React.ReactNode;
  label: string;
  count: string;
}) {
  return (
    <button
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${
        active
          ? "bg-white text-indigo-700 shadow-sm"
          : "text-zinc-500 hover:bg-white"
      }`}
    >
      {icon}
      <span>{label}</span>
      <span className="ml-auto text-xs text-zinc-400">{count}</span>
    </button>
  );
}
