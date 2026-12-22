export type PostBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string }
  | { type: "list"; items: string[] }
  | { type: "numbered"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  /** «Коротко»: главное из статьи в 3–4 строках, ставится перед первым h2. */
  | { type: "summary"; items: string[] }
  /** Схема шагов: карточки с номерами и стрелками между ними. */
  | { type: "steps"; title?: string; items: { title: string; text?: string }[] }
  /** Плашка с одной крупной цифрой и пояснением. */
  | { type: "stat"; value: string; text: string }
  /** Карточка нашего проекта «Ресторанная система» в середине статьи (тексты в data/studio.ts). */
  | { type: "studio"; kind: "photo" | "analytics" | "home" }
  | { type: "partner"; name: string; url: string; text: string; cta?: string; promo?: string }
  /** Предложение своей услуги внутри статьи: внутренняя ссылка, без «инструмента партнёра». */
  | { type: "offer"; title: string; text: string; url: string; cta: string; telegram?: boolean };

export type BlogPost = {
  slug: string;
  title: string;
  h1: string;
  lead: string;
  description: string;
  date: string;
  dateLabel: string;
  readTime: string;
  tag: string;
  isNew?: boolean;
  pinned?: boolean;
  toc: { id: string; label: string }[];
  blocks: PostBlock[];
  faq: { q: string; a: string }[];
};