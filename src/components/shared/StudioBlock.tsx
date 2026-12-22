import Icon from "@/components/ui/icon";
import { reachGoal } from "@/lib/metrika";
import { STUDIO, STUDIO_NAME, type StudioKind } from "@/data/studio";

/** Карточка нашего проекта «Ресторанная система». source: откуда клик (цель Метрики studio_click). */
const StudioBlock = ({ kind, source, className = "" }: { kind: StudioKind; source: string; className?: string }) => {
  const c = STUDIO[kind];
  return (
    <aside aria-label={STUDIO_NAME} className={`rounded-[24px] border border-primary/25 bg-pale p-4 md:p-7 ${className}`}>
      <div className="flex flex-wrap items-center gap-2.5 text-[max(12px,0.85em)]">
        <span className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3 py-1.5 font-medium text-brand">
          <Icon name={c.icon} size={15} />
          {STUDIO_NAME}
        </span>
        <span className="text-foreground/70">наш проект для ресторанов</span>
      </div>
      <p className="mt-4 font-display text-[1.25em] font-semibold leading-tight tracking-[-0.02em]">{c.title}</p>
      <p className="mt-2.5 max-w-[760px] leading-relaxed text-foreground/85">{c.text}</p>
      <p className="mt-2 max-w-[760px] text-[max(12px,0.9em)] leading-snug text-foreground/65">{c.note}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {c.links.map((l, i) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noopener"
            onClick={() => reachGoal("studio_click", { kind, source, href: l.href })}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[0.95em] font-medium transition-transform hover:-translate-y-0.5 ${
              i === 0 ? "bg-primary text-primary-foreground" : "border border-foreground/25"
            }`}
          >
            {l.label}
            <Icon name="ArrowUpRight" size={17} />
          </a>
        ))}
      </div>
    </aside>
  );
};

export default StudioBlock;
