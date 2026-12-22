import { Link } from "react-router-dom";
import { HOME_PROMO } from "@/data/home";
import useReveal from "@/hooks/use-reveal";
import { SWIPE, SWIPE_ITEM } from "./swipe";

/** «Продвижение на Яндекс Еде»: что делаем по месяцам. Тексты в data/home.ts, их же берёт пререндер. */
const PromoSteps = () => {
  const ref = useReveal<HTMLElement>();

  return (
    <section id="prodvizhenie" ref={ref} className="scroll-mt-4 px-5 pb-10 md:px-14 md:pb-28">
      <div className="reveal mb-6 flex flex-col justify-between gap-6 md:mb-12 lg:flex-row lg:items-end">
        <h2 className="font-display text-[24px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[64px]">
          продвижение
          <span className="block text-muted-foreground md:pl-[1.2em]">на&nbsp;Яндекс Еде</span>
        </h2>
        <p className="max-w-[440px] text-[1.1em] leading-snug">{HOME_PROMO.lead}</p>
      </div>

      <ol className={`${SWIPE} md:grid-cols-2 md:gap-4 xl:grid-cols-4`}>
        {HOME_PROMO.steps.map((s, i) => {
          const light = i % 2 === 1;
          return (
            <li
              key={s.when}
              style={{ transitionDelay: `${i * 90}ms` }}
              className={`${SWIPE_ITEM} reveal flex flex-col rounded-[28px] p-7 md:p-8 ${
                light ? "bg-pale text-foreground" : "bg-surface text-cream"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-[max(12px,0.82em)] font-semibold ${
                    light ? "bg-foreground text-brand" : "bg-brand text-foreground"
                  }`}
                >
                  {s.when}
                </span>
                <span
                  className={`font-display text-[1.1em] font-semibold ${light ? "text-foreground/70" : "text-cream-muted"}`}
                >
                  0{i + 1}
                </span>
              </div>

              <h3 className="mt-5 font-display text-[1.3em] font-semibold leading-[1.05] tracking-[-0.025em] md:mt-7 md:text-[1.5em]">
                {s.title}
              </h3>
              <p
                className={`mt-4 flex-1 text-[0.94em] leading-relaxed ${light ? "text-foreground/80" : "text-cream-muted"}`}
              >
                {s.text}
              </p>

              <p
                className={`mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t pt-4 text-[max(12px,0.94em)] md:mt-7 md:pt-6 ${
                  light ? "border-foreground/20" : "border-cream/20"
                }`}
              >
                {s.links.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`inline-flex min-h-[24px] items-center py-0.5 underline underline-offset-4 ${
                      light
                        ? "decoration-foreground/40 hover:decoration-foreground"
                        : "text-brand decoration-brand/50 hover:decoration-brand"
                    }`}
                  >
                    {l.label}
                  </Link>
                ))}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default PromoSteps;
