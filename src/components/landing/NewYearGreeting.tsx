import Icon from "@/components/ui/icon";
import { PEOPLE } from "@/data/team";

// Новогоднее поздравление партнёрам от Юрия и Лили (30.12.2026).
// Сайт пересобирается каждый день, поэтому после 14 января блок исчезнет сам.
const SHOW_UNTIL = "2027-01-15";

const NewYearGreeting = ({ className = "" }: { className?: string }) => {
  if (new Date().toISOString().slice(0, 10) >= SHOW_UNTIL) return null;

  return (
    <section id="new-year" aria-label="Поздравление с Новым годом" className={`px-5 md:px-14 ${className}`}>
      <div className="flex flex-col gap-5 rounded-[28px] bg-pale p-6 text-foreground md:flex-row md:items-center md:gap-10 md:p-10">
        <div className="flex shrink-0 items-center">
          {PEOPLE.map((p, i) => (
            <img
              key={p.name}
              src={p.photo}
              alt={p.name}
              width={400}
              height={400}
              loading="lazy"
              decoding="async"
              className={`h-16 w-16 rounded-full border-[3px] border-pale object-cover object-top md:h-24 md:w-24 ${i > 0 ? "-ml-4 md:-ml-6" : ""}`}
            />
          ))}
          <span className="-ml-3 flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-brand md:-ml-4 md:h-12 md:w-12">
            <Icon name="Sparkles" size={20} />
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-[1.6em] font-semibold leading-[1] tracking-[-0.03em] md:text-[2.4em]">
            с&nbsp;Новым годом, партнёры!
          </h2>
          <p className="mt-3 max-w-[760px] text-[1.05em] leading-snug text-foreground/80">
            Спасибо, что в&nbsp;этом году были рядом: доверяли нам, пробовали новое и&nbsp;росли вместе с&nbsp;нами.
            Пусть в&nbsp;2027&nbsp;году заказов будет больше, рейтинг выше, а&nbsp;гости возвращаются снова и&nbsp;снова.
          </p>
          <p className="mt-3 font-semibold">Юрий Ситников и&nbsp;Лилия Ковальчук</p>
        </div>
      </div>
    </section>
  );
};

export default NewYearGreeting;
