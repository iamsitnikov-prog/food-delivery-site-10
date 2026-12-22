// «Ресторанная система» / RestaurantOS (studio.resos.space): наш проект, сервисы для ресторанов. С 22.12.2026.
// Все ссылки и тексты о нём берём отсюда: поменялась страница или статус сервиса, правим только этот файл.
// Ссылки обычные, без nofollow и меток: это наш сайт, пусть поисковики видят связь.
export const STUDIO_URL = "https://studio.resos.space/";
export const STUDIO_NAME = "Ресторанная система";

export type StudioKind = "photo" | "analytics" | "home";

export type StudioCard = {
  icon: string;
  title: string;
  text: string;
  /** Мелкая строка под текстом: статус и условия. */
  note: string;
  links: { href: string; label: string }[];
};

export const STUDIO: Record<StudioKind, StudioCard> = {
  photo: {
    icon: "Camera",
    title: "Обработка фото блюд в едином стиле",
    text: "«Студия меню» превращает обычный снимок с телефона в карточку для доставки: загружаете фото, выбираете фон и ракурс, скачиваете готовое. Одна карточка обычно готова за минуту, за раз можно загрузить до 100 фото.",
    note: "Первые 3 карточки бесплатно. Проверьте, что блюдо, состав и порция на фото такие же, как в заказе: этого требует модерация.",
    links: [{ href: `${STUDIO_URL}studio`, label: "обработать фото блюд" }],
  },
  analytics: {
    icon: "FileBarChart",
    title: "Аналитика ресторана в Яндекс Еде",
    text: "Расширение для Chrome считает, сколько остаётся с заказа после комиссии, рекламы и акций, показывает доходы и расходы по месяцам и подсказывает, какие блюда выгодно продвигать.",
    note: "Расширение ещё в разработке, но демо с примером отчётов уже открыто, регистрация не нужна.",
    links: [
      { href: `${STUDIO_URL}services/analytics/demo`, label: "открыть демо" },
      { href: `${STUDIO_URL}services/analytics`, label: "об аналитике" },
    ],
  },
  home: {
    icon: "Sparkles",
    title: "Сервисы для ресторана: фото, аналитика, меню",
    text: "Обработка фото блюд для меню и доставки уже работает. Аналитика прибыли в Яндекс Еде и выгрузка меню в Excel на подходе.",
    note: "Первые 3 карточки с фото бесплатно.",
    links: [
      { href: STUDIO_URL, label: "все сервисы" },
      { href: `${STUDIO_URL}studio`, label: "обработать фото блюд" },
    ],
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
const ANALYTICS_POSTS = [
  "biznes-plan-dostavki-edy",
  "menedzher-po-agregatoram",
  "kak-uvelichit-sredniy-chek",
  "telegram-bot-otchety-yandex-eda",
  "stoit-li-restoranu-vyhodit-na-agregator",
  "akty-i-otchety-yandex-eda-13-dney",
  "prodvizhenie-dostavki-na-yandex-ede",
];
const BY_TAG: Record<string, StudioKind> = {
  "контент": "photo",
  "меню": "photo",
  "запуск": "photo",
  "продвижение": "photo",
  "раскрутка": "photo",
  "выдача": "photo",
  "экономика": "analytics",
  "финансы": "analytics",
  "аналитика": "analytics",
  "акции": "analytics",
  "сети": "analytics",
};

/** Какой сервис показать под статьёй. Нет подходящего по теме (штрафы, документы, упаковка): блока нет. */
export const studioForPost = (slug: string, tag: string): StudioKind | undefined =>
  PHOTO_POSTS.includes(slug) ? "photo" : ANALYTICS_POSTS.includes(slug) ? "analytics" : BY_TAG[tag];

const BY_SERVICE: Record<string, StudioKind> = {
  "fotokontent-dlya-menyu": "photo",
  "sostavlenie-menyu": "photo",
  "moderatsiya-blyud": "photo",
  "podklyuchenie-k-yandex-ede": "photo",
  "nastroyka-vendora": "photo",
  "analitika-i-otchetnost": "analytics",
  "audit-kabineta": "analytics",
  "snizhenie-drr": "analytics",
  "nastroyka-aktsiy": "analytics",
  "zapusk-seti-restoranov": "analytics",
  "konsultatsiya-restoratora": "analytics",
  "proektnaya-rabota": "analytics",
};
export const studioForService = (slug: string): StudioKind | undefined => BY_SERVICE[slug];
