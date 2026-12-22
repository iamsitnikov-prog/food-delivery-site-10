import { Link } from "react-router-dom";
import { ONE_OFF_SERVICES } from "@/data/one-off";
import Icon from "@/components/ui/icon";
import { nbsp } from "@/lib/typo";
import usePayEnabled from "@/hooks/use-pay-enabled";

const N = ONE_OFF_SERVICES.length;

const btn =
  "relative z-10 inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-[max(13px,0.95em)] font-medium text-background transition-transform hover:-translate-y-0.5";

/** Разовые услуги под тарифами на главной: карточка ведёт на страницу услуги,
    кнопка в ней на оплату (просьба Юрия 23.12.2026) или, у проектной работы, к форме заявки. */
const OneOffServices = () => {
  const payEnabled = usePayEnabled();
  return (
    <div id="razovye-uslugi" className="mt-10 scroll-mt-4 md:mt-16">
      <h3 className="font-display text-[1.5em] font-semibold leading-tight tracking-[-0.025em] md:text-[2.2em]">
        разовые услуги
      </h3>
      <p className="mt-2 max-w-[560px] leading-snug text-muted-foreground">
        Можно заказать без тарифа, когда нужна одна конкретная работа.
      </p>
      <ul className="mt-5 grid gap-3 md:mt-8 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
        {ONE_OFF_SERVICES.map((s, i) => (
          <li
            key={s.name}
            className={`relative flex h-full flex-col rounded-[20px] bg-pale p-4 transition-transform duration-500 hover:-translate-y-1 md:rounded-[24px] md:p-6 ${
              // Последняя карточка не должна висеть одна в ряду: растягиваем её на весь ряд.
              i === N - 1 ? `${N % 2 === 1 ? "md:col-span-2" : ""} ${N % 3 === 1 ? "lg:col-span-3" : N % 3 === 2 ? "lg:col-span-2" : "lg:col-span-1"}` : ""
            }`}
          >
            <span className="flex items-start justify-between gap-3">
              <Link
                to={s.to}
                className="font-display text-[1.1em] font-semibold leading-tight after:absolute after:inset-0 after:rounded-[inherit] md:text-[1.2em]"
              >
                {s.name}
              </Link>
              <Icon name={s.icon} size={20} className="shrink-0" />
            </span>
            <span className="mt-2 flex-1 text-[0.95em] leading-snug text-foreground/75">{nbsp(s.note)}</span>
            <span className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="whitespace-nowrap font-display text-[1.4em] font-semibold leading-none tracking-[-0.03em]">
                  {s.price}
                </span>
                <span className="text-[max(12px,0.88em)] text-foreground/70">{s.period}</span>
              </span>
              {s.pay ? (
                payEnabled && (
                  <Link to={`/oplata?usluga=${s.pay}`} className={btn}>
                    <Icon name="CreditCard" size={16} /> оплатить
                  </Link>
                )
              ) : (
                <a href="#lead" className={btn}>
                  оставить заявку
                </a>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default OneOffServices;
