import { useRef } from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/icon";
import { HOME_LIVE_CASES, LIVE_CASES_COUNT } from "@/data/live-cases";
import { reachGoal } from "@/lib/metrika";

// Карусель скриншотов из кабинета на главной: лента с привязкой к карточке,
// листается пальцем, стрелками на экране и клавишами влево и вправо.
const LiveCasesStrip = () => {
  const track = useRef<HTMLDivElement>(null);

  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const step = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 320;
    el.scrollBy({ left: dir * (step + 16), behavior: "smooth" });
  };

  return (
    <div id="live-cases" className="reveal mt-10 scroll-mt-6 border-t border-cream/25 pt-8 md:mt-20 md:pt-14">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h3 className="font-display text-[22px] font-semibold leading-[.95] tracking-[-0.03em] md:text-[44px]">
            живые кейсы
            <span className="block text-brand">скриншоты из&nbsp;кабинета</span>
          </h3>
          <p className="mt-3 max-w-[520px] leading-snug text-cream-muted">
            Статистика ресторанов, которые мы ведём, прямо из кабинета Яндекс Еды. Главные цифры
            обведены красным.
          </p>
        </div>
        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            aria-label="Предыдущий скриншот"
            onClick={() => move(-1)}
            className="grid h-12 w-12 place-items-center rounded-xl border border-cream/30 transition-colors hover:bg-brand hover:text-foreground"
          >
            <Icon name="ChevronLeft" size={20} />
          </button>
          <button
            type="button"
            aria-label="Следующий скриншот"
            onClick={() => move(1)}
            className="grid h-12 w-12 place-items-center rounded-xl border border-cream/30 transition-colors hover:bg-brand hover:text-foreground"
          >
            <Icon name="ChevronRight" size={20} />
          </button>
        </div>
      </div>

      <div
        ref={track}
        tabIndex={0}
        role="region"
        aria-label="Живые кейсы: скриншоты из кабинета"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
        className="-mx-5 mt-6 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:-mx-14 md:mt-10 md:scroll-px-14 md:gap-4 md:px-14"
      >
        {HOME_LIVE_CASES.map((c) => (
          <Link
            key={c.img}
            to={`/keysy#${c.group}`}
            onClick={() => reachGoal("live_case_home_click", { case: c.img })}
            className="group flex w-[84%] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border border-cream/20 transition-colors hover:border-brand sm:w-[420px] lg:w-[460px]"
          >
            <span className="block aspect-[1211/650] overflow-hidden bg-white">
              <img
                src={c.img}
                alt={c.title}
                width={c.w}
                height={c.h}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </span>
            <span className="block p-4 md:p-5">
              <span className="block font-display text-[1.1em] font-semibold leading-tight tracking-[-0.02em]">
                {c.title}
              </span>
              <span className="mt-2 block text-[max(12px,0.92em)] leading-snug text-cream-muted">
                {c.text}
              </span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-6 flex justify-center md:mt-8">
        <Link
          to="/keysy"
          onClick={() => reachGoal("live_cases_all_click")}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-7 py-4 font-medium text-foreground transition-transform hover:-translate-y-0.5"
        >
          все живые кейсы: {LIVE_CASES_COUNT} скриншотов
          <Icon name="ArrowRight" size={18} />
        </Link>
      </div>
    </div>
  );
};

export default LiveCasesStrip;
