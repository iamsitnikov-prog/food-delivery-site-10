// «Студия меню» (studio.resos.space/studio): наш проект, обработка фото блюд для меню и доставки. С 22.12.2026.
// Все ссылки и тексты о ней берём отсюда. Ссылки обычные, без nofollow и меток: это наш сайт.
// Решение Юрия 23.12.2026: рассказываем только про фото. Аналитику и расширение для Chrome
// (они на том же сайте, но ещё сырые) не упоминаем и ссылок на них не ставим.
export const STUDIO_URL = "https://studio.resos.space/studio";
export const STUDIO_NAME = "Студия меню";

export type StudioKind = "photo";

export type StudioCard = {
  icon: string;
  title: string;
  text: string;
  /** Мелкая строка под текстом: условия. */
  note: string;
  links: { href: string; label: string }[];
};

export const STUDIO: Record<StudioKind, StudioCard> = {
  photo: {
    icon: "Camera",
    title: "Обработка фото блюд в едином стиле",
    text: "«Студия меню» превращает обычный снимок с телефона в карточку для доставки: загружаете фото, выбираете фон и ракурс, скачиваете готовое. Одна карточка обычно готова за минуту, за раз можно загрузить до 100 фото.",
    note: "Первые 3 карточки бесплатно. Проверьте, что блюдо, состав и порция на фото такие же, как в заказе: этого требует модерация.",
    links: [{ href: STUDIO_URL, label: "обработать фото блюд" }],
  },
};

const PHOTO_POSTS = [
  "agregatory-dostavki-edy",
  "otkryt-sushi-dostavku",
  "skolko-stoit-otkryt-pitstseriyu",
  "oshibki-restoranov-na-agregatorah",
  "pochemu-net-zakazov-na-yandex-ede",
  "sayt-dlya-dostavki-edy",
];
// Только темы, где фото блюд по делу. Экономика, финансы, акции, штрафы, документы: карточки нет.
const PHOTO_TAGS = ["контент", "меню", "запуск", "продвижение", "раскрутка", "выдача"];

/** Показывать ли карточку «Студии меню» под статьёй. */
export const studioForPost = (slug: string, tag: string): StudioKind | undefined =>
  PHOTO_POSTS.includes(slug) || PHOTO_TAGS.includes(tag) ? "photo" : undefined;

const PHOTO_SERVICES = [
  "fotokontent-dlya-menyu",
  "sostavlenie-menyu",
  "moderatsiya-blyud",
  "podklyuchenie-k-yandex-ede",
  "nastroyka-vendora",
];
export const studioForService = (slug: string): StudioKind | undefined =>
  PHOTO_SERVICES.includes(slug) ? "photo" : undefined;
