import { Link } from "react-router-dom";
import type { PostBlock } from "@/data/post-index";
import Icon from "@/components/ui/icon";
import StudioBlock from "@/components/shared/StudioBlock";
import { INTERLINKS } from "@/data/interlinks";
import { partnerGoByUrl } from "@/data/partners";

type Node = string | JSX.Element;

const linkify = (text: string, currentSlug: string, used: Set<string>): Node[] => {
  // Дата по UTC, как в пререндере: на статьи с будущей датой ссылку не ставим.
  const today = new Date().toISOString().slice(0, 10);
  const targets = INTERLINKS.filter(
    (l) => l.slug !== currentSlug && !used.has(l.slug) && (!l.from || l.from <= today),
  );
  if (!targets.length) return [text];

  let best: { idx: number; slug: string; phrase: string; to: string } | null = null;
  for (const t of targets) {
    const idx = text.toLowerCase().indexOf(t.phrase.toLowerCase());
    if (idx === -1) continue;
    if (!best || idx < best.idx)
      best = { idx, slug: t.slug, phrase: t.phrase, to: t.to ?? `/blog/${t.slug}` };
  }
  if (!best) return [text];

  const end = best.idx + best.phrase.length;
  const tail = text.slice(end).match(/^[а-яё]*/i)?.[0] ?? "";
  used.add(best.slug);

  return [
    text.slice(0, best.idx),
    <Link
      key={best.slug}
      to={best.to}
      // break-words: длинный анкор в узкой колонке телефона переносится,
      // а не уезжает за правый край страницы.
      className="break-words underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary"
    >
      {text.slice(best.idx, end) + tail}
    </Link>,
    ...linkify(text.slice(end + tail.length), currentSlug, used),
  ];
};

const PostBody = ({ blocks, slug = "" }: { blocks: PostBlock[]; slug?: string }) => {
  const used = new Set<string>();

  return (
  <div className="min-w-0 text-[1.06em]">
    {blocks.map((b, i) => {
      if (b.type === "h2")
        return (
          <h2
            key={i}
            id={b.id}
            className="mt-8 md:mt-14 scroll-mt-8 font-display text-[1.8em] font-semibold leading-tight tracking-[-0.03em] md:text-[2.3em]"
          >
            {b.text}
          </h2>
        );

      if (b.type === "h3")
        return (
          <h3 key={i} className="mt-9 font-display text-[1.25em] font-semibold tracking-[-0.02em] md:text-[1.45em]">
            {b.text}
          </h3>
        );

      if (b.type === "p")
        return (
          <p key={i} className="mt-5 leading-relaxed text-foreground/85">
            {linkify(b.text, slug, used)}
          </p>
        );

      if (b.type === "quote")
        return (
          <blockquote
            key={i}
            className="mt-8 rounded-[24px] bg-surface p-4 md:p-7 font-display text-[1.15em] font-medium leading-snug text-cream md:text-[1.3em]"
          >
            {b.text}
          </blockquote>
        );

      if (b.type === "summary")
        return (
          <aside key={i} className="mt-8 overflow-hidden rounded-[24px] border border-primary/25">
            <p className="bg-surface px-5 py-4 font-display font-semibold text-cream">Коротко</p>
            <ul>
              {b.items.map((item, n) => (
                <li
                  key={item}
                  className={`flex gap-3 px-5 py-4 text-[0.95em] leading-snug text-foreground/85 ${n ? "border-t border-primary/20" : ""}`}
                >
                  <Icon name="Check" size={18} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          </aside>
        );

      if (b.type === "steps")
        return (
          <figure key={i} className="mt-8 overflow-hidden rounded-[24px] border border-primary/25">
            {b.title && (
              <figcaption className="bg-surface px-5 py-4 font-display font-semibold text-cream">{b.title}</figcaption>
            )}
            {/* В ряд ставим не больше трёх шагов: четыре и пять в узкой колонке статьи сжимаются до столбика букв. Ряд включаем с xl: на планшете колонка статьи слишком узкая и для трёх. */}
            <ol className={`flex flex-col ${b.items.length <= 3 ? "xl:flex-row" : ""}`}>
              {b.items.map((s, n) => (
                <li
                  key={s.title}
                  className={`min-w-0 flex-1 px-5 py-4 ${n ? `border-t border-primary/20 ${b.items.length <= 3 ? "xl:border-l xl:border-t-0" : ""}` : ""}`}
                >
                  <p className="flex items-center gap-2.5 font-medium leading-snug">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-[max(12px,0.85em)] font-semibold text-brand">
                      {n + 1}
                    </span>
                    <span className="min-w-0 break-words">{s.title}</span>
                    {n < b.items.length - 1 && b.items.length <= 3 && (
                      <Icon name="ArrowRight" size={17} className="ml-auto hidden shrink-0 text-foreground/50 xl:block" />
                    )}
                  </p>
                  {s.text && <p className="mt-2 break-words text-[0.95em] leading-snug text-foreground/80">{s.text}</p>}
                </li>
              ))}
            </ol>
          </figure>
        );

      if (b.type === "stat")
        return (
          <aside key={i} className="mt-8 flex flex-col overflow-hidden rounded-[24px] border border-primary/25 md:flex-row md:items-stretch">
            <span className="flex shrink-0 items-center bg-surface px-5 py-4 font-display text-[1.9em] font-semibold leading-none tracking-[-0.03em] text-brand md:px-7 md:text-[2.3em]">
              {b.value}
            </span>
            <span className="flex min-w-0 items-center break-words px-5 py-4 text-[0.95em] leading-snug text-foreground/85">{b.text}</span>
          </aside>
        );

      if (b.type === "offer")
        return (
          <aside key={i} className="mt-8 rounded-[24px] bg-surface p-4 text-cream md:p-7">
            <p className="font-display text-[1.25em] font-semibold leading-snug tracking-[-0.02em] md:text-[1.45em]">
              {b.title}
            </p>
            <p className="mt-3 leading-relaxed text-cream/80">{b.text}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to={b.url}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-[0.95em] font-medium text-foreground transition-transform hover:-translate-y-0.5"
              >
                {b.cta}
                <Icon name="ArrowRight" size={17} />
              </Link>
              {b.telegram && (
                <a
                  href="https://t.me/lk728"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-cream/30 px-5 py-3 text-[0.95em] font-medium text-cream transition-colors hover:border-cream/60"
                >
                  написать в Telegram
                  <Icon name="Send" size={17} />
                </a>
              )}
            </div>
          </aside>
        );

      if (b.type === "studio")
        return <StudioBlock key={i} kind={b.kind} source={`blog-text:${slug}`} className="mt-8" />;

      if (b.type === "partner")
        return (
          <aside key={i} className="mt-8 rounded-[24px] border border-primary/25 bg-pale p-4 md:p-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg bg-foreground px-3 py-1.5 text-[max(12px,0.75em)] font-medium uppercase tracking-wide text-brand">
                новое
              </span>
              <span className="text-[max(12px,0.85em)] text-foreground/70">инструмент, который мы советуем</span>
            </div>
            <p className="mt-4 leading-relaxed text-foreground/85">{b.text}</p>
            {/* Промокод и кнопка стоят в одном ряду одной высоты: раньше они были на разных отступах и «скакали». */}
            <div className="mt-5 flex flex-wrap items-stretch gap-3">
              {b.promo && (
                <div className="flex items-center gap-3 rounded-xl bg-foreground px-4 py-3">
                  <span className="text-[max(12px,0.78em)] uppercase tracking-wide text-brand/70">промокод</span>
                  <span className="font-display text-[1.1em] font-semibold leading-none text-brand">{b.promo}</span>
                </div>
              )}
              <a
                href={partnerGoByUrl(b.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-[0.95em] font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                {b.cta || `перейти в ${b.name}`}
                <Icon name="ArrowUpRight" size={17} />
              </a>
            </div>
          </aside>
        );

      if (b.type === "list")
        return (
          <ul key={i} className="mt-6 space-y-3">
            {b.items.map((item) => (
              <li key={item} className="flex gap-3 leading-relaxed text-foreground/85">
                <Icon name="Check" size={19} className="mt-1 shrink-0" />
                {/* min-w-0: без него длинная ссылка внутри flex не переносится
                    и уезжает за правый край на телефоне. */}
                <span className="min-w-0 break-words">{linkify(item, slug, used)}</span>
              </li>
            ))}
          </ul>
        );

      if (b.type === "numbered")
        return (
          <ol key={i} className="mt-6 space-y-4">
            {b.items.map((item, n) => (
              <li key={item} className="flex gap-3 md:gap-4 leading-relaxed text-foreground/85">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-[max(12px,0.85em)] font-semibold text-brand">
                  {n + 1}
                </span>
                <span className="min-w-0 break-words pt-0.5">{linkify(item, slug, used)}</span>
              </li>
            ))}
          </ol>
        );

      return (
        <div key={i} className="mt-8">
          <div className="overflow-x-auto rounded-[24px] border border-primary/25">
            <table className="w-full min-w-[520px] border-collapse text-left text-[0.95em]">
            <thead>
              <tr className="bg-surface text-cream">
                {b.head.map((h) => (
                  <th key={h} className="px-5 py-4 font-display font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={r} className="border-t border-primary/20">
                  {row.map((cell, c) => (
                    <td key={c} className={`px-5 py-4 align-top leading-snug ${c === 0 ? "font-medium" : "text-foreground/80"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-[max(12px,0.82em)] text-muted-foreground md:hidden">
            <Icon name="MoveHorizontal" size={14} />
            таблицу можно прокрутить вбок
          </p>
        </div>
      );
    })}
  </div>
  );
};

export default PostBody;