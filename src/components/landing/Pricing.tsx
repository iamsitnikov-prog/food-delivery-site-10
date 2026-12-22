import { HOME_PLANS as PLANS } from "@/data/home";
import { SWIPE, SWIPE_ITEM } from "./swipe";
import Icon from "@/components/ui/icon";
import useReveal from "@/hooks/use-reveal";
import OneOffServices from "./OneOffServices";


const Pricing = () => {
  const ref = useReveal<HTMLElement>();

  return (
    <section id="pricing" ref={ref} className="scroll-mt-4 px-5 py-10 md:px-14 md:py-28">
      <div className="reveal mb-6 md:mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <h2 className="font-display text-[24px] font-semibold leading-[.92] tracking-[-0.035em] md:text-[72px]">
          стоимость
          <span className="block pl-[1.2em] text-muted-foreground">услуг</span>
        </h2>
        <p className="max-w-[380px] text-[1.1em] leading-snug">
          Предлагаем тарифы для старта доставки с&nbsp;нуля или усиления текущих позиций ресторана на&nbsp;агрегаторе.
        </p>
      </div>

      <div className={`${SWIPE} md:gap-4 md:grid-cols-2`}>
        {PLANS.map((p, i) => (
          <article
            key={p.name}
            style={{ transitionDelay: `${i * 120}ms` }}
            className={`${SWIPE_ITEM} reveal flex flex-col rounded-[28px] p-6 md:p-7 transition-transform duration-500 hover:-translate-y-1 lg:p-10 ${
              p.accent ? "bg-pale text-foreground" : "bg-surface text-cream"
            }`}
          >
            <span
              className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[max(12px,0.82em)] font-semibold ${
                p.accent ? "bg-foreground text-brand" : "bg-brand text-foreground"
              }`}
            >
              <Icon name={p.accent ? "Rocket" : "TrendingUp"} size={16} />
              {p.tag}
            </span>

            <h3 className="mt-6 font-display text-[1.8em] font-semibold leading-[.95] tracking-[-0.03em] hyphens-auto break-words lg:text-[2.2em]">
              {p.name}
            </h3>
            <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="whitespace-nowrap font-display text-[2.2em] font-semibold leading-none tracking-[-0.03em] md:text-[3em]">
                {p.price}
              </span>
              <span className={`text-[max(12px,0.94em)] ${p.accent ? "text-foreground/70" : "text-cream-muted"}`}>
                {p.period}
              </span>
            </div>
            <p className={`mt-4 max-w-[400px] leading-snug ${p.accent ? "text-foreground/80" : "text-cream-muted"}`}>
              {p.text}
            </p>

            <ul
              className={`mt-8 flex-1 space-y-3 border-t pt-7 leading-snug ${
                p.accent ? "border-foreground/20" : "border-cream/20"
              }`}
            >
              {p.items.map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <Icon
                    name="Check"
                    size={18}
                    className={`mt-0.5 shrink-0 ${p.accent ? "text-foreground" : "text-brand"}`}
                  />
                  {t}
                </li>
              ))}
            </ul>

            <a
              href="#lead"
              className={`mt-8 inline-flex h-14 items-center justify-center rounded-xl font-medium transition-transform hover:-translate-y-0.5 ${
                p.accent ? "bg-foreground text-brand" : "bg-brand text-foreground"
              }`}
            >
              выбрать тариф
            </a>
          </article>
        ))}
      </div>

      <p className="reveal mt-6 text-[max(12px,0.82em)] text-muted-foreground">
        * Цена за одну точку (один ресторан на сервисе). Оплата сразу за 3 месяца: 75 000 ₽ по тарифу «для действующих» и 105 000 ₽ по тарифу «для новичков». На 1 месяц ведение не берём: за месяц стратегия не успевает заработать и дать результат. Для сетей от 2 точек условия по коммерческому предложению.
      </p>

      <OneOffServices />
    </section>
  );
};

export default Pricing;