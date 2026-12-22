import { Link, useLocation, useParams, Navigate } from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Icon from "@/components/ui/icon";
import Header from "@/components/landing/Header";
import LeadForm from "@/components/landing/LeadForm";
import CrossLinks from "@/components/landing/CrossLinks";
import TermsStrip from "@/components/glossary/TermsStrip";
import { termsForRoute } from "@/lib/term-matcher";
import StudioBlock from "@/components/shared/StudioBlock";
import Contacts from "@/components/landing/Contacts";
import Calculator from "@/components/calc/Calculator";
import CompareCalc from "@/components/calc/CompareCalc";
import useSeo from "@/hooks/use-seo";
import CalcSwitcher from "@/components/calc/CalcSwitcher";
import { VISIBLE_CALC_PAGES, getCalcPage } from "@/data/calculators";

const SITE = "https://agregatory.pro";

const CalculatorPage = () => {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const page = getCalcPage(slug || "");
  const termSlugs = page
    ? termsForRoute(
        `/kalkulyatory/${page.slug}`,
        `${page.h1} ${page.lead} ${page.intro.join(" ")} ${page.faq.map((f) => f.q + " " + f.a).join(" ")}`,
      )
    : [];

  useSeo({
    title: page?.title || "",
    description: page?.description || "",
    path: pathname,
    jsonLd: page
      ? [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Главная", item: `${SITE}/` },
              {
                "@type": "ListItem",
                position: 2,
                name: "Калькуляторы",
                item: `${SITE}/kalkulyatory`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: page.navLabel,
                item: `${SITE}/kalkulyatory/${page.slug}`,
              },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: page.faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]
      : undefined,
  });

  if (!page) return <Navigate to="/kalkulyatory" replace />;

  const others = VISIBLE_CALC_PAGES.filter((p) => p.slug !== page.slug);

  return (
    <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <div id="top">
        <Header />
        <section className="px-5 pb-7 pt-8 md:px-14 md:pb-14 md:pt-16">
          <nav
            aria-label="Хлебные крошки"
            className="mb-6 md:mb-8 flex flex-wrap items-center gap-2 text-[max(12px,0.85em)] text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">
              главная
            </Link>
            <Icon name="ChevronRight" size={14} />
            <Link to="/kalkulyatory" className="hover:text-foreground">
              калькуляторы
            </Link>
            <Icon name="ChevronRight" size={14} />
            <span className="text-foreground">{page.navLabel}</span>
          </nav>
          <h1 className="max-w-[20ch] font-display text-[27px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[56px]">
            {page.h1}
          </h1>
          <p className="mt-6 max-w-[620px] text-[1.08em] leading-snug text-muted-foreground">
            {page.lead}
          </p>
          <div className="mt-8">
            <CalcSwitcher active={page.slug} />
          </div>
        </section>
      </div>

      <section className="px-5 pb-10 md:px-14 md:pb-20">
        {page.mode === "compare" ? <CompareCalc /> : <Calculator mode={page.mode} />}
      </section>

      {/* Описание показателя и частые вопросы — в две колонки на десктопе,
          чтобы на широких экранах не было узкой колонки по центру. */}
      <section className="px-5 pb-11 md:px-14 md:pb-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
          <div className="lg:sticky lg:top-8 lg:self-start">
            <h2 className="font-display text-[1.6em] font-semibold leading-tight tracking-[-0.02em]">
              {page.navLabel}
            </h2>
            {page.intro.map((p) => (
              <p key={p} className="mt-4 text-[1.05em] leading-relaxed text-foreground/85">
                {p}
              </p>
            ))}
          </div>

          <div>
            <h2 className="font-display text-[27px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[48px]">
              частые
              <span className="pl-3 text-muted-foreground max-sm:pl-0 max-sm:before:content-['_']">вопросы</span>
            </h2>
            <Accordion type="single" collapsible defaultValue="q-0" className="mt-8 border-t border-primary/25">
              {page.faq.map((f, i) => (
                <AccordionItem key={f.q} value={`q-${i}`} className="border-b border-primary/25">
                  <AccordionTrigger className="py-6 text-left font-display text-[1.15em] font-semibold hover:no-underline md:text-[1.35em]">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 leading-relaxed text-muted-foreground">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      <section className="px-5 pb-11 md:px-14 md:pb-24">
        <StudioBlock kind="analytics" source={`calc:${page.slug}`} />
      </section>

      <section className="px-5 pb-11 md:px-14 md:pb-24">
        <h2 className="font-display text-[1.6em] font-semibold tracking-[-0.02em]">
          другие калькуляторы
        </h2>
        <div className="mt-6 grid gap-3 md:gap-4 md:grid-cols-2 lg:grid-cols-3">
          {others.map((o) => (
            <Link
              key={o.slug}
              to={`/kalkulyatory/${o.slug}`}
              className="rounded-[24px] bg-surface p-4 md:p-6 text-cream transition-transform hover:-translate-y-1"
            >
              <Icon name={o.icon} size={22} className="text-brand" />
              <h3 className="mt-3 font-display text-[1.15em] font-semibold leading-tight">
                {o.navLabel}
              </h3>
              <p className="mt-2 text-[0.92em] leading-snug text-cream-muted">{o.lead}</p>
            </Link>
          ))}
        </div>
      </section>

      <TermsStrip slugs={termSlugs} />

      <CrossLinks
        items={["reports", "audit", "calc"]}
        title="ещё"
        subtitle="полезное"
      />

      <LeadForm />
      <Contacts />
    </main>
  );
};

export default CalculatorPage;
