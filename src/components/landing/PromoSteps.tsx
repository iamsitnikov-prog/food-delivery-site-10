import { Link } from "react-router-dom";
import { HOME_PROMO } from "@/data/home";
import useReveal from "@/hooks/use-reveal";

/** «Продвижение на Яндекс Еде»: что делаем по месяцам. Тексты в data/home.ts, их же берёт пререндер. */
const PromoSteps = () => {
  const ref = useReveal<HTMLElement>();

  return (
    <section id="prodvizhenie" ref={ref} className="scroll-mt-4 px-5 pb-10 md:px-14 md:pb-28">
      <div className="reveal mb-6 flex flex-col justify-between gap-6 md:mb-12 lg:flex-row lg:items-end">
        <h2 className="font-display text-[24px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[64px]">
          продвижение
          <span className="block md:pl-[1.2em] text-muted-foreground">на&nbsp;Яндекс Еде</span>
        </h2>
        <p className="max-w-[440px] text-[1.1em] leading-snug">{HOME_PROMO.lead}</p>
      </div>

      <ol className="border-t border-primary/25">
        {HOME_PROMO.steps.map((s) => (
          <li
            key={s.when}
            className="reveal grid gap-2 border-b border-primary/25 py-6 md:grid-cols-[180px_1fr] md:gap-x-10 md:py-8 lg:grid-cols-[220px_minmax(0,380px)_1fr]"
          >
            <span className="text-[0.94em] text-muted-foreground md:row-span-2 lg:row-span-1">{s.when}</span>
            <h3 className="font-display text-[1.3em] font-semibold leading-[1.1] tracking-[-0.02em] md:text-[1.5em]">
              {s.title}
            </h3>
            <div>
              <p className="max-w-[640px] leading-relaxed">{s.text}</p>
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[max(12px,0.94em)]">
                {s.links.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    className="inline-flex min-h-[24px] items-center py-0.5 underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
                  >
                    {l.label}
                  </Link>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default PromoSteps;
