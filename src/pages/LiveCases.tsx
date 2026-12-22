import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "@/components/ui/icon";
import Header from "@/components/landing/Header";
import LeadForm from "@/components/landing/LeadForm";
import Contacts from "@/components/landing/Contacts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import useSeo from "@/hooks/use-seo";
import {
  LIVE_CASE_GROUPS,
  LIVE_CASES_COUNT,
  LIVE_CASES_PERIOD,
  type LiveCase,
} from "@/data/live-cases";
import { reachGoal } from "@/lib/metrika";

export const LIVE_CASES_TITLE =
  "Живые кейсы: скриншоты из кабинета Яндекс Еды | agregatory.pro";
export const LIVE_CASES_DESCRIPTION =
  "Скриншоты статистики ресторанов, которые мы ведём на Яндекс Еде: выручка, заказы, продвижение и ДРР, постоянные гости, рейтинг и место в выдаче за 12 месяцев.";

const LiveCasesPage = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState<LiveCase | null>(null);

  useSeo({
    title: LIVE_CASES_TITLE,
    description: LIVE_CASES_DESCRIPTION,
    path: pathname,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: "https://agregatory.pro/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Живые кейсы",
            item: "https://agregatory.pro/keysy",
          },
        ],
      },
    ],
  });

  return (
    <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <div id="top">
        <Header />
        <section className="px-5 pb-6 pt-8 md:px-14 md:pb-10 md:pt-16">
          <nav
            aria-label="Хлебные крошки"
            className="mb-6 md:mb-8 flex items-center gap-2 text-[max(12px,0.85em)] text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">
              главная
            </Link>
            <Icon name="ChevronRight" size={14} />
            <span className="text-foreground">живые кейсы</span>
          </nav>
          <h1 className="max-w-[18ch] font-display text-[23px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[62px]">
            Живые кейсы: скриншоты из&nbsp;кабинета
          </h1>
          <p className="mt-6 max-w-[680px] text-[1.08em] leading-snug text-muted-foreground">
            {LIVE_CASES_COUNT} скриншотов статистики ресторанов, которые мы ведём на Яндекс Еде.
            Период везде один: 12 месяцев, {LIVE_CASES_PERIOD}, в сравнении с предыдущими 12
            месяцами.
          </p>
          <p className="mt-3 max-w-[680px] text-[max(12px,0.92em)] leading-snug text-muted-foreground">
            Красная обводка добавлена нами, цифры не менялись. Там, где ресторан нельзя называть,
            вместо названия стоит «Ресторан».
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {LIVE_CASE_GROUPS.map((g) => (
              <a
                key={g.id}
                href={`#${g.id}`}
                className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-[max(12px,0.88em)] transition-colors hover:border-foreground"
              >
                {g.title} <span className="text-muted-foreground">{g.items.length}</span>
              </a>
            ))}
          </div>
        </section>
      </div>

      {LIVE_CASE_GROUPS.map((g) => (
        <section key={g.id} id={g.id} className="scroll-mt-24 px-5 pb-10 md:px-14 md:pb-16">
          <h2 className="font-display text-[1.5em] font-semibold tracking-[-0.02em] md:text-[2em]">
            {g.title}
          </h2>
          <p className="mt-2 max-w-[640px] leading-snug text-muted-foreground">{g.lead}</p>
          <div className="mt-5 grid gap-3 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {g.items.map((c) => (
              <figure
                key={c.img}
                className="flex flex-col overflow-hidden rounded-[28px] bg-surface text-cream"
              >
                <button
                  type="button"
                  aria-label={`Открыть скриншот крупно: ${c.title}`}
                  onClick={() => {
                    setOpen(c);
                    reachGoal("live_case_open", { case: c.img });
                  }}
                  className="block aspect-[1211/650] cursor-zoom-in overflow-hidden bg-white"
                >
                  <img
                    src={c.img}
                    alt={c.title}
                    width={c.w}
                    height={c.h}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </button>
                <figcaption className="p-4 md:p-6">
                  <h3 className="font-display text-[1.15em] font-semibold leading-tight tracking-[-0.02em]">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-[0.95em] leading-relaxed text-cream-muted">{c.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-h-[92vh] w-[96vw] max-w-[1280px] overflow-auto p-3 md:p-5">
          <DialogTitle className="pr-8 font-display text-[1.1em]">{open?.title}</DialogTitle>
          <DialogDescription>{open?.text}</DialogDescription>
          {open && (
            <img
              src={open.img}
              alt={open.title}
              width={open.w}
              height={open.h}
              className="h-auto w-full rounded-lg bg-white"
            />
          )}
        </DialogContent>
      </Dialog>

      <LeadForm />
      <Contacts />
    </main>
  );
};

export default LiveCasesPage;
