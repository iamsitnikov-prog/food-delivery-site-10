import { Link } from "react-router-dom";
import { ONE_OFF_SERVICES } from "@/data/one-off";
import Icon from "@/components/ui/icon";
import { nbsp } from "@/lib/typo";

/** Разовые услуги под тарифами на главной: строка целиком ведёт на страницу услуги. */
const OneOffServices = () => (
  <div id="razovye-uslugi" className="mt-10 scroll-mt-4 md:mt-16">
    <h3 className="font-display text-[1.5em] font-semibold leading-tight tracking-[-0.025em] md:text-[2.2em]">
      разовые услуги
    </h3>
    <p className="mt-2 max-w-[560px] leading-snug text-muted-foreground">
      Можно заказать без тарифа, когда нужна одна конкретная работа.
    </p>
    <ul className="mt-5 grid gap-3 md:mt-8 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
      {ONE_OFF_SERVICES.map((s) => (
        <li key={s.name}>
          <Link
            to={s.to}
            className="flex h-full flex-col rounded-[20px] bg-pale p-4 transition-transform duration-500 hover:-translate-y-1 md:rounded-[24px] md:p-6"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-display text-[1.1em] font-semibold leading-tight md:text-[1.2em]">{s.name}</span>
              <Icon name={s.icon} size={20} className="shrink-0" />
            </span>
            <span className="mt-2 flex-1 text-[0.95em] leading-snug text-foreground/75">{nbsp(s.note)}</span>
            <span className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="whitespace-nowrap font-display text-[1.4em] font-semibold leading-none tracking-[-0.03em]">
                {s.price}
              </span>
              <span className="text-[max(12px,0.88em)] text-foreground/70">{s.period}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default OneOffServices;
