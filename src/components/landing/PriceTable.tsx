import { Link } from "react-router-dom";
import { HOME_PLANS } from "@/data/home";
import { ONE_OFF_SERVICES } from "@/data/one-off";

// Таблица вверху /uslugi: два тарифа и разовые услуги из one-off.ts.
// Остальные направления входят в тарифы и отдельно не продаются.

export const PRICE_ROWS = [
  ...HOME_PLANS.map((p) => ({
    name: `Тариф «${p.name}»`,
    kind: p.tag,
    price: p.price,
    period: "в месяц за 1 точку, оплата сразу за 3 месяца",
    to: "/#pricing",
  })),
  ...ONE_OFF_SERVICES.map((s) => ({
    name: s.name,
    kind: s.note,
    price: s.price,
    period: s.period,
    to: s.to,
  })),
];

export const PRICE_NOTE =
  "Тарифы оплачиваются сразу за 3 месяца. На 1 месяц ведение не берём: за месяц стратегия не успевает заработать и дать результат. Без тарифа можно заказать меню для доставки, пакет фото блюд, консультации, аудит, курс для команды и проектную работу. Остальные направления ниже входят в тарифы сопровождения, отдельно мы их не продаём. Для сетей от 2 точек условия по коммерческому предложению.";

const PriceTable = () => (
  <section className="px-5 pb-10 md:px-14 md:pb-16">
    <h2 className="font-display text-[1.5em] font-semibold tracking-[-0.02em] md:text-[2.2em]">сколько стоит</h2>
    <div className="mt-5 overflow-x-auto rounded-[24px] bg-surface text-cream">
      <table className="w-full text-left text-[max(12px,0.94em)]">
        <thead className="text-cream-muted">
          <tr>
            <th scope="col" className="px-5 py-4 font-medium md:px-7">Что</th>
            <th scope="col" className="hidden px-5 py-4 font-medium md:table-cell">Для кого</th>
            <th scope="col" className="px-5 py-4 font-medium md:px-7">Цена</th>
          </tr>
        </thead>
        <tbody>
          {PRICE_ROWS.map((r) => (
            <tr key={r.name} className="border-t border-cream/10">
              <td className="px-5 py-4 font-semibold md:px-7">
                <Link to={r.to} className="hover:text-brand">
                  {r.name}
                </Link>
                <span className="mt-1 block text-[0.94em] font-normal leading-snug text-cream-muted md:hidden">{r.kind}</span>
              </td>
              <td className="hidden px-5 py-4 text-cream-muted md:table-cell">{r.kind}</td>
              <td className="px-5 py-4 text-right align-top md:px-7 md:text-left">
                <span className="block whitespace-nowrap font-display font-semibold text-brand md:inline">{r.price}</span>{" "}
                <span className="text-[0.94em] text-cream-muted">{r.period}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className="mt-4 max-w-[760px] leading-snug text-muted-foreground">{PRICE_NOTE}</p>
  </section>
);

export default PriceTable;
