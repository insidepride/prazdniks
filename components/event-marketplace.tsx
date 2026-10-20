"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock3,
  Filter,
  Heart,
  LayoutDashboard,
  MapPin,
  Menu,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UsersRound,
  WandSparkles,
  X,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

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
  Service,
  VendorResponseStatus,
} from "@/lib/marketplace-types";

type Screen = "home" | "builder" | "catalog" | "cart" | "success" | "admin";

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

function formatEventDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "дата уточняется";
  }

  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "дата уточняется"
    : date.toLocaleDateString("ru-RU");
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
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [submittedId, setSubmittedId] = useState("");

  const cartServices = useMemo(
    () =>
      cart
        .map((id) => demoServices.find((service) => service.id === id))
        .filter(Boolean) as Service[],
    [cart],
  );
  const total = cartServices.reduce((sum, service) => sum + service.priceFrom, 0);
  const remaining = draft.budget - total;

  const filteredServices = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru-RU");
    return demoServices.filter((service) => {
      const matchesCategory =
        categoryFilter === "all" || service.category === categoryFilter;
      const matchesQuery =
        !normalized ||
        `${service.title} ${service.summary} ${service.provider}`
          .toLocaleLowerCase("ru-RU")
          .includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [categoryFilter, query]);

  function go(next: Screen) {
    setScreen(next);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startBuilder() {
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

  function showCatalog(category: CategoryId | "all" = "all") {
    setCategoryFilter(category);
    go("catalog");
  }

  return (
    <div className="min-h-screen bg-[#f7f7fb] text-[#141429]">
      <SiteHeader
        screen={screen}
        cartCount={cart.length}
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
          cart={cart}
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
        />
      )}
      {screen === "cart" && (
        <CartScreen
          services={cartServices}
          total={total}
          budget={draft.budget}
          remaining={remaining}
          draft={draft}
          onRemove={toggleCart}
          onBack={() => go("catalog")}
          onSubmitted={(id) => {
            setSubmittedId(id);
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
      {screen === "admin" && <AdminScreen onBack={() => go("home")} />}

      {screen !== "admin" && <SiteFooter onAdmin={() => go("admin")} />}
    </div>
  );
}

function SiteHeader({
  screen,
  cartCount,
  onNavigate,
  onStart,
  mobileMenu,
  setMobileMenu,
}: {
  screen: Screen;
  cartCount: number;
  onNavigate: (screen: Screen) => void;
  onStart: () => void;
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
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 text-white shadow-lg shadow-indigo-200 transition-transform group-hover:-rotate-3">
            <Sparkles size={19} />
          </span>
          <span className="text-left leading-none">
            <span className="block text-lg font-black tracking-[-0.035em]">
              Соберём
            </span>
            <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">
              демо-прототип
            </span>
          </span>
        </button>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Основная навигация"
        >
          <NavButton
            active={screen === "catalog"}
            onClick={() => onNavigate("catalog")}
          >
            Каталог
          </NavButton>
          <NavButton active={screen === "builder"} onClick={onStart}>
            Конструктор
          </NavButton>
          <NavButton
            active={screen === "admin"}
            onClick={() => onNavigate("admin")}
          >
            Демо-админка
          </NavButton>
        </nav>

        <div className="flex items-center gap-2">
          <button
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:border-indigo-200 hover:text-indigo-600"
            onClick={() => onNavigate("cart")}
            aria-label={`Корзина, позиций: ${cartCount}`}
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#7357ff] px-1 text-[10px] font-black text-white">
                {cartCount}
              </span>
            )}
          </button>
          <button
            className="hidden rounded-xl bg-[#17172b] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-600 sm:block"
            onClick={onStart}
          >
            Собрать событие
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
              onClick={() => onNavigate("catalog")}
            >
              Каталог
            </button>
            <button className="mobile-nav-link" onClick={onStart}>
              Конструктор
            </button>
            <button
              className="mobile-nav-link"
              onClick={() => onNavigate("admin")}
            >
              Демо-админка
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
  cart,
}: {
  onStart: () => void;
  onCatalog: (category?: CategoryId | "all") => void;
  onAdmin: () => void;
  onToggleCart: (id: string) => void;
  cart: string[];
}) {
  return (
    <main>
      <section className="relative overflow-hidden bg-white">
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
        <div className="mx-auto grid min-h-[650px] max-w-[1240px] items-center gap-12 px-5 py-16 lg:grid-cols-[1.04fr_.96fr] lg:px-8 lg:py-20">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50/80 px-3.5 py-2 text-xs font-bold text-violet-700">
              <MapPin size={14} /> Архангельск · первый пилотный город
            </div>
            <h1 className="max-w-[730px] text-[clamp(3.2rem,7vw,6.7rem)] font-black leading-[.89] tracking-[-0.065em] text-[#15152b]">
              Праздник
              <br />
              <span className="text-gradient">складывается</span>
              <br />
              из деталей
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-600">
              Выберите услуги независимых исполнителей, держите бюджет под
              контролем и отправьте одну заявку вместо десятка разрозненных
              переписок.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button className="primary-button" onClick={onStart}>
                Собрать событие <ArrowRight size={18} />
              </button>
              <button
                className="secondary-button"
                onClick={() => onCatalog("all")}
              >
                Посмотреть демо-каталог
              </button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-zinc-600">
              <TrustPoint
                icon={<ShieldCheck size={17} />}
                text="Без оплаты в прототипе"
              />
              <TrustPoint
                icon={<CircleAlert size={17} />}
                text="Доступность подтверждается вручную"
              />
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -inset-10 rounded-full bg-gradient-to-br from-violet-100 via-pink-100 to-sky-100 blur-3xl" />
            <div className="relative overflow-hidden rounded-[36px] border border-white/80 bg-[#17172b] p-5 text-white shadow-[0_35px_90px_rgba(48,40,105,.25)] sm:p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.13em] text-white/70">
                  Живой конструктор
                </span>
                <span className="flex items-center gap-1.5 text-xs text-white/60">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  локальное демо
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
              <div className="mt-6 rounded-[24px] bg-white p-5 text-[#17172b]">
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
            <div className="absolute -bottom-7 -left-5 hidden rotate-[-4deg] rounded-2xl border border-white bg-white px-4 py-3 shadow-xl sm:block">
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
      </section>

      <section className="border-y border-zinc-200/70 bg-[#f7f7fb] py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <SectionHeading
            eyebrow="Категории"
            title="Соберите нужное — без лишнего"
            text="Начните с одной услуги или сложите полноценную программу. В демо-каталоге нет реальных подрядчиков и неподтверждённых обещаний."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((category, index) => (
              <button
                key={category.id}
                onClick={() => onCatalog(category.id)}
                className="category-card group text-left"
              >
                <span
                  className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br text-2xl font-black ${category.tone}`}
                >
                  {category.glyph}
                </span>
                <span className="mt-8 block text-lg font-black tracking-[-.03em]">
                  {category.title}
                </span>
                <span className="mt-1 block text-sm leading-5 text-zinc-500">
                  {category.subtitle}
                </span>
                <span className="mt-6 flex items-center justify-between text-xs font-bold text-zinc-400">
                  0{index + 1}
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1 group-hover:text-indigo-600"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Демонстрационные предложения"
              title="Проверьте механику каталога"
              text="Цены показаны только для тестирования корзины. Реальные карточки появятся после проверки поставщиков, условий и прав на материалы."
            />
            <button
              className="secondary-button shrink-0"
              onClick={() => onCatalog("all")}
            >
              Весь каталог <ArrowRight size={17} />
            </button>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {demoServices.slice(0, 3).map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                inCart={cart.includes(service.id)}
                onToggle={() => onToggleCart(service.id)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#17172b] py-20 text-white">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <span className="eyebrow text-violet-300">Как это работает</span>
              <h2 className="mt-4 text-4xl font-black tracking-[-.045em] sm:text-5xl">
                Понятный путь до подтверждения
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/60">
                Прототип специально разделяет расчёт, отправку запроса и
                фактическое подтверждение — клиент всегда понимает статус.
              </p>
              <button
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#17172b] transition hover:bg-violet-100"
                onClick={onStart}
              >
                Попробовать сценарий <ArrowRight size={17} />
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
                text="Категория, состав услуги и цена «от» видны до добавления."
              />
              <StepCard
                number="03"
                title="Проверьте корзину"
                text="Сервис предупреждает о превышении бюджета и неопределённой доступности."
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

      <section className="bg-[#f7f7fb] py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="overflow-hidden rounded-[36px] bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 p-7 text-white shadow-[0_30px_80px_rgba(85,64,210,.2)] sm:p-12">
            <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
              <div>
                <span className="eyebrow text-white/65">Режим помощи</span>
                <h2 className="mt-4 max-w-3xl text-4xl font-black tracking-[-.045em] sm:text-5xl">
                  Не знаете, с чего начать? Составим черновик вместе.
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/75">
                  На старте подбор выполняется вручную. Это честнее, чем обещать
                  автоматический алгоритм до появления проверенных данных.
                </p>
              </div>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-black text-indigo-700 transition hover:-translate-y-0.5"
                onClick={onStart}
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
              Открыть демонстрационный экран оператора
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
    <main className="min-h-[calc(100vh-72px)] bg-[#f7f7fb] py-10 sm:py-14">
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
              <h1 className="mt-3 text-3xl font-black tracking-[-.04em] sm:text-5xl">
                Расскажите о событии
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Пока это только параметры подбора. Дата и услуги требуют
                отдельного подтверждения исполнителями.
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
              <h1 className="mt-3 text-3xl font-black tracking-[-.04em] sm:text-5xl">
                Выберите категории
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Можно изменить выбор позже. Каталог покажет демо-предложения, а
                корзина посчитает нижнюю границу стоимости.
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
}) {
  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#f7f7fb] pb-28">
      <section className="border-b border-zinc-200/70 bg-white py-12">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <span className="eyebrow">Демо-каталог</span>
          <div className="mt-3 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="text-4xl font-black tracking-[-.045em] sm:text-6xl">
                Выберите составляющие
              </h1>
              <p className="mt-4 max-w-2xl text-zinc-500">
                Все предложения демонстрационные. Цена «от» — нижняя граница
                расчёта, доступность не подтверждена.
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
              placeholder="Название услуги или описание"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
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
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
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

        {services.length ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                inCart={cart.includes(service.id)}
                onToggle={() => onToggleCart(service.id)}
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
        <div className="fixed bottom-4 left-1/2 z-30 w-[min(680px,calc(100%-24px))] -translate-x-1/2 rounded-[22px] border border-white/60 bg-[#17172b]/95 p-3 text-white shadow-[0_18px_60px_rgba(20,20,45,.35)] backdrop-blur-xl">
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
                  В корзине: {cart.length}
                </span>
                <span className="block font-black">
                  от {money.format(total)}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-[#17172b]">
              Проверить <ArrowRight size={16} />
            </span>
          </button>
        </div>
      )}
    </main>
  );
}

function ServiceCard({
  service,
  inCart,
  onToggle,
}: {
  service: Service;
  inCart: boolean;
  onToggle: () => void;
}) {
  const category = categories.find((item) => item.id === service.category);
  return (
    <article className="service-card">
      <div
        className={`relative h-48 overflow-hidden bg-gradient-to-br ${service.accent}`}
      >
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_35%),radial-gradient(circle_at_80%_70%,white_0,transparent_28%)]" />
        <span className="absolute left-5 top-5 rounded-full border border-white/30 bg-black/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em] text-white backdrop-blur">
          Демо
        </span>
        <button
          className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-zinc-700 transition hover:scale-105 hover:text-rose-500"
          aria-label="Добавить в избранное — функция в разработке"
        >
          <Heart size={17} />
        </button>
        <span className="absolute bottom-5 left-5 text-6xl font-black text-white/90">
          {service.glyph}
        </span>
        <span className="absolute bottom-5 right-5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
          {category?.title}
        </span>
      </div>
      <div className="p-5">
        <p className="text-[11px] font-bold uppercase tracking-[.12em] text-zinc-400">
          {service.provider}
        </p>
        <h2 className="mt-2 text-xl font-black tracking-[-.025em]">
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
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-zinc-100 pt-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[.12em] text-zinc-400">
              Стоимость от
            </span>
            <span className="mt-1 block text-xl font-black">
              {money.format(service.priceFrom)}
            </span>
          </div>
          <button
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-black transition ${
              inCart
                ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700"
                : "bg-[#17172b] text-white hover:bg-indigo-600"
            }`}
            onClick={onToggle}
          >
            {inCart ? (
              <>
                <Check size={16} /> Добавлено
              </>
            ) : (
              <>
                <Plus size={16} /> В корзину
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

function CartScreen({
  services,
  total,
  budget,
  remaining,
  draft,
  onRemove,
  onBack,
  onSubmitted,
}: {
  services: Service[];
  total: number;
  budget: number;
  remaining: number;
  draft: EventDraft;
  onRemove: (id: string) => void;
  onBack: () => void;
  onSubmitted: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [contactMode, setContactMode] = useState<"phone" | "vk">("phone");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!services.length || !name.trim() || !phone.trim() || !consent) return;
    onSubmitted(`DEMO-${Date.now().toString().slice(-6)}`);
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#f7f7fb] py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px] px-5 lg:px-8">
        <button
          className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-zinc-900"
          onClick={onBack}
        >
          <ArrowLeft size={17} /> Вернуться в каталог
        </button>
        <div className="grid gap-6 lg:grid-cols-[1fr_390px] lg:items-start">
          <section>
            <span className="eyebrow">Корзина события</span>
            <h1 className="mt-3 text-4xl font-black tracking-[-.045em] sm:text-5xl">
              Проверьте состав
            </h1>
            <p className="mt-4 max-w-2xl text-zinc-500">
              Это предварительный расчёт по минимальным ценам. Отправка формы
              создаст демо-заявку, но не бронь.
            </p>

            {!services.length ? (
              <div className="mt-8 rounded-[28px] border border-dashed border-zinc-300 bg-white p-10 text-center">
                <ShoppingBag className="mx-auto text-zinc-300" size={34} />
                <h2 className="mt-4 text-xl font-black">
                  Корзина пока пустая
                </h2>
                <p className="mt-2 text-sm text-zinc-500">
                  Добавьте хотя бы одну демо-услугу.
                </p>
                <button className="secondary-button mt-6" onClick={onBack}>
                  Открыть каталог
                </button>
              </div>
            ) : (
              <div className="mt-8 space-y-3">
                {services.map((service) => (
                  <article
                    key={service.id}
                    className="flex gap-4 rounded-[24px] border border-zinc-200 bg-white p-4 sm:items-center"
                  >
                    <span
                      className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl font-black text-white ${service.accent}`}
                    >
                      {service.glyph}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-black uppercase tracking-[.12em] text-violet-600">
                        Демо · требует подтверждения
                      </span>
                      <h2 className="mt-1 font-black leading-tight">
                        {service.title}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500">
                        {service.duration} · {service.coverage}
                      </p>
                    </div>
                    <div className="ml-auto flex flex-col items-end gap-2">
                      <span className="font-black">
                        от {money.format(service.priceFrom)}
                      </span>
                      <button
                        className="inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-rose-600"
                        onClick={() => onRemove(service.id)}
                      >
                        <Trash2 size={14} /> Удалить
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {services.length > 0 && (
              <div
                className={`mt-5 rounded-[22px] border p-4 ${
                  remaining >= 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                <div className="flex gap-3">
                  {remaining >= 0 ? (
                    <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                  ) : (
                    <CircleAlert size={20} className="mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="font-black">
                      {remaining >= 0
                        ? `В пределах ориентира остаётся ${money.format(remaining)}`
                        : `Минимальный расчёт выше бюджета на ${money.format(Math.abs(remaining))}`}
                    </p>
                    <p className="mt-1 text-sm opacity-75">
                      Бюджет: {money.format(budget)}. Итог изменится после
                      уточнения состава и условий.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <aside className="rounded-[30px] border border-zinc-200 bg-white p-6 shadow-[0_24px_65px_rgba(26,26,68,.08)] lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">Отправить запрос</h2>
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[.1em] text-violet-700">
                демо
              </span>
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
                label="Расчёт от"
                value={money.format(total)}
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
                hint="В демо данные никуда не отправляются"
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
                  запрос. В прототипе данные не сохраняются.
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
                Отправить демо-заявку <ArrowRight size={17} />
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
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#f7f7fb] px-5 py-12">
      <section className="w-full max-w-[720px] rounded-[36px] border border-zinc-200 bg-white p-7 text-center shadow-[0_30px_90px_rgba(25,25,65,.1)] sm:p-12">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-[28px] bg-emerald-50 text-emerald-600">
          <PackageCheck size={38} />
        </span>
        <span className="eyebrow mt-7">Запрос принят локально</span>
        <h1 className="mt-3 text-4xl font-black tracking-[-.045em] sm:text-5xl">
          Демо-заявка создана
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-zinc-500">
          В реальном MVP оператор увидит заявку, проверит доступность каждой
          услуги и обновит статус. Сейчас данные не отправлялись и не
          сохранялись.
        </p>
        <div className="mx-auto mt-7 max-w-md rounded-2xl bg-zinc-50 p-4 text-left">
          <SummaryLine label="Номер" value={id || "DEMO-LOCAL"} strong />
          <SummaryLine label="Статус" value="Получена · ждёт проверки" />
          <SummaryLine label="Бронь" value="Не создана" />
        </div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="primary-button" onClick={onHome}>
            На главную
          </button>
          <button className="secondary-button" onClick={onAdmin}>
            Посмотреть админку
          </button>
        </div>
      </section>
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
  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#f2f3f7] p-4 sm:p-6">
      <div className="mx-auto max-w-[1380px] overflow-hidden rounded-[28px] border border-zinc-200 bg-white shadow-[0_24px_80px_rgba(23,23,55,.1)]">
        <header className="flex flex-col gap-4 border-b border-zinc-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#17172b] text-white">
              <LayoutDashboard size={19} />
            </span>
            <div>
              <h1 className="font-black">Демо-центр заявок</h1>
              <p className="text-xs text-zinc-400">Локальные тестовые данные</p>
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
                count={String(demoServices.length)}
              />
              <AdminNav
                icon={<PackageCheck size={17} />}
                label="Услуги"
                count={String(demoServices.length)}
              />
            </nav>
            <div className="mt-8 rounded-2xl border border-violet-100 bg-violet-50 p-4 text-xs leading-5 text-violet-900">
              <strong className="block">Рабочая схема MVP</strong>
              Система раздаёт позиции подрядчикам, оператор подключается при
              отказе или просрочке ответа.
            </div>
          </aside>
          <section className="min-w-0 p-4 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="eyebrow">Операции</span>
                <h2 className="mt-2 text-3xl font-black tracking-[-.035em]">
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
                        active ? "bg-indigo-50/60" : "hover:bg-zinc-50"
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
              <aside className="rounded-[22px] bg-[#17172b] p-5 text-white">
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
                                className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#17172b]"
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

function SiteFooter({ onAdmin }: { onAdmin: () => void }) {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-black">
            <Sparkles size={18} className="text-indigo-600" /> Соберём
            <span className="text-xs font-semibold text-zinc-400">
              рабочее название
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-500">
            Прототип маркетплейса-конструктора событий. Реальные исполнители,
            цены, отзывы и гарантии пока не опубликованы.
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
            Прототип
          </p>
          <button
            className="mt-3 text-sm font-bold text-indigo-600 hover:underline"
            onClick={onAdmin}
          >
            Демо-экран оператора
          </button>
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
      <h2 className="mt-3 text-4xl font-black tracking-[-.045em] sm:text-5xl">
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
          ? "bg-[#17172b] text-white"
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
