import type {
  CategoryId,
  DemoInquiry,
  EventDraft,
  Service,
} from "@/lib/marketplace-types";

export const categories: Array<{
  id: CategoryId;
  title: string;
  subtitle: string;
  glyph: string;
  tone: string;
}> = [
  {
    id: "venues",
    title: "Площадки",
    subtitle: "Студии, лофты, кафе",
    glyph: "⌂",
    tone: "from-sky-100 to-cyan-50 text-sky-700",
  },
  {
    id: "entertainment",
    title: "Развлечения",
    subtitle: "Аниматоры, шоу, ведущие",
    glyph: "✦",
    tone: "from-fuchsia-100 to-pink-50 text-fuchsia-700",
  },
  {
    id: "food",
    title: "Еда",
    subtitle: "Торты и кейтеринг",
    glyph: "◒",
    tone: "from-orange-100 to-amber-50 text-orange-700",
  },
  {
    id: "decor",
    title: "Оформление",
    subtitle: "Шары, декор, фотозоны",
    glyph: "◇",
    tone: "from-violet-100 to-purple-50 text-violet-700",
  },
  {
    id: "media",
    title: "Фото и техника",
    subtitle: "Съёмка, звук и свет",
    glyph: "◎",
    tone: "from-blue-100 to-indigo-50 text-blue-700",
  },
];

export const demoServices: Service[] = [
  {
    id: "demo-venue-1",
    title: "Светлая студия для праздника",
    provider: "Демо-площадка № 1",
    category: "venues",
    summary: "Зал для камерного детского праздника. Финальная вместимость и свободная дата уточняются.",
    priceFrom: 7000,
    duration: "3 часа",
    coverage: "Центр Архангельска",
    inclusions: ["аренда зала", "зона для чаепития", "базовая уборка"],
    accent: "from-cyan-400 via-blue-500 to-indigo-600",
    glyph: "⌂",
  },
  {
    id: "demo-entertainment-1",
    title: "Игровая программа с ведущим",
    provider: "Демо-команда № 2",
    category: "entertainment",
    summary: "Интерактивная программа без привязки к персонажу. Сценарий и реквизит согласуются после заявки.",
    priceFrom: 4500,
    duration: "1 час",
    coverage: "Выезд по городу",
    inclusions: ["ведущий", "игровой реквизит", "музыкальное сопровождение"],
    accent: "from-pink-400 via-fuchsia-500 to-violet-600",
    glyph: "✦",
  },
  {
    id: "demo-entertainment-2",
    title: "Научное мини-шоу",
    provider: "Демо-команда № 3",
    category: "entertainment",
    summary: "Сценическая программа для детей школьного возраста. Возрастные ограничения требуют согласования.",
    priceFrom: 6500,
    duration: "45 минут",
    coverage: "Архангельск",
    inclusions: ["ведущий", "демонстрационный реквизит", "подготовка площадки"],
    accent: "from-violet-400 via-purple-500 to-blue-600",
    glyph: "⚗",
  },
  {
    id: "demo-food-1",
    title: "Детский фуршет-конструктор",
    provider: "Демо-кейтеринг № 4",
    category: "food",
    summary: "Набор закусок формируется по числу гостей. Аллергены и итоговый состав проверяются отдельно.",
    priceFrom: 5500,
    duration: "до 10 гостей",
    coverage: "Доставка по городу",
    inclusions: ["закуски", "одноразовая сервировка", "доставка в базовой зоне"],
    accent: "from-amber-300 via-orange-400 to-rose-500",
    glyph: "◒",
  },
  {
    id: "demo-decor-1",
    title: "Акцентная фотозона",
    provider: "Демо-декор № 5",
    category: "decor",
    summary: "Компактная фотозона в выбранной палитре. Эскиз, размеры и монтаж согласуются до подтверждения.",
    priceFrom: 6000,
    duration: "аренда на день",
    coverage: "Архангельск и пригород",
    inclusions: ["фон", "декоративные элементы", "монтаж и демонтаж"],
    accent: "from-rose-300 via-pink-400 to-purple-500",
    glyph: "◇",
  },
  {
    id: "demo-media-1",
    title: "Репортажная фотосъёмка",
    provider: "Демо-фотограф № 6",
    category: "media",
    summary: "Живой репортаж с праздника. Портфолио и права на публикацию будут добавлены после подключения партнёра.",
    priceFrom: 5000,
    duration: "2 часа",
    coverage: "Выезд по городу",
    inclusions: ["съёмка", "базовая обработка", "онлайн-галерея"],
    accent: "from-slate-600 via-blue-600 to-indigo-700",
    glyph: "◎",
  },
];

export const defaultDraft: EventDraft = {
  eventType: "Детский день рождения",
  date: "",
  guests: 10,
  childAge: 7,
  budget: 25000,
  district: "Любой район",
  categories: ["venues", "entertainment", "food"],
};

export const demoInquiries: DemoInquiry[] = [
  {
    id: "DEMO-1042",
    createdAt: "Сегодня, 12:40",
    customer: "Тестовый клиент",
    event: "Детский день рождения",
    date: "24 октября",
    total: 17500,
    itemCount: 3,
    status: "awaiting_vendors",
  },
  {
    id: "DEMO-1041",
    createdAt: "Вчера, 18:15",
    customer: "Демо-заявка",
    event: "Семейный праздник",
    date: "2 ноября",
    total: 13000,
    itemCount: 2,
    status: "partially_confirmed",
  },
  {
    id: "DEMO-1040",
    createdAt: "19 октября, 16:05",
    customer: "Проверка сценария",
    event: "Детский день рождения",
    date: "31 октября",
    total: 22500,
    itemCount: 4,
    status: "needs_replacement",
  },
];
