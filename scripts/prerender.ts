import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { BLOG_POSTS as ALL_POSTS } from "../src/data/blog-posts";

import { SERVICE_PAGES, CITY_PAGES } from "../src/data/seo-pages";
import { PARTNERS, USEFUL_SITES, PARTNER_SECTIONS } from "../src/data/partners";
import { QUIZ_QUESTIONS } from "../src/data/quiz";
import { CALC_PAGES, VISIBLE_CALC_PAGES } from "../src/data/calculators";
import { CHECKLIST_PAGES } from "../src/data/checklists";
import { READ_CHANNELS } from "../src/data/channels";
import { LIVE_CASE_GROUPS, LIVE_CASES_COUNT, LIVE_CASES_PERIOD, HOME_LIVE_CASES } from "../src/data/live-cases";
import { QUIZZES } from "../src/data/quizzes";
import { MINI_QUIZZES } from "../src/data/mini-quizzes";
import { MINI_ABOUT } from "../src/data/mini-quiz-about";
import { PRICE_ROWS, PRICE_NOTE } from "../src/components/landing/PriceTable";

// Текст под мини тестом без ответов на вопросы (решение Юрия 17.10.2026).
const miniAboutHtml = (slug: string): string => {
  const a = MINI_ABOUT[slug];
  if (!a) return "";
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const terms = a.terms
    .map((s) => {
      const t = getTerm(s);
      return t ? `<li><a href="/slovar/${s}">${esc(clean(t.term))}</a></li>` : "";
    })
    .join("");
  return `<h2>О чём этот тест</h2>
<ul>${a.topics.map((x) => `<li>${esc(clean(cap(x)))}</li>`).join("")}</ul>
<h2>Кому пригодится</h2>
<p>${esc(clean(a.forWhom))}</p>
<h2>Почему это важно</h2>
${a.why.map((p) => `<p>${esc(clean(p))}</p>`).join("\n")}
<h2>Термины из словаря</h2>
<ul>${terms}</ul>`;
};
import { getCityCase, CITY_CASES } from "../src/data/city-cases";
import { getChecklistPage } from "../src/data/checklists";
import { GLOSSARY, GLOSSARY_LETTERS, getTerm } from "../src/data/glossary";
import { anchorId, buildToc } from "../src/lib/term-anchors";
import { PEOPLE } from "../src/data/team";
import { PEOPLE as TEAM_PEOPLE, COURSE as TEAM_COURSE } from "../src/data/team";
import { HOME_PLANS, HOME_PROMO, HOME_STATS, HOME_CASES, HOME_FAQ } from "../src/data/home";
import {
  getCta,
  getExpertIndex,
  getExpertNote,
  getMiniCalc,
} from "../src/data/term-sidebar";
import { termDescription, termTitle } from "../src/lib/term-seo";
import { STUDIO, STUDIO_NAME, STUDIO_URL } from "../src/data/studio";
import { getServiceResources } from "../src/data/service-resources";
import { AGGREGATORS, SCENARIOS, CONCLUSIONS } from "../src/data/comparison";
import {
  HOME_SERVICES,
  HOME_PLANS,
  HOME_STATS,
  HOME_CASES,
  HOME_FAQ,
  HOME_ADVANTAGES,
  HOME_SERVICE_LINKS,
} from "../src/data/home";
import { NAV, USEFUL_LINKS } from "../src/components/landing/nav-links";
import { ONE_OFF_SERVICES } from "../src/data/one-off";
import { PAY_PRODUCTS, SELLER_INN, SELLER_OGRNIP, formatRub } from "../src/data/payments";
import { OFFER_SECTIONS } from "../src/data/offer";

// Дата по Москве: статья выходит в 00:00 МСК своего дня, а не в 03:00 (UTC).
const todayISO = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const BLOG_POSTS = ALL_POSTS.filter((p) => !p.date || p.date <= todayISO());

const SITE = "https://agregatory.pro";
// Пишем в dist: Vite копирует public в dist ДО запуска пререндера,
// поэтому запись в public не попадала в сборку и сайт получал старые страницы.
// Если dist ещё нет (ручной запуск), падаем обратно на public.
const ROOT = path.resolve(process.cwd());

// Пишем в public, а не в dist.
//
// Почему: платформа деплоя собирает проект у себя, и хуки Vite там не всегда
// доходят до записи файлов. А вот содержимое public попадает в сборку всегда —
// это проверено: sitemap.xml из public доезжал до боевого сайта.
// Поэтому готовые страницы коммитятся в репозиторий вместе с кодом и
// гарантированно оказываются на сервере, независимо от того, как именно
// платформа запускает сборку.
//
// Vite копирует public в dist на старте сборки, так что локально всё сходится.
const OUT = process.env.PRERENDER_OUT_DIR || path.join(ROOT, "public");

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const clean = (s: string) => s.replace(/\u00a0/g, " ").trim();

/** Текст со ссылками [анкор](/адрес) — в экранированный HTML с <a href>. */
const rich = (s: string) =>
  esc(clean(s)).replace(
    /\[([^\]]+)\]\((\/[^)\s]*)\)/g,
    (_m, anchor: string, to: string) => `<a href="${to}">${anchor}</a>`,
  );

/** Та же разметка, но без ссылок — для description и микроразметки. */
const flat = (s: string) =>
  clean(s).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, "$1");

type Page = {
  route: string;
  /** Если страница — дубль, каноникал ведёт сюда. */
  canonical?: string;
  title: string;
  description: string;
  body: string;
  jsonLd?: unknown[];
  /** Служебная страница: не индексировать и не класть в карту сайта. */
  noindex?: boolean;
  /** Своя картинка для соцсетей и Яндекс Бизнеса (обложка статьи), иначе общая. */
  ogImage?: string;
};

const blocksToText = (blocks: any[]): string => {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "p":
        out.push(`<p>${esc(clean(b.text))}</p>`);
        break;
      case "h2":
      case "h3":
        out.push(`<${b.type}>${esc(clean(b.text))}</${b.type}>`);
        break;
      case "list":
      case "numbered": {
        const tag = b.type === "list" ? "ul" : "ol";
        out.push(`<${tag}>${b.items.map((i: string) => `<li>${esc(clean(i))}</li>`).join("")}</${tag}>`);
        break;
      }
      case "quote":
        out.push(`<blockquote>${esc(clean(b.text))}</blockquote>`);
        break;
      case "table": {
        const head = b.head.map((h: string) => `<th>${esc(clean(h))}</th>`).join("");
        const rows = b.rows
          .map((r: string[]) => `<tr>${r.map((c) => `<td>${esc(clean(c))}</td>`).join("")}</tr>`)
          .join("");
        out.push(`<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`);
        break;
      }
      case "summary":
        out.push(`<p><strong>Коротко</strong></p><ul>${b.items.map((i: string) => `<li>${esc(clean(i))}</li>`).join("")}</ul>`);
        break;
      case "steps":
        out.push(`${b.title ? `<p><strong>${esc(clean(b.title))}</strong></p>` : ""}<ol>${b.items.map((s: any) => `<li><strong>${esc(clean(s.title))}</strong>${s.text ? ` ${esc(clean(s.text))}` : ""}</li>`).join("")}</ol>`);
        break;
      case "stat":
        out.push(`<p><strong>${esc(clean(b.value))}</strong> ${esc(clean(b.text))}</p>`);
        break;
      case "offer":
        out.push(`<p><strong>${esc(clean(b.title))}</strong> ${esc(clean(b.text))} <a href="${esc(b.url.startsWith("/") ? SITE + b.url : b.url)}">${esc(clean(b.cta))}</a></p>`);
        break;
      case "studio": {
        const c = STUDIO[b.kind as keyof typeof STUDIO];
        out.push(`<p><strong>${esc(STUDIO_NAME)}. ${esc(c.title)}.</strong> ${esc(c.text)} ${esc(c.note)} ${c.links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(", ")}</p>`);
        break;
      }
      case "partner":
        out.push(`<p>${esc(clean(b.text))} <a href="${esc(b.url)}" rel="nofollow">${esc(clean(b.name))}</a></p>`);
        break;
      default:
        break;
    }
  }
  return out.join("\n");
};


const faqToText = (faq: { q: string; a: string }[] = []) =>
  faq.length
    ? `<h2>Частые вопросы</h2>${faq.map((f) => `<h3>${esc(clean(f.q))}</h3><p>${esc(clean(f.a))}</p>`).join("")}`
    : "";


// --- Навигация в готовом HTML ------------------------------------------------
// В #pp-static попадал только текст страницы, поэтому поисковик видел
// 2-3 ссылки и не понимал структуру сайта. Добавляем во все страницы ссылки
// шапки и подвала обычными <a href> — так связи между разделами видны сразу,
// до загрузки скриптов.

/** Ссылки шапки: разделы и «полезное». Якоря главной ведут на неё абсолютно. */
const headerLinks = () => {
  const items = [
    ...NAV.map((n) => ({
      href: n.href.startsWith("#") ? `/${n.href}` : n.href,
      label: n.label,
    })),
    ...USEFUL_LINKS.map((l) => ({ href: l.href, label: l.label })),
  ];
  return `<nav aria-label="Основные разделы"><p><a href="/">главная</a> · ${items
    .map((i) => `<a href="${i.href}">${esc(i.label)}</a>`)
    .join(" · ")}</p></nav>`;
};

/** Ссылки подвала: услуги, города, разделы и политика. */
const footerLinks = () => {
  const services = SERVICE_PAGES.map(
    (sp) => `<li><a href="/uslugi/${sp.slug}">${esc(clean(sp.navLabel))}</a></li>`,
  ).join("");
  const cities = CITY_PAGES.map(
    (c) => `<li><a href="/goroda/${c.slug}">${esc(clean(c.navLabel))}</a></li>`,
  ).join("");
  const useful = USEFUL_LINKS.map(
    (l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`,
  ).join("");
  return `<nav aria-label="Карта сайта">
<h2>Услуги</h2><ul>${services}</ul>
<h2>Города</h2><ul>${cities}</ul>
<h2>Разделы сайта</h2><ul><li><a href="/">продвижение на Яндекс Еде</a></li>${useful}<li><a href="/uslugi">все услуги</a></li><li><a href="/goroda">все города</a></li><li><a href="/blog">блог</a></li><li><a href="/partnery">партнёры</a></li><li><a href="/privacy">политика конфиденциальности</a></li><li><a href="${STUDIO_URL}">Студия меню: обработка фото блюд</a></li></ul>
<p>agregatory.pro · Телефон: <a href="tel:+79250068648">+7 925 006-86-48</a></p>
</nav>`;
};

const pages: Page[] = [];

// Услуги с фиксированной ценой и онлайн оплатой: разметка Service + Offer,
// чтобы цена могла показываться в выдаче. Цены те же, что на странице оплаты.
const PAY_BY_SLUG: Record<string, string> = {
  "audit-kabineta": "audit",
  "konsultatsiya-restoratora": "konsultaciya",
  "sostavlenie-menyu": "menyu",
  "fotokontent-dlya-menyu": "foto-paket",
  "obuchenie-personala": "kurs-komandy",
};
const serviceOfferLd = (p: { slug: string; kind: string; h1: string; description: string }) => {
  const prod = p.kind === "service" ? PAY_PRODUCTS.find((x) => x.code === PAY_BY_SLUG[p.slug]) : undefined;
  const url = `${SITE}/uslugi/${p.slug}`;
  if (!prod) return [];
  const offer = { name: prod.title, price: String(prod.price), url: `${SITE}/oplata?usluga=${prod.code}` };
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${url}#service`,
      name: clean(p.h1),
      description: clean(p.description),
      url,
      serviceType: offer.name,
      areaServed: [
        { "@type": "Country", name: "Россия" },
        { "@type": "Country", name: "Казахстан" },
        { "@type": "Country", name: "Беларусь" },
        { "@type": "Country", name: "Узбекистан" },
        { "@type": "Country", name: "Армения" },
      ],
      provider: { "@type": "Organization", name: "agregatory.pro", url: `${SITE}/`, telephone: "+7-925-006-86-48" },
      offers: {
        "@type": "Offer",
        price: offer.price,
        priceCurrency: "RUB",
        availability: "https://schema.org/InStock",
        url: offer.url,
        seller: { "@type": "Organization", name: `ИП Ситников Юрий Сергеевич`, taxID: SELLER_INN },
      },
    },
  ];
};

// Обложки статей: public/og/blog/<slug>.jpg, рисуются scripts/blog-covers.
const blogCover = (slug: string) =>
  fs.existsSync(path.join(process.cwd(), "public", "og", "blog", `${slug}.jpg`))
    ? `${SITE}/og/blog/${slug}.jpg`
    : undefined;

for (const p of BLOG_POSTS) {
  const cover = blogCover(p.slug);
  pages.push({
    route: `/blog/${p.slug}`,
    title: p.title,
    description: p.description,
    ogImage: cover,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: clean(p.h1),
        description: clean(p.description),
        ...(cover ? { image: cover } : {}),
        datePublished: p.date,
        dateModified: p.date,
        author: { "@type": "Organization", name: "agregatory.pro", url: SITE },
        publisher: {
          "@type": "Organization",
          name: "agregatory.pro",
          logo: { "@type": "ImageObject", url: `${SITE}/apple-touch-icon.png?v=3` },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE}/blog/${p.slug}` },
        inLanguage: "ru-RU",
      },
      ...(p.faq?.length
        ? [
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: p.faq.map((f) => ({
                "@type": "Question",
                name: clean(f.q),
                acceptedAnswer: { "@type": "Answer", text: clean(f.a) },
              })),
            },
          ]
        : []),
    ],
    body: `<article><h1>${esc(clean(p.h1))}</h1><p>${esc(clean(p.lead))}</p>
<p>Рубрика: ${esc(clean(p.tag))}. Время чтения: ${esc(p.readTime)}.</p>
${blocksToText(p.blocks)}
${faqToText(p.faq)}
<h2>Пишем о доставке каждый день</h2>
${READ_CHANNELS.map((c) => `<p><a href="${c.href}" rel="noopener">${esc(clean(c.label))}</a> — ${esc(clean(c.short))}</p>`).join("")}
<p><a href="${SITE}/blog">Все статьи блога</a> · <a href="${SITE}/slovar">Глоссарий доставки</a> · <a href="${SITE}/sravnenie-agregatorov">Сравнение агрегаторов</a> · <a href="${SITE}/kalkulyatory">Калькуляторы</a></p></article>`,
  });
}

for (const p of [...SERVICE_PAGES, ...CITY_PAGES]) {
  const prefix = p.kind === "service" ? "/uslugi" : "/goroda";
  const blocks = p.blocks.map((b) => `<h2>${esc(clean(b.h))}</h2><p>${esc(clean(b.p))}</p>`).join("");
  const bullets = p.bullets?.length
    ? `<ul>${p.bullets.map((b) => `<li>${esc(clean(b))}</li>`).join("")}</ul>`
    : "";
  const cCase = p.kind === "city" ? getCityCase(p.slug) : undefined;
  const cl = cCase ? getChecklistPage(cCase.checklist) : undefined;
  const caseChecklist = cl
    ? `<p>Сделайте то же самое у себя: <a href="/chek-listy/${cl.slug}">чек-лист «${esc(clean(cl.navLabel))}»</a> — ${esc(clean(cl.lead))}</p>`
    : "";
  const caseHtml = cCase
    ? `<h2>Наш кейс в ${esc(clean(cCase.cityIn))}</h2>
<p><b>${esc(clean(cCase.place))}</b> — ${esc(clean(cCase.kind))}, ${esc(clean(cCase.period))}.</p>
<p>${esc(clean(cCase.problem))}</p>
<h3>Что сделали</h3><ul>${cCase.actions.map((a) => `<li>${esc(clean(a))}</li>`).join("")}</ul>
<h3>Результат</h3><ul>${cCase.metrics
        .map(
          (m) =>
            `<li>${esc(clean(m.label))}: ${esc(clean(m.value))}${m.note ? ` (${esc(clean(m.note))})` : ""}</li>`,
        )
        .join("")}</ul>
<p>${esc(clean(cCase.result))}</p>${caseChecklist}`
    : "";

  pages.push({
    route: `${prefix}/${p.slug}`,
    title: p.title,
    description: p.description,
    jsonLd: [
      ...serviceOfferLd(p),
      ...(p.faq?.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: p.faq.map((f) => ({
              "@type": "Question",
              name: clean(f.q),
              acceptedAnswer: { "@type": "Answer", text: clean(f.a) },
            })),
          },
        ]
      : []),
    ],
    body: `<article><h1>${esc(clean(p.h1))}</h1><p>${esc(clean(p.lead))}</p>
${p.when?.length ? `<h2>Когда это нужно</h2><ul>${p.when.map((w) => `<li><b>${esc(clean(w.t))}.</b> ${esc(clean(w.d))}</li>`).join("")}</ul>` : ""}
${blocks}${p.result ? `<p><b>${esc(clean(p.result.value))} — ${esc(clean(p.result.label))}.</b> ${esc(clean(p.result.text))}</p>` : ""}${caseHtml}${bullets}
${p.steps?.length ? `<h2>Как проходит работа</h2><ol>${p.steps.map((st) => `<li><b>${esc(clean(st.t))}.</b> ${esc(clean(st.d))}</li>`).join("")}</ol>` : ""}
${p.needFromYou?.length ? `<h2>Что нужно от вас</h2><ul>${p.needFromYou.map((n) => `<li>${esc(clean(n))}</li>`).join("")}</ul>` : ""}
${p.price ? `<h2>Сколько стоит</h2><p><b>${esc(clean(p.price.value))}.</b> ${esc(clean(p.price.text))}</p>` : ""}
${faqToText(p.faq)}
<h2>Полезное по теме</h2>
<ul>${getServiceResources(p.slug, p.kind)
      .map(
        (r) =>
          `<li><a href="${r.to}">${esc(clean(r.label))}</a> — ${esc(clean(r.note))}</li>`,
      )
      .join("")}</ul>
<p>Телефон: +7 925 006-86-48</p></article>`,
  });
}

pages.push({
  route: "/blog",
  title: "Блог о работе ресторана с агрегаторами доставки — agregatory.pro",
  description:
    "Разборы для рестораторов: продвижение, экономика, правила сервисов и практика работы с Яндекс Едой и Деливери.",
  body: `<h1>Разборы для рестораторов</h1>
<p>Подробные материалы о работе с агрегаторами доставки: на основе официальной справки сервиса и нашей практики с ресторанами по всей России.</p>
<ul>${BLOG_POSTS.map(
    (p) => `<li><a href="${SITE}/blog/${p.slug}">${esc(clean(p.h1))}</a> — ${esc(clean(p.description))}</li>`,
  ).join("")}</ul>`,
});

pages.push({
  route: "/uslugi",
  title: "Услуги по продвижению ресторанов на агрегаторах — agregatory.pro",
  description:
    "Подключение и ведение ресторанов в Яндекс Еде и Деливери: настройка вендора, меню и фото, акции, ДРР, рейтинг, штрафы. Работаем по всей России.",
  body: `<h1>Услуги по продвижению ресторанов на агрегаторах</h1>
<p>Продвижение ресторанов на агрегаторах доставки под ключ: подключаем заведения к Яндекс Еде и Деливери, настраиваем кабинет, меню и фото, запускаем акции и рекламу, держим рейтинг и снижаем ДРР, обучаем команду. Мы не сотрудники Яндекса и работаем на стороне ресторана, по всей России и в СНГ.</p>
<h2>Что входит в продвижение ресторана на агрегаторах</h2>
<ul><li>подключение и прохождение проверки сервиса</li><li>настройка вендора: меню, время приготовления, график, зоны доставки, стоп-листы</li><li>фото и описания блюд, которые проходят модерацию и продают</li><li>акции, реклама и недельный бюджет на продвижение с контролем ДРР</li><li>рейтинг, отзывы, отмены и оспаривание штрафов</li><li>обучение кухни и менеджеров, поддержка в рабочих чатах 24/7</li></ul>
<h2>Сколько стоит</h2>
<table><thead><tr><th>Что</th><th>Для кого</th><th>Цена</th></tr></thead><tbody>${PRICE_ROWS.map(
    (r) => `<tr><td>${esc(r.name)}</td><td>${esc(clean(r.kind))}</td><td>${esc(r.price)} ${esc(r.period)}</td></tr>`,
  ).join("")}</tbody></table>
<p>${esc(PRICE_NOTE)}</p>
<h2>Направления работы</h2>
<ul>${SERVICE_PAGES.map(
    (p) => `<li><a href="${SITE}/uslugi/${p.slug}">${esc(clean(p.h1))}</a> — ${esc(clean(p.description))}</li>`,
  ).join("")}</ul>`,
});

pages.push({
  route: "/goroda",
  title: "Продвижение ресторанов по городам России и СНГ — agregatory.pro",
  description: "Работаем с ресторанами по всей России, а также в Казахстане, Беларуси, Узбекистане и Армении, где работает Яндекс Еда.",
  body: `<h1>Города</h1>
<ul>${CITY_PAGES.map(
    (p) => `<li><a href="${SITE}/goroda/${p.slug}">${esc(clean(p.h1))}</a> — ${esc(clean(p.description))}</li>`,
  ).join("")}</ul>`,
});

pages.push({
  route: "/test",
  canonical: "/testy/audit",
  title: "Тест: проверьте свой проект на агрегаторе | agregatory.pro",
  description:
    "20 вопросов о работе ресторана на агрегаторах: рейтинг, ДРР, экономика, контент и отчётность. В конце — оценка проекта.",
  body: `<h1>Проверьте свой проект за 3 минуты</h1>
<p>${QUIZ_QUESTIONS.length} вопросов о работе вашего заведения на агрегаторе: рейтинг, экономика, контент, настройки и команда. В конце — оценка проекта и точки роста, с которых стоит начать.</p>
<h2>О чём спрашиваем</h2>
<ul>${QUIZ_QUESTIONS.map((q) => `<li>${esc(clean(q.question))}${q.note ? ` ${esc(clean(q.note))}` : ""}</li>`).join(
    "",
  )}</ul>
<p>После теста предлагаем бесплатный разбор проекта: смотрим карточку глазами гостя, сравниваем с конкурентами в районе и показываем точки роста.</p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/testy",
  title: "Тесты для ресторанов на агрегаторах доставки | agregatory.pro",
  description:
    "Бесплатные тесты: экспресс-аудит заведения, знание кабинета Яндекс Еды, экономика доставки, качество и рейтинг, требования 289-ФЗ. С разбором ответов.",
  body: `<h1>Тесты о работе с агрегаторами</h1>
<p>Проверьте своё заведение или собственные знания. Все тесты бесплатны, регистрация не нужна.</p>
<h2>Мини тесты</h2>
<ul>${MINI_QUIZZES.map(
    (q) =>
      `<li><a href="/testy/mini/${q.slug}">${esc(clean(q.navLabel))}</a> — ${esc(clean(q.lead))}</li>`,
  ).join("")}</ul>
<ul>${QUIZZES.map(
    (q) =>
      `<li><a href="/testy/${q.slug}">${esc(clean(q.navLabel))}</a> — ${esc(clean(q.lead))}</li>`,
  ).join("")}</ul>
<p>Телефон: +7 925 006-86-48</p>`,
});

for (const q of MINI_QUIZZES) {
  pages.push({
    route: `/testy/mini/${q.slug}`,
    title: q.title,
    description: q.description,
    body: `<h1>${esc(clean(q.h1))}</h1>
<p>${esc(clean(q.intro))}</p>
<p>Вопросов: ${q.questions.length}. Время прохождения: ${esc(clean(q.minutes))}.</p>
${miniAboutHtml(q.slug)}
<h2>Источники</h2>
<ul>${q.sources.map((s) => `<li><a href="${s.url}">${esc(clean(s.title))}</a></li>`).join("")}</ul>
<p><a href="/testy">Все тесты</a></p>`,
  });
}

for (const q of QUIZZES) {
  pages.push({
    route: `/testy/${q.slug}`,
    title: q.title,
    description: q.description,
    body: `<h1>${esc(clean(q.h1))}</h1>
<p>${esc(clean(q.intro))}</p>
<p>Вопросов: ${q.questions.length}. Время прохождения: ${esc(clean(q.minutes))}.</p>
<h2>О чём спрашиваем</h2>
<ul>${q.questions
      .map((x) => `<li>${esc(clean(x.question))}${x.note ? ` ${esc(clean(x.note))}` : ""}</li>`)
      .join("")}</ul>
<p><a href="/testy">Все тесты</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
  });
}

pages.push({
  route: "/kalkulyatory",
  title: "Калькуляторы экономики доставки | agregatory.pro",
  description:
    "Калькуляторы доставки: рентабельность заказа, ДРР, порог по НДС, окупаемость канала и сравнение моделей доставки. Расчёт на ваших цифрах, бесплатно.",
  body: `<h1>Калькуляторы и сравнения для доставки</h1>
<p>Введите свои цифры один раз — увидите рентабельность заказа, ДРР, окупаемость канала и порог по НДС. Отдельно можно сравнить модели доставки. Здесь же сравнения агрегаторов и конструкторов доставки. Бесплатно, без регистрации.</p>
<ul>${VISIBLE_CALC_PAGES.map(
    (c) =>
      `<li><a href="/kalkulyatory/${c.slug}">${esc(clean(c.navLabel))}</a> — ${esc(clean(c.lead))}</li>`,
  ).join("")}</ul>
<h2>Сравнения сервисов</h2>
<ul><li><a href="/kalkulyatory/konstruktory-dostavki">Конструкторы доставки</a> — Sellkit, STARTER, Смартомато и ФудПикассо: стоимость и окупаемость своего канала</li><li><a href="/sravnenie-agregatorov">Сравнение агрегаторов</a> — Яндекс Еда, Купер и Чиббис: комиссии, охват и прибыль</li></ul>
<p>Телефон: +7 925 006-86-48</p>`,
});

for (const c of CALC_PAGES) {
  pages.push({
    route: `/kalkulyatory/${c.slug}`,
    title: c.title,
    description: c.description,
    body: `<h1>${esc(clean(c.h1))}</h1>
<p>${esc(clean(c.lead))}</p>
${c.intro.map((t) => `<p>${esc(clean(t))}</p>`).join("")}
<h2>Частые вопросы</h2>
${c.faq.map((f) => `<h3>${esc(clean(f.q))}</h3><p>${esc(clean(f.a))}</p>`).join("")}
<h2>Другие калькуляторы</h2>
<ul><li><a href="/kalkulyatory">Все калькуляторы</a></li>${VISIBLE_CALC_PAGES.filter(
      (o) => o.slug !== c.slug,
    )
      .map((o) => `<li><a href="/kalkulyatory/${o.slug}">${esc(clean(o.navLabel))}</a></li>`)
      .join("")}</ul>
<p>Телефон: +7 925 006-86-48</p>`,
  });
}

pages.push({
  route: "/razbor-otchetov",
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "Как проверить отчёт агрегатора",
      inLanguage: "ru-RU",
      url: `${SITE}/razbor-otchetov`,
      step: [
        {
          "@type": "HowToStep",
          name: "Скачать отчёт из кабинета",
          text: "Выгрузите из личного кабинета сервиса отчёт о платёжных поручениях или отчёт об исполнении поручения без изменений, не пересохраняя файл.",
        },
        {
          "@type": "HowToStep",
          name: "Посчитать реальные удержания",
          text: "Просуммируйте все удержания: вознаграждение за услуги, маркетинговые услуги, абонентскую плату, буст и удержания по оферте. Разделите на валовой оборот и получите фактическую нагрузку.",
        },
        {
          "@type": "HowToStep",
          name: "Сверить с поступлениями",
          text: "Сумма всех строк отчёта должна совпасть с суммой платёжных поручений до копейки.",
        },
        {
          "@type": "HowToStep",
          name: "Проверить сальдо",
          text: "Входящее сальдо плюс подлежит к перечислению минус фактически перечислено должно дать исходящее сальдо на конец периода.",
        },
      ],
    },
  ],
  title:
    "Разбор отчётов агрегаторов доставки | agregatory.pro",
  description:
    "Как читать отчёты сервиса доставки. Загрузите файл — покажем фактическую нагрузку на оборот. Файл не покидает браузер.",
  body: `<h1>Разбор отчётов агрегаторов</h1>
<p>Загрузите отчёт из личного кабинета сервиса — покажем фактическую нагрузку на оборот, состав удержаний и позиции, по которым стоит уточнить основание. Файл не уходит на сервер: весь разбор происходит в браузере на вашем устройстве. Мы не храним загруженные документы и не видим их содержимое. Если файла нет под рукой, на странице есть демонстрационный пример на обезличенных данных.</p>
<h2>Отчёт по платёжным поручениям</h2>
<p>Приходит еженедельно. Одна строка — одна операция, поэтому у одного заказа строк бывает четыре и больше. Колонка «Оплата по заказу» показывает платёж гостя. Ниже идут удержания: «Стоимость услуг за заказ» — вознаграждение сервиса по договору, «Маркетинговые услуги Продвижение» — платное продвижение, «Стоимость услуги Подписка Стандарт/Бизнес» — переменная часть абонентской платы, «Стоимость услуги Буст» — повышение позиции в выдаче.</p>
<p>Главная проверка: сложите все суммы транзакций и сравните с суммой уникальных платёжных поручений из колонок «Платежное поручение» и «Сумма п/п». В исправном отчёте разница равна нулю до копейки.</p>
<p>Пример для наглядности: при обороте 448 754 рубля по 251 заказу на счёт пришло 254 124 рубля. Вознаграждение за услуги составило 127 715 рублей, маркетинговые услуги — 56 221 рубль, абонентская плата — 8 975 рублей. Итоговая нагрузка на оборот — 43,4 процента при ставке 28,5 процента по договору. Цифры взяты из одного отчёта и приведены как иллюстрация: у каждого партнёра свой набор подключённых услуг и своя итоговая нагрузка.</p>
<h2>Отчёт об исполнении поручения</h2>
<p>Единственный документ, который ресторан подписывает. Раздел 3 содержит движение денег: входящее сальдо на начало периода, итого сумма подлежащая перечислению, подлежит удержанию, подлежит к перечислению, фактически перечислено и исходящее сальдо на конец периода.</p>
<p>Частый вопрос: строки «Подлежит к перечислению» и «Фактически перечислено» обычно не совпадают. Это не недоплата — так устроена механика расчётов: разница формирует исходящее сальдо и приходит в следующем периоде. Проверяется формулой: входящее сальдо плюс подлежит к перечислению минус фактически перечислено равно исходящему сальдо.</p>
<p>Вторая проверка: итого поступлений минус удержания должно равняться строке «Подлежит к перечислению». Третья: строка 3.1 «Стоимость услуг Яндекс.Еда» обязана совпадать с суммой актов, перечисленных выше в этом же документе. Подписывая отчёт, вы соглашаетесь со всеми удержаниями — после истечения срока из договора претензии не принимаются.</p>
<h2>Информационный отчёт по заказам за месяц</h2>
<p>Сводка за месяц, одна строка — один заказ. Колонка «Процент стоимости услуг» указана без НДС, а удерживают с НДС, поэтому фактическое списание всегда больше. При ставке 15 процентов от заказа на 3 830 рублей комиссия без НДС составила бы 574,50 рубля, а списывается 700,89 рубля.</p>
<p>Важная особенность: итоговые суммы в шапке файла сделаны формулами. Пока Excel их не пересчитает, вы видите нули и можете решить, что отчёт пустой. Настоящие цифры лежат в строках заказов ниже.</p>
<h2>Расшифровка к отчёту</h2>
<p>Пятьдесят колонок и три листа: сама расшифровка, CPA-продвижение и штрафы. У обычного ресторана большинство колонок заполнены нулями — они нужны для программ, в которых вы не участвуете. Смотреть стоит на размер стоимости услуг, вознаграждение за услуги CPA-маркетинга, удержания по оферте пункт 14.7 и лист со штрафами.</p>
<p>Удержания по пункту 14.7 оферты — это компенсация гостю за отсутствующую позицию или недовложение за счёт партнёра. Основание можно запросить через поддержку: если вина партнёра не подтверждается, удержание снимают, и в следующем отчёте появляется строка возврата.</p>
<h2>Почему фактическая нагрузка выше ставки в договоре</h2>
<p>Вознаграждение за услуги — только одна из строк удержаний. Рядом идут маркетинговые услуги, абонентская плата за тариф, буст, CPA-маркетинг, компенсации гостям и удержания по офертам. Это отдельные услуги по разным основаниям, и большинство из них партнёр подключает добровольно. Но с точки зрения расчётного счёта разницы нет: все они уменьшают поступления, поэтому итоговую нагрузку полезно знать.</p>
<p><a href="/kalkulyatory/rentabelnost-zakaza">Калькулятор рентабельности</a> · <a href="/sravnenie-agregatorov">Сравнение игроков</a> · <a href="/slovar">Глоссарий доставки</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/slovar",
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "DefinedTermSet",
      name: "Глоссарий доставки",
      inLanguage: "ru-RU",
      url: `${SITE}/slovar`,
      hasDefinedTerm: GLOSSARY.map((g) => ({
        "@type": "DefinedTerm",
        "@id": `${SITE}/slovar#${g.slug}`,
        name: clean(g.term),
        description: clean(g.short),
        inDefinedTermSet: `${SITE}/slovar`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: GLOSSARY.map((g) => ({
        "@type": "Question",
        name: `Что такое ${clean(g.term)}?`,
        acceptedAnswer: { "@type": "Answer", text: clean(g.full) },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Термины доставки",
      numberOfItems: GLOSSARY.length,
      itemListElement: GLOSSARY.map((g, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: clean(g.term),
        url: `${SITE}/slovar/${g.slug}`,
      })),
    },
  ],
  title: "Глоссарий доставки: 147 терминов простыми словами",
  description: `ДРР, ROMI, GMV, юнит-экономика, фудкост, SLA — ${GLOSSARY.length} терминов доставки простым языком с формулами, примерами и навигацией по буквам.`,
  body: `<h1>Глоссарий доставки</h1>
<p>${GLOSSARY.length} понятий из кабинета сервиса, отчётов и разговоров с менеджерами — простым языком, с формулами, примерами и связями между терминами. Термины сгруппированы по темам: маркетинг и воронка, юнит-экономика, финансы и отчётность, операционка, свой канал и CRM.</p>
<p>Навигация по буквам: ${GLOSSARY_LETTERS.map((l) => `<a href="/slovar#letter-${encodeURIComponent(l)}">${esc(l)}</a>`).join(" · ")}</p>
${GLOSSARY.map(
    (t) =>
      `<h2><a href="/slovar/${t.slug}">${esc(clean(t.term))}</a></h2><p>${esc(clean(t.short))}</p><p>${esc(clean(t.full))}</p>${
        t.formula ? `<p>Формула: ${esc(clean(t.formula))}</p>` : ""
      }${t.example ? `<p>Пример. ${esc(clean(t.example))}</p>` : ""}${
        t.see && t.see.length
          ? `<p>Смотрите также: ${t.see
              .map((s) => GLOSSARY.find((g) => g.slug === s))
              .filter(Boolean)
              .map((g) => `<a href="/slovar#${g!.slug}">${esc(clean(g!.term))}</a>`)
              .join(" · ")}</p>`
          : ""
      }${
        t.links && t.links.length
          ? `<p>${t.links
              .map((l) => `<a href="${l.to}">${esc(clean(l.label))}</a>`)
              .join(" · ")}</p>`
          : ""
      }`,
  ).join("")}
<p><a href="/kalkulyatory">Калькуляторы</a> · <a href="/sravnenie-agregatorov">Сравнение агрегаторов</a> · <a href="/blog">Блог</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

for (const term of GLOSSARY) {
  // Правая колонка страницы термина — её содержимое должно быть в HTML,
  // иначе поисковик не увидит ни оглавление, ни связанные термины.
  const mini = term.calculator ? getMiniCalc(term) : null;
  const cta = getCta(term);
  const expert = term.expert;
  const person = expert ? PEOPLE.find((x) => x.name === expert.name) : undefined;
  // Связанные термины заданы в данных, порядок утверждён.
  const asideLinks = (term.related ?? [])
    .map((href) => GLOSSARY.find((g) => `/slovar/${g.slug}` === href))
    .filter((g): g is (typeof GLOSSARY)[number] => Boolean(g));

  pages.push({
    route: `/slovar/${term.slug}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: `${SITE}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Глоссарий доставки",
            item: `${SITE}/slovar`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: clean(term.term),
            item: `${SITE}/slovar/${term.slug}`,
          },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "DefinedTerm",
        "@id": `${SITE}/slovar/${term.slug}`,
        name: clean(term.term),
        description: flat(term.short),
        inDefinedTermSet: {
          "@type": "DefinedTermSet",
          name: "Глоссарий доставки",
          url: `${SITE}/slovar`,
        },
        inLanguage: "ru-RU",
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `Что такое ${clean(term.term)}?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `${flat(term.short)} ${flat(term.full)}`,
            },
          },
          ...(term.formula
            ? [
                {
                  "@type": "Question",
                  name: `Как считать ${clean(term.term)}?`,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: `${flat(term.formula)}${
                      term.example ? `. Пример: ${flat(term.example)}` : ""
                    }`,
                  },
                },
              ]
            : []),
          ...(term.faq ?? []).map((f) => ({
            "@type": "Question",
            name: flat(f.q),
            acceptedAnswer: { "@type": "Answer", text: flat(f.a) },
          })),
        ],
      },
    ],
    title: termTitle({ term: clean(term.term), seoTitle: term.seoTitle }),
    description: termDescription({
      seoDescription: term.seoDescription,
      term: clean(term.term),
      short: flat(term.short),
      formula: term.formula ? flat(term.formula) : undefined,
      hasExample: Boolean(term.example),
    }),
    body: `<h1>${esc(clean(term.term))}</h1>
<p>${esc(clean(term.short))}</p>
<h2 id="chto-eto-znachit">Что это значит</h2>
<p>${rich(term.full)}</p>${
      term.formula
        ? `\n<h2 id="kak-schitat">Как считать</h2>\n<p>${esc(clean(term.formula))}</p>`
        : ""
    }${term.example ? `\n<h2 id="primer">Пример</h2>\n<p>${esc(clean(term.example))}</p>` : ""}${
      term.mistake
        ? `\n<h2 id="tipichnaya-oshibka">Типичная ошибка</h2>\n<p>${rich(term.mistake)}</p>`
        : ""
    }${
      term.sections?.length
        ? "\n" +
          term.sections
            .map((s) => {
              const paras = s.paragraphs ?? (s.body ? [s.body] : []);
              const table = s.table?.length
                ? `\n<table><thead><tr>${s.table[0]
                    .map((h) => `<th>${esc(clean(h))}</th>`)
                    .join("")}</tr></thead><tbody>${s.table
                    .slice(1)
                    .map(
                      (row) =>
                        `<tr>${row.map((c) => `<td>${rich(c)}</td>`).join("")}</tr>`,
                    )
                    .join("")}</tbody></table>`
                : "";
              const list = s.list?.length
                ? `\n<ul>${s.list.map((li) => `<li>${rich(li)}</li>`).join("")}</ul>`
                : "";
              const after = (s.after ?? [])
                .map((x) => `\n<p>${rich(x)}</p>`)
                .join("");
              return (
                `<h2 id="${anchorId(s.title)}">${esc(clean(s.title))}</h2>` +
                paras.map((x) => `\n<p>${rich(x)}</p>`).join("") +
                table +
                list +
                after
              );
            })
            .join("\n")
        : ""
    }${
      term.faq?.length
        ? `\n<h2 id="chastye-voprosy">Частые вопросы</h2>\n` +
          term.faq
            .map(
              (f) => `<h3>${esc(flat(f.q))}</h3>\n<p>${rich(f.a)}</p>`,
            )
            .join("\n")
        : ""
    }${
      term.links && term.links.length
        ? `\n<h2>Применить на практике</h2>\n<p>${term.links
            .map((l) => `<a href="${l.to}">${esc(clean(l.label))}</a>`)
            .join(" · ")}</p>`
        : ""
    }
<h2>Содержание</h2>
<ul>${buildToc(term)
      .map((i) => `<li><a href="#${i.id}">${esc(clean(i.title))}</a></li>`)
      .join("")}</ul>${
      mini
        ? `\n<h2>${esc(mini.title)}</h2>\n<p><a href="${term.calculator}">${esc(mini.linkLabel)}</a></p>`
        : term.calculator
          ? `\n<p><a href="${term.calculator}">${
              term.calculator === "/testy/dokumenty"
                ? "Пройти тест по документам"
                : "Проверить себя"
            }</a></p>`
          : ""
    }
<h2>${esc(clean(cta.title))}</h2>
<p>${esc(clean(cta.text))} <a href="/#lead">Оставить заявку на бесплатный анализ</a>.${
      term.service ? ` <a href="${term.service}">Подробнее об услуге</a>.` : ""
    }</p>${
      asideLinks.length
        ? `\n<h2>Связанные термины</h2>\n<ul>${asideLinks
            .map(
              (r) => `<li><a href="/slovar/${r.slug}">${esc(clean(r.term))}</a></li>`,
            )
            .join("")}</ul>`
        : ""
    }
${
      expert
        ? `\n<h2>Комментарий эксперта</h2>\n<p>${esc(clean(expert.name))}${
            person ? `, ${esc(clean(person.exp))}` : ""
          }: «${esc(clean(expert.text))}»</p>`
        : ""
    }
<p><a href="/slovar">Весь глоссарий доставки</a> · <a href="/kalkulyatory">Калькуляторы</a> · <a href="/chek-listy">Чек-листы</a> · <a href="/razbor-otchetov">Разбор отчётов</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
  });
}

pages.push({
  route: "/kalkulyatory/konstruktory-dostavki",
  title: "Сравнение конструкторов доставки для ресторана | agregatory.pro",
  description:
    "Sellkit, STARTER, Смартомато и ФудПикассо: стоимость, возможности и окупаемость. Сколько сэкономите со своим приложением.",
  body: `<h1>Сравнение конструкторов доставки</h1>
<p>Sellkit, STARTER, Смартомато и ФудПикассо делают вам свой сайт заказа и приложение. Посчитайте, сколько вы сэкономите на комиссии и с какого объёма это окупается.</p>
<p>Собственный канал заказов решает одну задачу — перестать платить процент с гостей, которые и так знают ваше заведение. Агрегатор берёт комиссию с каждого заказа независимо от того, нашёл он вам этого клиента или тот пришёл сам. Конструктор меняет модель: вы платите фиксированную сумму, и она не растёт вместе с оборотом.</p>
<p>Но есть обратная сторона: свой сайт и приложение не приводят новых гостей — их нужно привести туда самостоятельно. Агрегатор остаётся витриной для первого знакомства, а свой канал подхватывает повторные заказы.</p>
<p>Точка входа считается просто: плата за платформу делится на комиссию, которую вы платите с одного заказа. Получится число прямых заказов в месяц, после которого канал начинает приносить деньги. Обычно это один-два заказа в день.</p>
<h2>Что сравниваем</h2>
<ul><li>STARTER — приложение, сайт и программа лояльности в одной системе</li><li>Sellkit — платформа прямых заказов для сетей</li><li>Смартомато — самый дешёвый вход на рынке</li><li>ФудПикассо — конструктор сайта доставки с фотобанком</li></ul>
<h2>Частые вопросы</h2>
<h3>Что такое конструктор доставки и зачем он нужен?</h3><p>Это платформа, которая делает вам собственный сайт заказа и мобильное приложение под вашим брендом. Гость заказывает напрямую у вас, а не через агрегатор, поэтому комиссия с заказа не удерживается — вы платите платформе фиксированную сумму в месяц.</p>
<h3>Когда собственный канал начинает окупаться?</h3><p>Месячная плата за платформу делится на среднюю комиссию с одного заказа. При чеке 1200 рублей и комиссии 30% агрегатор забирает около 360 рублей с заказа, значит платформа за 12000 рублей окупается примерно на 33 прямых заказах в месяц — это один заказ в день.</p>
<h3>Можно ли полностью отказаться от агрегаторов?</h3><p>На практике так почти никто не делает. Агрегатор — это витрина, на которой вас находят новые гости, а собственное приложение удерживает тех, кто уже пробовал вашу кухню.</p>
<p><a href="/kalkulyatory">Все калькуляторы и сравнения</a> · <a href="/sravnenie-agregatorov">Сравнение агрегаторов</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/sravnenie-agregatorov",
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Игроки рынка доставки для ресторанов",
      itemListElement: AGGREGATORS.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: clean(a.name),
        description: clean(a.tagline),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: SCENARIOS.map((s) => ({
        "@type": "Question",
        name: clean(s.title),
        acceptedAnswer: { "@type": "Answer", text: `${clean(s.situation)} ${clean(s.verdict)}` },
      })),
    },
  ],
  title: "Яндекс Еда, Купер или Чиббис: что выгоднее | agregatory.pro",
  description:
    "Сравнение агрегаторов доставки для ресторанов: комиссии, география, курьеры, сроки подключения. Разбор по сценариям и выводы, какой сервис выбрать.",
  body: `<h1>Яндекс Еда, Купер или Чиббис: что выгоднее ресторану</h1>
<p>Сравнили три агрегатора по комиссиям, географии и логистике. Только цифры, сценарии и честные выводы, кому что подходит.</p>
${AGGREGATORS.map(
    (a) =>
      `<h2>${esc(clean(a.name))} — ${esc(clean(a.tagline))}</h2>
<p>Комиссия с курьерами сервиса: ${esc(clean(a.commissionCourier))}. Комиссия со своими курьерами: ${esc(clean(a.commissionSelf))}.</p>
<p>Курьеры: ${esc(clean(a.couriers))}. География: ${esc(clean(a.geography))}.</p>
<p>Подключение: ${esc(clean(a.launch))}. Выплаты: ${esc(clean(a.payouts))}. Продвижение: ${esc(clean(a.promo))}.</p>
<h3>Сильные стороны</h3><ul>${a.strong.map((s) => `<li>${esc(clean(s))}</li>`).join("")}</ul>
<h3>Слабые стороны</h3><ul>${a.weak.map((s) => `<li>${esc(clean(s))}</li>`).join("")}</ul>
<p>Кому подходит: ${esc(clean(a.bestFor))}</p>`,
  ).join("")}
<h2>Что выбрать в вашем случае</h2>
${SCENARIOS.map(
    (s) =>
      `<h3>${esc(clean(s.title))}</h3><p>${esc(clean(s.situation))}</p><p>${esc(clean(s.verdict))}</p><p>Выбор: ${esc(clean(s.winner))}</p>`,
  ).join("")}
<h2>Выводы по агрегаторам</h2>
${CONCLUSIONS.map((c) => `<h3>${esc(clean(c.h))}</h3><p>${esc(clean(c.p))}</p>`).join("")}
<h2>Конструкторы доставки: свой сайт и приложение</h2>
<p>Вторая группа игроков решает другую задачу. Конструктор не приводит новых гостей — он даёт собственный канал заказов без комиссии: гость заказывает напрямую у вас, а платформе вы платите фиксированную сумму в месяц.</p>
<h3>STARTER — приложение, сайт и лояльность в одной системе</h3>
<p>Ориентир по цене: от 15 000 рублей в месяц, тариф обсуждается индивидуально. Своё приложение и сайт заказа под ваш бренд, CRM с RFM-анализом и рассылками по сегментам, программа лояльности и геймификация, безлимитные SMS-авторизации и push-уведомления, интеграции с iiko и r_keeper, поддержка круглосуточно. Подходит тем, кто хочет не просто сайт заказа, а систему удержания гостей.</p>
<h3>Sellkit — платформа прямых заказов для сетей</h3>
<p>Ориентир по цене: от 11 880 рублей в месяц. Сайт и мобильное приложение заказа, маркетинговые инструменты и аналитика продаж, интеграции с кассовыми системами. Подходит сетям с несколькими точками.</p>
<h3>Смартомато — самый дешёвый вход на рынке</h3>
<p>Ориентир по цене: от 2 400 рублей в месяц, версия с приложением около 8 400 рублей. Сайт заказа с корзиной и оплатой, тарифная линейка под разный размер бизнеса. Мобильное приложение только в старших тарифах, инструменты лояльности скромнее, чем у лидеров.</p>
<h3>ФудПикассо — конструктор сайта доставки с фотобанком</h3>
<p>Ориентир по цене: от 4 900 рублей в месяц. Быстрый запуск сайта доставки без разработчиков, готовые шаблоны и банк фотографий блюд. Акцент на сайте, приложение слабее конкурентов, меньше инструментов удержания и аналитики.</p>
<h3>Дешевле не значит выгоднее</h3>
<p>Разница между платформами в подписке — несколько тысяч рублей в месяц. Разница в результате измеряется процентом гостей, которые вернулись. Платформа без приложения и лояльности даёт сайт, на который никто не заходит второй раз. Считать нужно не стоимость подписки, а стоимость удержанного гостя.</p>
<h3>Когда запускать свой канал</h3>
<p>Плата за платформу делится на комиссию с одного заказа. При чеке 1200 рублей и комиссии 30 процентов агрегатор забирает около 360 рублей с заказа, значит платформа за 12 000 рублей окупается примерно на 33 прямых заказах в месяц — это один заказ в день.</p>
<p><a href="/kalkulyatory/rentabelnost-zakaza">Калькулятор рентабельности</a> · <a href="/kalkulyatory/model-dostavki">Модели доставки</a> · <a href="/slovar">Словарь терминов</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/keysy",
  title: "Живые кейсы: скриншоты из кабинета Яндекс Еды | agregatory.pro",
  description:
    "Скриншоты статистики ресторанов, которые мы ведём на Яндекс Еде: выручка, заказы, продвижение и ДРР, постоянные гости, рейтинг и место в выдаче за 12 месяцев.",
  body: `<h1>Живые кейсы: скриншоты из кабинета</h1>
<p>${LIVE_CASES_COUNT} скриншотов статистики ресторанов, которые мы ведём на Яндекс Еде. Период везде один: 12 месяцев, ${LIVE_CASES_PERIOD}, в сравнении с предыдущими 12 месяцами.</p>
<p>Красная обводка добавлена нами, цифры не менялись. Там, где ресторан нельзя называть, вместо названия стоит «Ресторан».</p>
${LIVE_CASE_GROUPS.map(
    (g) =>
      `<h2 id="${g.id}">${esc(clean(g.title))}</h2><p>${esc(clean(g.lead))}</p>${g.items
        .map(
          (c) =>
            `<h3>${esc(clean(c.title))}</h3><p><img src="${c.img}" alt="${esc(clean(c.title))}" width="${c.w}" height="${c.h}" loading="lazy"></p><p>${esc(clean(c.text))}</p>`,
        )
        .join("")}`,
  ).join("")}
<p><a href="/uslugi">Услуги</a> · <a href="/blog">Блог</a> · <a href="/kalkulyatory">Калькуляторы</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/pochitat",
  title: "Почитать о доставке: наши каналы и блог | agregatory.pro",
  description:
    "Telegram-каналы и Дзен о работе ресторанов с агрегаторами: разборы обновлений, механики акций, рейтинг и отзывы, экономика доставки.",
  body: `<h1>Почитать о доставке</h1>
<p>Пишем о том, как устроены агрегаторы изнутри: обновления сервисов, механики акций, работа с рейтингом и честная экономика доставки.</p>
${READ_CHANNELS.map(
    (c) =>
      `<h2>${esc(clean(c.label))} — ${esc(clean(c.handle))}</h2><p>${esc(clean(c.author))}. ${esc(clean(c.description))}</p><p><a href="${c.href}" rel="noopener">${esc(clean(c.label))}</a></p>`,
  ).join("")}
<p><a href="/blog">Блог</a> · <a href="/kalkulyatory">Калькуляторы</a> · <a href="/chek-listy">Чек-листы</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/privacy",
  title: "Политика обработки персональных данных — agregatory.pro",
  description:
    "Порядок обработки и защиты персональных данных пользователей сайта agregatory.pro: какие данные собираем, цели обработки, права пользователя и контакты операторов.",
  body: `<h1>Политика обработки персональных данных</h1>
<p>Документ описывает, какие персональные данные собирает сайт agregatory.pro, с какими целями они обрабатываются, как хранятся и защищаются, а также какие права есть у пользователя.</p>
<p><a href="/">Главная</a> · <a href="/uslugi">Услуги</a> · <a href="/blog">Блог</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/oplata",
  title: "Оплата услуг онлайн картой и СБП | agregatory.pro",
  description:
    "Оплатите консультацию, аудит ресторана, меню для доставки, пакет фото блюд или курс для команды банковской картой или через СБП. Чек придёт на почту, свяжемся в течение рабочего дня.",
  body: `<h1>Оплата услуг картой или через СБП</h1>
<p>Онлайн оплата для физических лиц. Выберите услугу и заполните данные. Оплата проходит на защищённой странице ЮKassa, кассовый чек придёт на почту. После оплаты свяжемся с вами в течение рабочего дня.</p>
<p>Ресторанам, ИП и компаниям выставляем счёт и заключаем договор: оплата на расчётный счёт. <a href="/#lead">Запросить счёт</a></p>
<ul>${PAY_PRODUCTS.map(
    (x) => `<li>${esc(x.title)}: ${x.price ? esc(formatRub(x.price)) : "сумма по счёту"}. ${esc(x.note)}</li>`,
  ).join("")}</ul>
<p>Исполнитель: ИП Ситников Юрий Сергеевич, ИНН ${SELLER_INN}${SELLER_OGRNIP ? `, ОГРНИП ${SELLER_OGRNIP}` : ""}. <a href="/oferta">Публичная оферта</a> · <a href="/privacy">Политика конфиденциальности</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
});

pages.push({
  route: "/oplata/spasibo",
  noindex: true,
  title: "Статус оплаты | agregatory.pro",
  description: "Статус оплаты услуги на agregatory.pro: подтверждение платежа, чек на почту и следующие шаги.",
  body: `<h1>Статус оплаты</h1>
<p>Проверяем оплату. Если вопросы, позвоните: +7 925 006-86-48.</p>`,
});

pages.push({
  route: "/dokumenty",
  noindex: true,
  title: "Документы | agregatory.pro",
  description: "Служебная страница agregatory.pro для подготовки договоров с ресторанами. Доступ только у сотрудников по паролю.",
  body: `<h1>Документы</h1><p>Служебная страница. Доступ по паролю.</p>`,
});

pages.push({
  route: "/oferta",
  title: "Публичная оферта на консультационные услуги | agregatory.pro",
  description:
    "Условия оказания консультаций, аудита ресторана на агрегаторе и обучения команды: стоимость, порядок оплаты картой и СБП, сроки, возврат, реквизиты исполнителя.",
  body: `<h1>Публичная оферта на консультационные услуги</h1>
${OFFER_SECTIONS.map((x) => `<h2>${esc(x.t)}</h2>${x.p.map((t) => `<p>${esc(t)}</p>`).join("")}`).join("\n")}
<p><a href="/oplata">Оплата услуг</a> · <a href="/privacy">Политика конфиденциальности</a></p>`,
});

pages.push({
  route: "/chek-listy",
  title: "Чек-листы для ресторанов на агрегаторах | agregatory.pro",
  description:
    "Бесплатные чек-листы для доставки: запуск на агрегаторе и проверка карточки ресторана. Отмечайте пункты — прогресс сохраняется.",
  body: `<h1>Чек-листы для доставки</h1>
<p>Пошаговые списки без воды: что проверить при запуске и что чинить, если заказы просели.</p>
<ul>${CHECKLIST_PAGES.map(
    (c) =>
      `<li><a href="/chek-listy/${c.slug}">${esc(clean(c.navLabel))}</a> — ${esc(clean(c.lead))}</li>`,
  ).join("")}</ul>
<p>Телефон: +7 925 006-86-48</p>`,
});

const clCases = (slug: string) => {
  const list = Object.entries(CITY_CASES).filter(([, x]) => x.checklist === slug).slice(0, 3);
  if (!list.length) return "";
  return `<h2>Это работает на практике</h2><ul>${list
    .map(
      ([citySlug, x]) =>
        `<li><a href="/goroda/${citySlug}">${esc(clean(x.place))}</a>, ${esc(clean(x.cityIn))} — ${x.metrics
          .slice(0, 2)
          .map((m) => `${esc(clean(m.label))}: ${esc(clean(m.value))}`)
          .join(", ")}</li>`,
    )
    .join("")}</ul>`;
};

for (const c of CHECKLIST_PAGES) {
  pages.push({
    route: `/chek-listy/${c.slug}`,
    title: c.title,
    description: c.description,
    jsonLd: [
      ...(c.faq?.length
        ? [
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: c.faq.map((f) => ({
                "@type": "Question",
                name: clean(f.q),
                acceptedAnswer: { "@type": "Answer", text: clean(f.a) },
              })),
            },
          ]
        : []),
      {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: clean(c.h1),
        description: clean(c.description),
        totalTime: "PT7D",
        inLanguage: "ru-RU",
        url: `${SITE}/chek-listy/${c.slug}`,
        step: c.groups.map((g, gi) => ({
          "@type": "HowToSection",
          position: gi + 1,
          name: clean(g.title),
          itemListElement: g.items.map((it, ii) => ({
            "@type": "HowToStep",
            position: ii + 1,
            name: clean(it.text),
            text: it.hint ? `${clean(it.text)}. ${clean(it.hint)}` : clean(it.text),
            url: `${SITE}/chek-listy/${c.slug}#${gi + 1}-${ii + 1}`,
          })),
        })),
      },
    ],
    body: `<h1>${esc(clean(c.h1))}</h1>
<p>${esc(clean(c.lead))}</p>
${c.intro.map((t) => `<p>${esc(clean(t))}</p>`).join("")}
${c.groups
  .map(
    (g) =>
      `<h2>${esc(clean(g.title))}</h2><ul>${g.items
        .map((it) => `<li>${esc(clean(it.text))}${it.hint ? ` — ${esc(clean(it.hint))}` : ""}</li>`)
        .join("")}</ul>`,
  )
  .join("")}
<h2>Частые вопросы</h2>
${c.faq.map((f) => `<h3>${esc(clean(f.q))}</h3><p>${esc(clean(f.a))}</p>`).join("")}
${clCases(c.slug)}
<h2>Пишем о доставке каждый день</h2>
${READ_CHANNELS.map((c) => `<p><a href="${c.href}" rel="noopener">${esc(clean(c.label))}</a> — ${esc(clean(c.short))}</p>`).join("")}
<p><a href="/chek-listy">Все чек-листы</a></p>
<p>Телефон: +7 925 006-86-48</p>`,
  });
}

pages.push({
  route: "/partnery",
  title: "Партнёры и полезные сайты для ресторанов | agregatory.pro",
  description:
    "Сервисы, которые мы рекомендуем ресторанам: своя доставка, аналитика прибыли, продвижение на картах. И полезные официальные сайты для партнёров Яндекс Еды.",
  body: `<h1>Партнёры и полезные сайты</h1>
<p>Сервисы и подрядчики для ресторанов, которым мы доверяем. Мы собрали их в одном месте, чтобы вам не приходилось искать фотографа, упаковку или курьеров наугад.</p>
<h2>Как мы отбираем партнёров</h2>
<ul><li>Смотрим каждую анкету сами: сайт, примеры работ и отзывы. На сайт попадают не все.</li><li>Следим за качеством: если клиенты жалуются на партнёра, разбираемся и, если нужно, убираем его с сайта.</li><li>Условия для вас: у многих партнёров есть промокоды и спецпредложения для клиентов agregatory.pro.</li></ul>
<h2>Сервисы, которые мы рекомендуем</h2>
<ul>${PARTNERS.map(
    (p) => `<li><a href="/partnery/${p.slug}">${esc(clean(p.name))}</a> (${esc(clean(p.category))}): ${esc(clean(p.tagline))}</li>`,
  ).join("")}</ul>
<h2>Полезные сайты</h2>
<ul>${USEFUL_SITES.map(
    (u) => `<li><a href="${u.url}" rel="noopener">${esc(clean(u.name))}</a>: ${esc(clean(u.text))}</li>`,
  ).join("")}</ul>`,
});

for (const p of PARTNERS) {
  // Конкурентов из того же раздела на странице партнёра не показываем.
  const others = PARTNERS.filter((x) => x.slug !== p.slug && x.section !== p.section);
  pages.push({
    route: `/partnery/${p.slug}`,
    title: `${p.name}: ${PARTNER_SECTIONS.find((x) => x.id === p.section)!.title.toLowerCase()} | agregatory.pro`,
    description: clean(p.description).slice(0, 155),
    body: `<h1>${esc(clean(p.name))}</h1>
<p>${esc(clean(p.tagline))}</p>
<p>Раздел: ${esc(clean(p.category))}. География: ${esc(p.cities.join(", "))}.</p>
<h2>Что это за сервис</h2><p>${esc(clean(p.description))}</p>
<h2>Что входит</h2><ul>${p.points.map((x) => `<li>${esc(clean(x))}</li>`).join("")}</ul>
<h2>Кому подойдёт</h2><p>${esc(clean(p.forWhom))}</p>
${p.promo ? `<h2>${p.promo.code ? "Промокод" : "Спецпредложение"}</h2><p>${esc(clean(p.promo.code || p.promo.title || ""))}. ${esc(clean(p.promo.text))}</p>` : ""}
<p><a href="/go/${p.slug}" rel="sponsored noopener">Перейти на сайт ${esc(clean(p.name))}</a></p>
${others.length ? `<h2>Другие партнёры</h2><ul>${others.map((o) => `<li><a href="/partnery/${o.slug}">${esc(clean(o.name))}</a>: ${esc(clean(o.tagline))}</li>`).join("")}</ul>` : ""}
<p><a href="/partnery">Все партнёры и полезные сайты</a></p>`,
  });
}

pages.push({
  route: "/partneram",
  title: "Анкета партнёра: сервисы и подрядчики для ресторанов | agregatory.pro",
  description:
    "Заполните анкету, и мы добавим ваш сервис в раздел партнёров agregatory.pro: фото, упаковка, автоматизация, курьеры, маркетинг и другие услуги для ресторанов.",
  body: `<h1>Станьте партнёром agregatory.pro</h1>
<p>Заполните анкету, и мы добавим ваш сервис в раздел партнёров. Его увидят рестораны со всей России, которые работают с доставкой.</p>
<h2>Разделы</h2><ul>${PARTNER_SECTIONS.map((s) => `<li>${esc(s.title)}</li>`).join("")}</ul>
<p><a href="/partnery">Все партнёры</a></p>`,
});

// Куда ведут адреса /go/<партнёр>: читает api/go.php, считает клики и перенаправляет.
fs.writeFileSync(
  path.join(OUT, "partners-links.json"),
  JSON.stringify(Object.fromEntries(PARTNERS.map((p) => [p.slug, p.url]))),
  "utf-8",
);


const OG = `${SITE}/og-preview.jpg?v=3`;

const ORG = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "agregatory.pro",
  url: SITE,
  logo: `${SITE}/apple-touch-icon.png?v=3`,
  description: "Продвижение ресторанов на агрегаторах доставки",
  telephone: "+7 925 006-86-48",
  areaServed: ["RU", "KZ", "BY", "UZ", "AM"],
  // 13.11.2026: чтобы поисковики и нейросети, которые берут данные из поиска, понимали кто мы, что и почём
  slogan: "Мы не сотрудники Яндекса, работаем на стороне ресторана",
  knowsAbout: ["Яндекс Еда", "Деливери", "продвижение ресторана на агрегаторе", "настройка кабинета ресторана в Яндекс Еде", "снижение ДРР", "рейтинг ресторана", "акции и ставки в Яндекс Еде", "обучение персонала доставки"],
  founder: PEOPLE.map((x) => ({ "@type": "Person", name: x.name, jobTitle: x.role })),
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Услуги agregatory.pro",
    itemListElement: [
      ...HOME_PLANS.map((x) => ({ "@type": "Offer", name: `Сопровождение ${x.name}`, price: x.price.replace(/\D/g, ""), priceCurrency: "RUB", description: x.period.replace("*", ""), url: `${SITE}/#pricing` })),
      ...PAY_PRODUCTS.map((x) => ({ "@type": "Offer", name: x.title, price: String(x.price), priceCurrency: "RUB", description: x.note, url: `${SITE}/oplata` })),
    ],
  },
  sameAs: [
    "https://t.me/vnutri_edy_channel",
    "https://t.me/Kovalchuk_dostavka",
    "https://dzen.ru/id/669050347cf47c302ba6bd98",
  ],
};

const crumbs = (route: string, title: string) => {
  const parts = route.split("/").filter(Boolean);
  const items: unknown[] = [{ "@type": "ListItem", position: 1, name: "Главная", item: `${SITE}/` }];
  const NAMES: Record<string, string> = {
    blog: "Блог",
    uslugi: "Услуги",
    goroda: "Города",
    kalkulyatory: "Калькуляторы",
    "chek-listy": "Чек-листы",
    testy: "Тесты",
    pochitat: "Почитать",
    keysy: "Живые кейсы",
    slovar: "Глоссарий",
    "sravnenie-agregatorov": "Сравнение агрегаторов",
    partnery: "Партнёры",
  };
  let acc = "";
  parts.forEach((seg, i) => {
    acc += `/${seg}`;
    const last = i === parts.length - 1;
    items.push({
      "@type": "ListItem",
      position: i + 2,
      name: last ? title : NAMES[seg] || seg,
      item: `${SITE}${acc}`,
    });
  });
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items };
};


// --- Скрипты и стили приложения ---------------------------------------------
// Vite собирает dist/index.html и кладёт туда теги собранных файлов.
// Раньше готовые страницы этих тегов не содержали: они догружали оболочку
// запросом "/?pp-shell=1". На статическом хостинге (reg.ru, Apache) такой
// запрос возвращает ту же самую страницу — получался пустой экран и
// бесконечный цикл запросов.
//
// Поэтому теги читаем один раз здесь и вставляем в КАЖДУЮ страницу напрямую.
// Никаких запросов за оболочкой больше не нужно.
const readAppAssets = () => {
  const shell = path.join(OUT, "index.html");
  if (!fs.existsSync(shell)) {
    console.warn("[prerender] dist/index.html не найден — страницы будут без скриптов.");
    return { scripts: "", styles: "", metrika: "", fallback: "" };
  }
  const html = fs.readFileSync(shell, "utf-8");

  // Служебные скрипты платформы (инспектор редактора) на боевой сайт не нужны.
  const isPlatform = (tag: string) => tag.includes("cdn.poehali.dev");

  const scripts = (html.match(/<script[^>]*src="[^"]+"[^>]*><\/script>/g) || [])
    .filter((t) => !isPlatform(t))
    .join("\n");

  const styles = (
    html.match(/<link[^>]+rel="(stylesheet|preconnect|preload|modulepreload)"[^>]*>/g) || []
  ).join("\n");

  // Счётчик Метрики — встроенный скрипт, а не файл, поэтому под выборку
  // по src он не попадал: на готовых страницах не было ни счётчика, ни
  // window.ym, и цели (lead_submit и остальные) не срабатывали.
  // Берём блок целиком, вместе с noscript-картинкой.
  const metrikaMatch = html.match(
    /<!--\s*Yandex\.Metrika counter\s*-->[\s\S]*?<!--\s*\/Yandex\.Metrika counter\s*-->/,
  );
  const metrika = metrikaMatch ? metrikaMatch[0] : "";
  if (!metrika) console.warn("[prerender] Блок Яндекс.Метрики не найден в dist/index.html");

  // Запасной экран: показывается, если скрипты не загрузились (нестабильная
  // связь, VPN). Тоже встроенный скрипт — берём блок вместе с ним.
  const fbStart = html.indexOf('<div id="pp-fallback"');
  let fallback = "";
  if (fbStart !== -1) {
    // Сразу за блоком идёт его собственный скрипт — забираем до его конца.
    const after = html.indexOf("</script>", html.indexOf("<script>", fbStart));
    if (after !== -1) fallback = html.slice(fbStart, after + "</script>".length);
  }
  if (!fallback) console.warn("[prerender] Блок pp-fallback не найден в dist/index.html");

  return { scripts, styles, metrika, fallback };
};

const APP_ASSETS = readAppAssets();

// Предзагрузка кода страницы. Каждая страница сайта — отдельный файл-чанк,
// который браузер раньше узнавал только после загрузки основного скрипта.
// Это лишний круг запросов перед отрисовкой: на мобильном LCP был 3–4 с.
// Подсказываем браузеру чанк страницы, его зависимости и файл с текстом
// статьи или термина сразу в <head>, чтобы всё грузилось параллельно.
const ROUTE_CHUNKS: [RegExp, string][] = [
  [/^\/privacy$/, "Privacy"],
  [/^\/oplata$/, "Payment"],
  [/^\/oplata\/spasibo$/, "PaymentResult"],
  [/^\/oferta$/, "Offer"],
  [/^\/dokumenty$/, "Docs"],
  [/^\/(uslugi|goroda)$/, "SeoIndex"],
  [/^\/(uslugi|goroda)\/.+/, "SeoLanding"],
  [/^\/blog$/, "Blog"],
  [/^\/blog\/.+/, "BlogPost"],
  [/^\/partnery$/, "Partners"],
  [/^\/partnery\/.+/, "PartnerPage"],
  [/^\/partneram$/, "PartnerApply"],
  [/^\/testy$/, "Quizzes"],
  [/^\/testy\/mini\/.+$/, "MiniQuiz"],
  [/^\/(test|testy\/.+)$/, "Quiz"],
  [/^\/kalkulyatory$/, "Calculators"],
  [/^\/kalkulyatory\/.+/, "CalculatorPage"],
  [/^\/chek-listy$/, "Checklists"],
  [/^\/chek-listy\/.+/, "ChecklistPage"],
  [/^\/pochitat$/, "Read"],
  [/^\/keysy$/, "LiveCases"],
  [/^\/slovar$/, "Glossary"],
  [/^\/slovar\/.+/, "GlossaryTerm"],
  [/^\/sravnenie-agregatorov$/, "PlayersCompare"],
  [/^\/razbor-otchetov$/, "ReportsDecoder"],
];

const makePreloader = () => {
  const dir = path.join(OUT, "assets");
  if (!fs.existsSync(dir)) return () => "";
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));
  const code = new Map(files.map((f) => [f, fs.readFileSync(path.join(dir, f), "utf-8")]));
  // Уже подключены в шаблоне — повторять не нужно.
  const shellPreloads = new Set(
    [...APP_ASSETS.styles.matchAll(/href="\/assets\/([^"]+\.js)"/g), ...APP_ASSETS.scripts.matchAll(/src="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]),
  );
  const staticDeps = (file: string, acc = new Set<string>()) => {
    if (acc.has(file) || !code.has(file)) return acc;
    acc.add(file);
    for (const m of code.get(file)!.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) staticDeps(m[1], acc);
    return acc;
  };
  // Файлы с текстом статей и терминов: "./generated/posts/<slug>.json" → чанк.
  const dataChunk = new Map<string, string>();
  for (const src of code.values()) {
    for (const m of src.matchAll(/"\.\/generated\/(posts|terms)\/([^"]+)\.json":\(\)=>\w+\(\(\)=>import\(`\.\/([^`]+\.js)`\)/g)) {
      dataChunk.set(`${m[1]}/${m[2]}`, m[3]);
    }
  }
  const pageChunk = (name: string) => files.find((f) => new RegExp(`^${name}-[\\w-]{8}\\.js$`).test(f));

  return (route: string) => {
    const hit = ROUTE_CHUNKS.find(([re]) => re.test(route));
    if (!hit) return "";
    const chunk = pageChunk(hit[1]);
    if (!chunk) return "";
    const list = [...staticDeps(chunk)];
    const slug = route.split("/")[2];
    const data = route.startsWith("/blog/") ? dataChunk.get(`posts/${slug}`) : route.startsWith("/slovar/") ? dataChunk.get(`terms/${slug}`) : undefined;
    if (data) list.push(data);
    return list
      .filter((f) => !shellPreloads.has(f))
      .map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}">`)
      .join("\n");
  };
};
const preloadFor = makePreloader();

const render = (p: Page, app = "") => {
  // Готовая разметка страницы (серверная отрисовка). Если её текст не беднее
  // статического, отдельный текстовый блок для поисковиков не нужен.
  const words = (h: string) => h.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const keepStatic = !app || words(app) < words(p.body) * 0.7;
  const url = `${SITE}${p.route}`;
  const canonical = p.canonical ? `${SITE}${p.canonical}` : url;
  const ld: unknown[] = [];
  if (p.route === "/") ld.push(ORG);
  else {
    ld.push(crumbs(p.route, p.title.split("|")[0].split("—")[0].trim()));
    ld.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: clean(p.title),
      description: clean(p.description),
      inLanguage: "ru-RU",
      isPartOf: { "@type": "WebSite", name: "agregatory.pro", url: `${SITE}/` },
      publisher: { "@type": "Organization", name: "agregatory.pro", url: `${SITE}/` },
    });
  }
  if (p.jsonLd?.length) ld.push(...p.jsonLd);
  const ldTags = ld
    .map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}"/>
<meta name="author" content="agregatory.pro"/>
<meta name="robots" content="${p.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"}"/>
<meta name="google-site-verification" content="6qSlSsAxE47iQkzbcwZK3msN0JIrBGB_DI4po2djsfI"/>
<meta name="yandex" content="${p.noindex ? "noindex" : "index, follow"}"/>
<link rel="canonical" href="${canonical}"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3"/>
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=3"/>
<link rel="icon" type="image/png" sizes="120x120" href="/favicon-120x120.png?v=3"/>
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3"/>
<link rel="manifest" href="/site.webmanifest"/>
<link rel="alternate" type="application/rss+xml" title="Блог agregatory.pro" href="${SITE}/rss.xml"/>
<meta property="og:type" content="${p.route.startsWith("/blog/") ? "article" : "website"}"/>
<meta property="og:site_name" content="agregatory.pro"/>
<meta property="og:locale" content="ru_RU"/>
<meta property="og:title" content="${esc(p.title)}"/>
<meta property="og:description" content="${esc(p.description)}"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="${p.ogImage || OG}"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${esc(p.title)}"/>
<meta name="twitter:description" content="${esc(p.description)}"/>
<meta name="twitter:image" content="${p.ogImage || OG}"/>
<meta name="theme-color" content="#FFD600"/>
${ldTags}
<!--
  Статический текст нужен поисковикам и браузерам без скриптов, но посетителю
  со скриптами он показывался поверх сайта и исчезал после отрисовки —
  весь экран дёргался (сдвиг макета 1.0). Помечаем документ классом "js"
  ещё до стилей и сразу прячем блок: при работающих скриптах его никто
  не увидит, в исходном HTML он остаётся.
  Если скрипты не выполнятся, класс не поставится и текст будет виден;
  на случай сбоя загрузки есть запасной экран pp-fallback.
-->
<script>document.documentElement.classList.add("js")</script>
<style>.js #pp-static{display:none}</style>
${APP_ASSETS.styles}
${preloadFor(p.route)}
<style>
  #pp-static{max-width:760px;margin:0 auto;padding:40px 20px;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1a1a1a}
  #pp-static h1{font-size:2em;line-height:1.15;margin:0 0 .4em}
  #pp-static table{border-collapse:collapse;width:100%}
  #pp-static td,#pp-static th{border:1px solid #ddd;padding:6px 10px;text-align:left}
</style>
</head>
<body>
<div id="root">${app}</div>

${APP_ASSETS.fallback}

${APP_ASSETS.scripts}

${keepStatic ? `<div id="pp-static">
${headerLinks()}
${p.body}
${footerLinks()}
</div>` : ""}

<script>
// Приложение загрузилось и отрисовало страницу — статический текст убираем.
// Он нужен только до этого момента: поисковику и на случай, если скрипты
// не выполнятся.
(function () {
  var tries = 0;
  function hide() {
    var root = document.getElementById("root");
    var s = document.getElementById("pp-static");
    if (root && root.childNodes.length > 0) {
      if (s) s.remove();
      return;
    }
    if (++tries < 100) setTimeout(hide, 100);
  }
  hide();
})();
</script>

${APP_ASSETS.metrika}
</body>
</html>
`;
};


// Главная. Раньше её в пререндере не было: dist/index.html оставался пустым
// контейнером, и поисковик на самой важной странице не видел ни текста, ни ссылок.
pages.push({
  route: "/",
  // Длина под выдачу: заголовок до 65 символов, описание до 160 —
  // иначе поисковик обрезает хвост многоточием.
  title: "Продвижение ресторанов на Яндекс Еде под ключ | agregatory.pro",
  description:
    "Продвижение на Яндекс Еде под ключ: подключаем и ведём рестораны, настраиваем вендор, меню, акции и рейтинг. Первый заказ максимум через 7 дней.",
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: HOME_FAQ.map((f) => ({
        "@type": "Question",
        name: clean(f.q),
        acceptedAnswer: { "@type": "Answer", text: clean(f.a) },
      })),
    },
  ],
  body: `<h1>Продвижение ресторана в Яндекс Еде</h1>
<p>Продвижение на Яндекс Еде под ключ: вендор, меню, акции, реклама и обучение персонала. Заказы и выручка уже за 7 дней.</p>

<h2 id="services">Наши услуги</h2>
<p>Продвижение на Яндекс Еде под ключ: полный цикл запуска и продвижения вашего ресторана в доставке, от регистрации до лояльности гостей.</p>
${HOME_SERVICES.map(
    (sv) => `<h3>${esc(clean(sv.title))} — ${esc(clean(sv.short))}</h3>
<p>${esc(clean(sv.text))}</p>
<ul>${sv.points.map((pt) => `<li>${esc(clean(pt))}</li>`).join("")}</ul>`,
  ).join("\n")}
<p>Отдельные страницы услуг: ${SERVICE_PAGES.map(
    (sp) => `<a href="/uslugi/${sp.slug}">${esc(clean(sp.navLabel))}</a>`,
  ).join(" · ")}</p>
<p>${HOME_SERVICE_LINKS.map((l) => `<a href="${l.to}">${esc(clean(l.label))}</a>`).join(" · ")}</p>

<h2 id="prodvizhenie">Продвижение на Яндекс Еде</h2>
<p>${esc(clean(HOME_PROMO.lead))}</p>
${HOME_PROMO.steps.map(
    (s) => `<h3>${esc(clean(s.when))}: ${esc(clean(s.title))}</h3>
<p>${esc(clean(s.text))}</p>
<p>${s.links.map((l) => `<a href="${l.to}">${esc(clean(l.label))}</a>`).join(" · ")}</p>`,
  ).join("\n")}

<h2>Почему с нами выгодно</h2>
<ul>${HOME_ADVANTAGES.map(
    (a: any) =>
      `<li>${esc(clean(a.title ?? a.t ?? ""))}${a.text || a.d ? ` — ${esc(clean(a.text ?? a.d))}` : ""}</li>`,
  ).join("")}</ul>

<h2 id="results">Результаты и кейсы</h2>
<ul>${HOME_STATS.map((st) => `<li>${esc(clean(st.v))} — ${esc(clean(st.l))}</li>`).join("")}</ul>
${HOME_CASES.map(
    (c) => `<h3>${esc(clean(c.name))} — ${esc(clean(c.city))}</h3>
<p>Было: ${esc(clean(c.before))}. Стало: ${esc(clean(c.after))}.</p>
<p>${esc(clean(c.what))}</p>`,
  ).join("\n")}
<h3 id="live-cases">Живые кейсы: скриншоты из кабинета</h3>
<ul>${HOME_LIVE_CASES.map((c) => `<li>${esc(clean(c.title))}. ${esc(clean(c.text))}</li>`).join("")}</ul>
<p><a href="/keysy">Все живые кейсы: ${LIVE_CASES_COUNT} скриншотов из кабинета Яндекс Еды</a></p>
<p>Кейсы по городам: ${CITY_PAGES.map(
    (c) => `<a href="/goroda/${c.slug}">${esc(clean(c.navLabel))}</a>`,
  ).join(" · ")}</p>

<h2 id="pricing">Стоимость</h2>
${HOME_PLANS.map(
    (pl) => `<h3>Тариф «${esc(clean(pl.name))}» — ${esc(clean(pl.price))} ${esc(clean(pl.period))}</h3>
<p>${esc(clean(pl.text))}</p>
<ul>${pl.items.map((i) => `<li>${esc(clean(i))}</li>`).join("")}</ul>`,
  ).join("\n")}
<p>Тарифы оплачиваются сразу за 3 месяца. На 1 месяц ведение не берём: за месяц стратегия не успевает заработать и дать результат.</p>
<h3>Разовые услуги</h3>
<ul>${ONE_OFF_SERVICES.map((s) => `<li><a href="${s.to}">${esc(s.name)}</a>: ${esc(s.price)} ${esc(s.period)}. ${esc(clean(s.note))}</li>`).join("")}</ul>
<p>Владеете сетью — условия индивидуальные. Расчёт экономики: <a href="/kalkulyatory">калькуляторы</a>, проверка отчёта: <a href="/razbor-otchetov">разбор отчётов</a>.</p>

<h2 id="team">Кто мы</h2>
${PEOPLE.map(
    (pe) => `<h3>${esc(clean(pe.name))} — ${esc(clean(pe.role))}</h3>
<p>${esc(clean(pe.exp))}</p>
<ul>${pe.facts.map((f) => `<li>${esc(clean(f))}</li>`).join("")}</ul>`,
  ).join("\n")}

<h2 id="free-audit">Бесплатный анализ проекта</h2>
<p>Смотрим карточку глазами гостя, сравниваем с конкурентами в районе и показываем точки роста. Проверить себя самостоятельно: <a href="/testy/audit">тест на 20 вопросов</a>, <a href="/chek-listy">чек-листы</a>.</p>

<h2>Частые вопросы</h2>
${HOME_FAQ.map((f) => `<h3>${esc(clean(f.q))}</h3><p>${esc(clean(f.a))}</p>`).join("\n")}

<h2 id="contacts">Контакты</h2>
<p>Телефон: <a href="tel:+79250068648">+7 925 006-86-48</a> · Телеграм: <a href="https://t.me/lk728" rel="noopener">@lk728</a></p>
<p>Работаем с ресторанами по всей России, а также в Казахстане, Беларуси, Узбекистане и Армении. Всё онлайн.</p>`,
});

// 404: отдельный файл для хостинга. Каноникал не ставим, страницу закрываем от индексации.
const notFoundHtml = render({
  route: "/404",
  title: "Страница не найдена — agregatory.pro",
  description:
    "Такой страницы нет. Посмотрите услуги, блог, калькуляторы и чек-листы для работы ресторана с агрегаторами доставки.",
  body: `<h1>Страница не найдена</h1>
<p>Возможно, адрес набран с ошибкой или материал переехал. Вот основные разделы сайта:</p>
<ul>
<li><a href="/uslugi">Услуги</a> — подключение, настройка и продвижение на агрегаторах</li>
<li><a href="/goroda">Города и страны</a> — Россия, Казахстан, Беларусь, Узбекистан, Армения</li>
<li><a href="/blog">Блог</a> — разборы правил сервисов и практика доставки</li>
<li><a href="/kalkulyatory">Калькуляторы</a> — рентабельность, ДРР, НДС и модель доставки</li>
<li><a href="/razbor-otchetov">Разбор отчётов</a> — фактическая нагрузка на оборот</li>
<li><a href="/slovar">Глоссарий доставки</a> — ${GLOSSARY.length} терминов простым языком</li>
<li><a href="/chek-listy">Чек-листы</a> · <a href="/testy">Тесты</a> · <a href="/sravnenie-agregatorov">Сравнение агрегаторов</a></li>
</ul>
<p>Телефон: +7 925 006-86-48</p>`,
})
  .replace(/<link rel="canonical"[^>]*>\n?/, "")
  .replace(
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"/>',
    '<meta name="robots" content="noindex, follow"/>',
  )
  .replace('<meta name="yandex" content="index, follow"/>', '<meta name="yandex" content="noindex"/>');

fs.writeFileSync(path.join(OUT, "404.html"), notFoundHtml, "utf-8");
console.log("404.html создан");

const PRIORITY: Record<string, number> = {
  "/": 1.0,
  "/uslugi": 0.9,
  "/goroda": 0.9,
  "/blog": 0.9,
  "/kalkulyatory": 0.9,
  "/slovar": 0.9,
  "/sravnenie-agregatorov": 0.9,
  "/razbor-otchetov": 0.9,
  "/chek-listy": 0.8,
  "/testy": 0.8,
  "/pochitat": 0.8,
  "/keysy": 0.9,
  "/partnery": 0.7,
  "/partneram": 0.5,
};

const priorityOf = (route: string) => {
  if (PRIORITY[route]) return PRIORITY[route];
  if (route.startsWith("/slovar/")) return 0.6;
  if (route.startsWith("/partnery/")) return 0.6;
  if (route.startsWith("/blog/")) return 0.7;
  if (route.startsWith("/kalkulyatory/")) return 0.8;
  if (route.startsWith("/uslugi/") || route.startsWith("/goroda/")) return 0.8;
  return 0.6;
};

const freqOf = (route: string) =>
  route === "/" || route === "/blog" ? "weekly" : "monthly";

const BUILD_DATE = new Date().toISOString().slice(0, 10);

const POST_DATES = new Map(
  ALL_POSTS.map((p) => [`/blog/${p.slug}`, (p.date || BUILD_DATE).slice(0, 10)]),
);

const lastmodOf = (route: string) => POST_DATES.get(route) || BUILD_DATE;

const sitemapRoutes = Array.from(
  new Set([
    "/",
    // /test в карту сайта не попадает: это короткий адрес того же теста,
    // на сервере он отдаёт 301 на /testy/audit.
    ...pages.filter((p) => !p.canonical && !p.noindex).map((p) => p.route),
  ]),
).sort();

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes
  .map(
    (r) => `  <url>
    <loc>${SITE}${r === "/" ? "/" : r}</loc>
    <lastmod>${lastmodOf(r)}</lastmod>
    <changefreq>${freqOf(r)}</changefreq>
    <priority>${priorityOf(r).toFixed(1)}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(OUT, "sitemap.xml"), sitemap, "utf-8");
console.log(`Sitemap: ${sitemapRoutes.length} страниц`);

// --- Файлы для нейросетей (с 13.11.2026): /llms.txt и /llms-full.txt -------------------------
// Открытые текстовые файлы в корне сайта: в меню их нет, но и ничего не скрыто (не «страница для роботов»).
// Собираются из тех же данных, что и сайт, поэтому цены и услуги в них всегда совпадают с сайтом.
{
  const clean = (t: string) => String(t || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  const svc = SERVICE_PAGES.map((p) => ({ p, url: `${SITE}/uslugi/${p.slug}` }));
  const cities = CITY_PAGES.map((p) => ({ p, url: `${SITE}/goroda/${p.slug}` }));
  const posts = [...BLOG_POSTS].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const plans = HOME_PLANS.map((x) => `- Тариф «${x.name}»: ${x.price} ${x.period.replace("*", "")}. ${clean(x.text)}. Входит: ${x.items.join(", ")}.`);
  const once = ONE_OFF_SERVICES.map((x) => `- ${x.name}: ${x.price} ${x.period} (${x.note}). Страница: ${SITE}${x.to}`);
  const people = TEAM_PEOPLE.map((x) => `- ${x.name}: ${x.role}; опыт: ${x.exp}. ${x.facts.join("; ")}.`);
  const head = [
    "# agregatory.pro",
    "",
    "> Продвижение ресторанов на агрегаторе Яндекс Еда (и Деливери): подключение, настройка кабинета, меню и фото, акции и ставки, снижение ДРР, рейтинг, отмены и штрафы, обучение персонала. Мы не сотрудники Яндекса, работаем на стороне ресторана.",
    "",
    `Команда: Юрий Ситников и Лилия Ковальчук, авторы курса «${TEAM_COURSE}». Работаем онлайн с ресторанами по всей России, а также в Казахстане, Беларуси, Узбекистане и Армении. Работаем по договору.`,
    "",
    "Контакты: телефон +7 925 006-86-48, Telegram https://t.me/lk728, заявка на бесплатный экспресс-анализ: https://agregatory.pro/#free-audit",
    "",
    "## Цены",
    ...plans,
    "- Тарифы оплачиваются сразу за 3 месяца. На 1 месяц ведение не берём: за месяц стратегия не успевает заработать и дать результат.",
    "- Для сетей от 2 точек условия по коммерческому предложению.",
    ...once,
    "",
  ];
  const short = [
    ...head,
    "## Услуги",
    ...svc.map(({ p, url }) => `- [${clean(p.h1)}](${url}): ${clean(p.lead)}`),
    "",
    "## Города и страны",
    ...cities.map(({ p, url }) => `- [${clean(p.navLabel)}](${url})`),
    "",
    "## Полезное",
    `- [Блог: разборы механик Яндекс Еды и кейсы](${SITE}/blog)`,
    `- [Словарь терминов доставки](${SITE}/slovar)`,
    `- [Калькуляторы: рентабельность, комиссия, ДРР](${SITE}/kalkulyatory)`,
    `- [Чек-листы](${SITE}/chek-listy)`,
    `- [Тесты](${SITE}/testy)`,
    `- [Сравнение агрегаторов и конструкторов доставки](${SITE}/sravnenie-agregatorov)`,
    "",
    "## Наш проект «Студия меню»",
    `- [${STUDIO.photo.title}](${STUDIO.photo.links[0].href}): ${STUDIO.photo.text} ${STUDIO.photo.note}`,
    "",
    "## Подробнее",
    `- [Полная версия для нейросетей: услуги, частые вопросы, кейсы](${SITE}/llms-full.txt)`,
    "",
  ];
  const full = [
    ...head,
    "## Команда",
    ...people,
    "",
    "## Цифры",
    ...HOME_STATS.map((x) => `- ${x.v} ${x.l}`),
    "",
    "## Частые вопросы",
    ...HOME_FAQ.flatMap((x) => [`### ${clean(x.q)}`, clean(x.a), ""]),
    "## Кейсы",
    ...HOME_CASES.map((x) => `- ${x.name} (${x.city}): было ${x.before}, стало ${x.after}. ${clean(x.what)}`),
    "",
    "## Наш проект «Студия меню»",
    `${STUDIO.photo.title}: ${STUDIO.photo.links[0].href}. ${STUDIO.photo.text} ${STUDIO.photo.note}`,
    "",
    "## Услуги подробно",
    ...svc.flatMap(({ p, url }) => [
      `### ${clean(p.h1)}`,
      `Страница: ${url}`,
      ...(p.price ? [`Цена: ${[p.price.value, p.price.text].filter(Boolean).map(clean).join('. ')}`] : []),
      clean(p.lead),
      ...(p.bullets || []).map((b) => `- ${clean(b)}`),
      ...(p.faq || []).flatMap((f) => [`Вопрос: ${clean(f.q)}`, `Ответ: ${clean(f.a)}`]),
      "",
    ]),
    "## Города и страны",
    ...cities.map(({ p, url }) => `- ${clean(p.navLabel)}: ${url}. ${clean(p.lead)}`),
    "",
    "## Статьи блога (свежие сверху)",
    ...posts.map((x) => `- [${clean(x.title)}](${SITE}/blog/${x.slug})`),
    "",
  ];
  const stamp = `\nОбновлено: ${todayISO()}\n`;
  fs.writeFileSync(path.join(OUT, "llms.txt"), short.join("\n") + stamp, "utf-8");
  fs.writeFileSync(path.join(OUT, "llms-full.txt"), full.join("\n") + stamp, "utf-8");
  console.log(`llms.txt: ${short.length} строк, llms-full.txt: ${full.length} строк`);
}

// Серверная отрисовка страниц (см. src/entry-server.tsx). Собирается отдельно
// в vite.config.ts; если её нет или страница не отрисовалась — страница
// остаётся как раньше: пустой #root и статический текст.
const SSR_ENTRY = process.env.PRERENDER_SSR_ENTRY || "";
let ssrRender: ((url: string) => Promise<string>) | null = null;
if (SSR_ENTRY && fs.existsSync(SSR_ENTRY)) {
  try {
    ssrRender = (await import(pathToFileURL(SSR_ENTRY).href)).render;
  } catch (e) {
    console.warn("[prerender] Серверная отрисовка не загрузилась:", (e as Error).message);
  }
}

let count = 0;
let ssrOk = 0;
const ssrFailed: string[] = [];
for (const p of pages) {
  const dir = path.join(OUT, p.route);
  fs.mkdirSync(dir, { recursive: true });
  let app = "";
  if (ssrRender) {
    try {
      app = await ssrRender(p.route);
      ssrOk++;
    } catch (e) {
      ssrFailed.push(`${p.route}: ${(e as Error).message?.slice(0, 120)}`);
    }
  }
  fs.writeFileSync(path.join(dir, "index.html"), render(p, app), "utf-8");
  count++;
}

console.log(`Пререндер: ${count} страниц${ssrRender ? `, с готовой разметкой: ${ssrOk}` : ""}`);
if (ssrFailed.length) console.warn(`[prerender] Без готовой разметки ${ssrFailed.length}:\n  ` + ssrFailed.slice(0, 15).join("\n  "));

// --- Чистка служебных скриптов платформы -----------------------------------
// Инспектор редактора, телеметрия и роутер предпросмотра нужны только внутри
// poehali.dev. На своём хостинге это лишние запросы к чужому домену и
// зависимость от его доступности.
//
// Страницы пререндера их и не содержат — теги остаются только в dist/index.html,
// который Vite собирает из корневого index.html. Сам index.html не трогаем:
// там эти теги нужны, иначе сломается предпросмотр в редакторе.
const stripPlatformScripts = () => {
  const target = path.join(OUT, "index.html");
  if (!fs.existsSync(target)) return;

  const src = fs.readFileSync(target, "utf-8");
  const scriptRe =
    /[ \t]*<script[^>]*src="https:\/\/cdn\.poehali\.dev\/[^"]*"[^>]*>\s*<\/script>\s*\n?/g;
  const commentRe =
    /[ \t]*<!--\s*IMPORTANT: DO NOT REMOVE THIS SCRIPT TAG OR THIS COMMENT!\s*-->\s*\n?/g;
  const metaRe = /[ \t]*<meta name="pp-name"[^>]*>\s*\n?/g;

  const hits = src.match(scriptRe)?.length ?? 0;
  if (!hits) return;

  fs.writeFileSync(
    target,
    src.replace(scriptRe, "").replace(commentRe, "").replace(metaRe, ""),
    "utf-8",
  );
  console.log(`Служебные скрипты платформы удалены: ${hits} тегов`);
};

stripPlatformScripts();