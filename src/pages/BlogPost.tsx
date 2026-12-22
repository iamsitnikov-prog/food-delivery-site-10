import { useEffect, useMemo, useState } from "react";
import { nbsp } from "@/lib/typo";
import { Link, useParams, useLocation } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Icon from "@/components/ui/icon";
import Header from "@/components/landing/Header";
import LeadForm from "@/components/landing/LeadForm";
import CrossLinks from "@/components/landing/CrossLinks";
import TermsStrip from "@/components/glossary/TermsStrip";
import { termsForRoute } from "@/lib/term-matcher";
import Contacts from "@/components/landing/Contacts";
import PostBody from "@/components/blog/PostBody";
import PostAuthor from "@/components/blog/PostAuthor";
import PostFeedback from "@/components/blog/PostFeedback";
import ChannelsBlock from "@/components/shared/ChannelsBlock";
import StudioBlock from "@/components/shared/StudioBlock";
import { studioForPost } from "@/data/studio";
import { serviceForPost } from "@/data/post-services";
import RelatedPartners from "@/components/RelatedPartners";
import { partnerSectionsForPost } from "@/data/partner-crosslinks";
import useSeo from "@/hooks/use-seo";
import PageNotFound from "@/pages/PageNotFound";
import { isPreviewMode, isScheduled, visiblePosts, formatDate, exitPreview } from "@/lib/schedule";
import {
  POST_INDEX,
  findPostBrief,
  loadPost, getCachedPost,
  type BlogPost as FullPost,
} from "@/data/post-index";
import { PEOPLE } from "@/data/team";

const BlogPost = () => {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const brief = findPostBrief(slug);

  // Текст статьи — отдельным файлом: страница больше не тянет за собой
  // все 54 статьи блога.
  const [post, setPost] = useState<FullPost | null>(() => getCachedPost(slug));
  useEffect(() => {
    let alive = true;
    const cached = getCachedPost(slug);
    if (cached) {
      setPost(cached);
      return;
    }
    setPost(null);
    if (slug) {
      loadPost(slug).then((p) => {
        if (alive) setPost(p);
      });
    }
    return () => {
      alive = false;
    };
  }, [slug]);
  const termSlugs = post
    ? termsForRoute(
        `/blog/${post.slug}`,
        `${post.title} ${post.lead} ${post.description} ${JSON.stringify(post.blocks)} ${post.faq.map((f) => f.q + " " + f.a).join(" ")}`,
      )
    : [];

  const jsonLd = useMemo(() => {
    if (!post) return [];
    const url = `https://agregatory.pro${pathname}`;
    return [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.h1,
        description: post.description,
        datePublished: post.date,
        dateModified: post.date,
        ...(brief?.cover ? { image: `https://agregatory.pro/og/blog/${brief.slug}.jpg` } : {}),
        author: PEOPLE.map((p) => ({
          "@type": "Person",
          name: p.name,
          jobTitle: p.role,
          worksFor: { "@type": "Organization", name: "agregatory.pro" },
          ...(p.link ? { sameAs: [p.link.href] } : {}),
        })),
        publisher: {
          "@type": "Organization",
          name: "agregatory.pro",
          logo: { "@type": "ImageObject", url: "https://agregatory.pro/og-preview.jpg?v=3" },
        },
        mainEntityOfPage: url,
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: "https://agregatory.pro/" },
          { "@type": "ListItem", position: 2, name: "Блог", item: "https://agregatory.pro/blog" },
          { "@type": "ListItem", position: 3, name: post.h1, item: url },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: post.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ];
  }, [post, pathname]);

  useSeo({
    title: post?.title || "",
    description: post?.description || "",
    path: pathname,
    jsonLd,
    ogType: "article",
    publishedTime: post?.date,
    ogImage: brief?.cover ? `https://agregatory.pro/og/blog/${brief.slug}.jpg` : undefined,
  });

  if (!brief) return <PageNotFound />;

  // Пока текст едет, показываем шапку статьи из списка — в той же разметке
  // и на тех же местах, что и у готовой статьи. Иначе при подгрузке текста
  // заголовок прыгает, а браузер засчитывает сдвиг вёрстки (CLS).
  if (!post) {
    return (
      <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
        <div id="top">
          <Header />
          {null}
          <article className="mx-auto max-w-[1240px] px-5 pb-16 pt-12 md:px-14 md:pb-24 md:pt-16">
            <nav aria-label="Хлебные крошки" className="mb-6 md:mb-8 flex items-center gap-2 text-[max(12px,0.85em)] text-muted-foreground">
              <Link to="/" className="hover:text-foreground">
                главная
              </Link>
              <Icon name="ChevronRight" size={14} />
              <Link to="/blog" className="hover:text-foreground">
                блог
              </Link>
            </nav>
            <div className="flex flex-wrap items-center gap-3 md:gap-4 text-[max(12px,0.85em)] text-muted-foreground">
              <span className="rounded-lg bg-pale px-3 py-1.5 font-medium text-foreground">{brief.tag}</span>
              <span className="flex items-center gap-1.5">
                <Icon name="Clock" size={15} /> {brief.readTime}
              </span>
            </div>
            <h1 className="mt-6 max-w-[20ch] font-display text-[23px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[60px]">
              {brief.h1}
            </h1>
            <p className="mt-6 max-w-[760px] text-[1.15em] leading-snug text-muted-foreground">{brief.lead}</p>
          </article>
        </div>
      </main>
    );
  }

  const preview = isPreviewMode();
  const scheduled = isScheduled(post);
  if (scheduled && !preview) return <PageNotFound />;

  const rest = visiblePosts(POST_INDEX).filter((p) => p.slug !== post.slug);
  const sameTag = rest.filter((p) => p.tag === post.tag);
  const others = [...sameTag, ...rest.filter((p) => p.tag !== post.tag)].slice(0, 4);

  return (
    <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <div id="top">
        <Header />
        {scheduled && (
          <div className="mx-5 mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-5 py-4 text-cream md:mx-14">
            <Icon name="Clock" size={18} className="text-brand" />
            <span className="text-[0.95em]">
              Черновик. Статья появится на сайте {formatDate(post.date)} — сейчас её видите только вы.
            </span>
            <button
              type="button"
              onClick={exitPreview}
              className="ml-auto text-[max(12px,0.9em)] text-brand underline underline-offset-4"
            >
              выйти из предпросмотра
            </button>
          </div>
        )}

        <article className="mx-auto max-w-[1240px] px-5 pb-16 pt-12 md:px-14 md:pb-24 md:pt-16">
          <nav aria-label="Хлебные крошки" className="mb-6 md:mb-8 flex items-center gap-2 text-[max(12px,0.85em)] text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              главная
            </Link>
            <Icon name="ChevronRight" size={14} />
            <Link to="/blog" className="hover:text-foreground">
              блог
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-3 md:gap-4 text-[max(12px,0.85em)] text-muted-foreground">
            <span className="rounded-lg bg-pale px-3 py-1.5 font-medium text-foreground">{post.tag}</span>
            <span className="flex items-center gap-1.5">
              <Icon name="Clock" size={15} /> {post.readTime}
            </span>
          </div>

          <h1 className="mt-6 max-w-[20ch] font-display text-[23px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[60px]">
            {nbsp(post.h1)}
          </h1>
          <p className="mt-6 max-w-[760px] text-[1.15em] leading-snug text-muted-foreground">{post.lead}</p>

          <div className="mt-7 flex items-center gap-3">
            <div className="flex -space-x-3">
              {PEOPLE.map((p) => (
                <img
                  key={p.name}
                  src={p.photo}
                  alt={p.name}
                  width={400}
                  height={400}
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-10 rounded-full border-2 border-background object-cover object-top"
                />
              ))}
            </div>
            <span className="text-[max(12px,0.9em)] text-muted-foreground">
              {PEOPLE.map((p) => p.name).join(" и ")}
            </span>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16 lg:items-start">
            <div className="min-w-0">
              <PostBody blocks={post.blocks} slug={post.slug} />
              {(() => {
                const svc = serviceForPost(post.slug, post.tag);
                return (
                  <Link
                    to={svc.to}
                    className="group mt-12 flex items-center justify-between gap-4 rounded-[24px] border border-foreground/12 p-5 transition-colors hover:border-foreground/40 md:p-6"
                  >
                    <span className="min-w-0">
                      <span className="block text-[max(12px,0.8em)] uppercase tracking-wide text-muted-foreground">
                        поможем с этим
                      </span>
                      <span className="mt-1.5 block font-display text-[1.2em] font-semibold leading-tight">{svc.label}</span>
                      <span className="mt-1.5 block text-[max(12px,0.9em)] leading-snug text-muted-foreground">{svc.note}</span>
                    </span>
                    <Icon name="ArrowUpRight" size={22} className="shrink-0 text-foreground/60 transition-colors group-hover:text-foreground" />
                  </Link>
                );
              })()}
              {(() => {
                // Если карточка уже стоит в тексте статьи, внизу её не повторяем.
                const kind = post.blocks.some((b) => b.type === "studio") ? undefined : studioForPost(post.slug, post.tag);
                return kind ? <StudioBlock kind={kind} source={`blog:${post.slug}`} className="mt-6" /> : null;
              })()}
              <RelatedPartners sections={partnerSectionsForPost(post.slug, post.tag)} className="mt-10" narrow />
              <div className="mt-8">
                <ChannelsBlock source={`blog:${post.slug}`} />
              </div>
              <PostFeedback slug={post.slug} title={post.h1} />
              <PostAuthor />
            </div>

            <aside className="order-first rounded-[28px] bg-pale p-4 md:p-6 lg:order-last lg:sticky lg:top-8">
              <h2 className="font-display text-[1.1em] font-semibold">содержание</h2>
              <ol className="mt-4 space-y-2.5 text-[max(12px,0.9em)] leading-snug">
                {post.toc.map((t, i) => (
                  <li key={t.id} className="flex gap-2.5">
                    <span className="text-foreground/70">{i + 1}.</span>
                    <a href={`#${t.id}`} className="text-foreground/75 transition-colors hover:text-foreground">
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
              <a
                href="#lead"
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-[0.95em] font-medium text-primary-foreground"
              >
                бесплатный анализ
              </a>
              <Link
                to="/test"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-foreground/20 px-3 py-3.5 text-[0.92em] font-medium transition-colors hover:bg-foreground hover:text-brand"
              >
                <Icon name="ClipboardCheck" size={16} />
                тест за 3 минуты
              </Link>
              <Link
                to="/kalkulyatory"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-foreground/20 px-3 py-3.5 text-[0.92em] font-medium transition-colors hover:bg-foreground hover:text-brand"
              >
                <Icon name="Calculator" size={16} />
                калькуляторы
              </Link>
              <Link
                to="/slovar"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-foreground/20 px-3 py-3.5 text-[0.92em] font-medium transition-colors hover:bg-foreground hover:text-brand"
              >
                <Icon name="BookA" size={16} />
                глоссарий доставки
              </Link>
              <Link
                to="/sravnenie-agregatorov"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-foreground/20 px-3 py-3.5 text-[0.92em] font-medium transition-colors hover:bg-foreground hover:text-brand"
              >
                <Icon name="GitCompare" size={16} />
                сравнение агрегаторов
              </Link>
            </aside>
          </div>
        </article>
      </div>

      <section className="mx-auto max-w-[1240px] px-5 pb-11 md:px-14 md:pb-24">
        <h2 className="font-display text-[27px] font-semibold leading-[.95] tracking-[-0.035em] md:text-[48px]">
          частые
          <span className="pl-3 text-muted-foreground max-sm:pl-0 max-sm:before:content-['_']">вопросы</span>
        </h2>
        <Accordion type="single" collapsible defaultValue="q-0" className="mt-8 border-t border-primary/25">
          {post.faq.map((f, i) => (
            <AccordionItem key={f.q} value={`q-${i}`} className="border-b border-primary/25">
              <AccordionTrigger className="py-6 text-left font-display text-[1.15em] font-semibold hover:no-underline md:text-[1.35em]">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pb-11 md:px-14 md:pb-24">
        <h2 className="font-display text-[1.6em] font-semibold tracking-[-0.02em]">читайте также</h2>
        <div className="mt-6 grid gap-3 md:gap-4 md:grid-cols-2">
          {others.map((o, i) => (
            <Link
              key={o.slug}
              to={`/blog/${o.slug}`}
              className={`group flex flex-col rounded-[28px] p-7 transition-transform duration-500 hover:-translate-y-1 ${
                i % 2 === 1 ? "bg-pale text-foreground" : "bg-surface text-cream"
              }`}
            >
              <h3 className="font-display text-[1.3em] font-semibold leading-tight tracking-[-0.02em]">{o.h1}</h3>
              <p className={`mt-3 flex-1 text-[0.93em] leading-relaxed ${i % 2 === 1 ? "text-foreground/75" : "text-cream-muted"}`}>
                {o.lead}
              </p>
              <span className={`mt-5 inline-flex items-center gap-2 text-[max(12px,0.9em)] font-medium ${i % 2 === 1 ? "text-foreground" : "text-brand"}`}>
                читать
                <Icon name="ArrowRight" size={17} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <TermsStrip slugs={termSlugs} />

      <CrossLinks
        items={["reports", "calc", "audit"]}
        title="ещё"
        subtitle="полезное"
      />

      <LeadForm />
      <Contacts />
    </main>
  );
};

export default BlogPost;