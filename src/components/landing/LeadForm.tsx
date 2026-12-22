import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Icon from "@/components/ui/icon";
import { toast } from "@/hooks/use-toast";
import useReveal from "@/hooks/use-reveal";
import { reachGoal } from "@/lib/metrika";
import { sourcePayload } from "@/lib/attribution";

// Услуги в форме по типам (22.12.2026). Прежние названия сохранены: по ним считается отчёт в CRM.
const SERVICE_GROUPS: { title: string; hint: string; items: string[] }[] = [
  { title: "бесплатно", hint: "", items: ["бесплатный анализ"] },
  { title: "ведение", hint: "от 3 месяцев", items: ["тариф для действующих", "тариф для новичков"] },
  {
    title: "разовые услуги",
    hint: "без тарифа",
    items: [
      "меню для доставки",
      "пакет фото блюд",
      "консультация",
      "три консультации",
      "аудит",
      "курс по работе с агрегатором",
      "проектная работа",
    ],
  },
  { title: "не знаю, что выбрать", hint: "", items: ["другое"] },
];
const STATUSES = SERVICE_GROUPS.flatMap((g) => g.items);

// Страница услуги → услуга, выбранная в форме заранее.
const STATUS_BY_SLUG: Record<string, string> = {
  "sostavlenie-menyu": "меню для доставки",
  "fotokontent-dlya-menyu": "пакет фото блюд",
  "konsultatsiya-restoratora": "консультация",
  "audit-kabineta": "аудит",
  "obuchenie-personala": "курс по работе с агрегатором",
  "proektnaya-rabota": "проектная работа",
  "spetsialist-po-yandex-ede": "тариф для действующих",
  "podklyuchenie-k-yandex-ede": "тариф для новичков",
};

const CHANNELS = ["Телефон", "Telegram", "WhatsApp", "MAX"];

const ON_YANDEX = ["уже работаем", "ещё нет", "были раньше"];
const POINTS = ["1 точка", "2–5 точек", "6 и больше"];

const LEAD_URL = "/api/lead.php";

type Errors = Partial<Record<"name" | "phone" | "place" | "agree", string>>;

const formatPhone = (raw: string) => {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("8")) d = "7" + d.slice(1);
  if (!d.startsWith("7")) d = "7" + d;
  d = d.slice(0, 11);
  const p = d.slice(1);
  let out = "+7";
  if (p.length) out += " (" + p.slice(0, 3);
  if (p.length >= 3) out += ")";
  if (p.length > 3) out += " " + p.slice(3, 6);
  if (p.length > 6) out += "-" + p.slice(6, 8);
  if (p.length > 8) out += "-" + p.slice(8, 10);
  return out;
};

const ChipGroup = ({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) => (
  <div>
    <p className="mb-2 text-[max(12px,0.94em)] text-cream-muted">{label}</p>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          aria-pressed={value === o}
          onClick={() => onChange(value === o ? "" : o)}
          className={`rounded-full border px-4 py-2 text-[max(12px,0.94em)] transition-colors ${
            value === o
              ? "border-brand bg-brand text-foreground"
              : "border-cream/20 text-cream-muted hover:border-brand hover:text-cream"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  </div>
);

// defaultCity: на страницах городов город подставляется сам, посетитель может его поправить.
// service: название услуги со страницы услуги, уходит в начало комментария заявки.
// serviceSlug: адрес страницы услуги; если для неё есть пункт в форме, он выбран заранее.
const LeadForm = ({
  defaultCity = "",
  service = "",
  serviceSlug = "",
}: {
  defaultCity?: string;
  service?: string;
  serviceSlug?: string;
}) => {
  const initialStatus = STATUS_BY_SLUG[serviceSlug] ?? STATUSES[0];
  const ref = useReveal<HTMLElement>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [place, setPlace] = useState("");
  const [city, setCity] = useState(defaultCity);
  const [status, setStatus] = useState(initialStatus);
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [onYandex, setOnYandex] = useState("");
  const [points, setPoints] = useState("");
  const [comment, setComment] = useState("");
  const [agree, setAgree] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [trap, setTrap] = useState("");
  const [loading, setLoading] = useState(false);
  // Перед отправкой спрашиваем, что человек пишет агентству, а не в поддержку
  // Яндекс Еды: такие заявки приходили по ошибке (просьба Юрия 04.12.2026).
  const [confirm, setConfirm] = useState<"closed" | "ask" | "support">("closed");
  const askBtn = useRef<HTMLButtonElement>(null);
  const supportLink = useRef<HTMLAnchorElement>(null);
  // В окне нет кнопки «отмена», поэтому фокус сами ставим на главную кнопку шага:
  // иначе с клавиатуры (Enter, Tab) окном не воспользоваться.
  useEffect(() => {
    if (confirm === "closed") return;
    const t = setTimeout(() => (confirm === "ask" ? askBtn : supportLink).current?.focus(), 0);
    return () => clearTimeout(t);
  }, [confirm]);

  const validate = () => {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Как к вам обращаться?";
    if (phone.replace(/\D/g, "").length !== 11) e.phone = "Введите номер полностью";
    if (place.trim().length < 3) e.place = "Напишите название или ссылку на ресторан";
    if (!agree) e.agree = "Нужно согласие на обработку данных";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (loading || !validate()) return;
    setConfirm("ask");
    reachGoal("lead_confirm_open");
  };

  const send = async () => {
    setConfirm("closed");
    setLoading(true);
    try {
      const res = await fetch(LEAD_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          website: trap,
          name,
          phone,
          place,
          city: city.trim(),
          status,
          channel,
          onYandex,
          points,
          comment: [
            service && `Услуга: ${service}`,
            onYandex && `На Яндекс Еде: ${onYandex}`,
            points && `Точек: ${points}`,
            comment.trim(),
          ]
            .filter(Boolean)
            .join(". "),
          page: window.location.href,
          src: await sourcePayload(),
        }),
      });
      if (!res.ok) throw new Error("failed");
      setSent(true);
      reachGoal("lead_submit", { status, channel });
      toast({ title: "Заявка отправлена", description: "Перезвоним в течение рабочего дня." });
    } catch {
      reachGoal("lead_error");
      toast({
        title: "Не удалось отправить",
        description: "Позвоните нам: +7 925 006-86-48",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setName("");
    setPhone("");
    setPlace("");
    setCity(defaultCity);
    setComment("");
    setStatus(initialStatus);
    setChannel(CHANNELS[0]);
    setOnYandex("");
    setPoints("");
    setErrors({});
    setSent(false);
  };

  const field =
    "h-14 rounded-xl border-cream/20 bg-cream/5 px-4 text-[1em] text-cream placeholder:text-cream-muted/70 focus-visible:ring-1 focus-visible:ring-brand focus-visible:ring-offset-0";

  return (
    <section id="lead" ref={ref} className="relative scroll-mt-4 overflow-hidden px-5 py-10 md:py-20 md:px-14 md:pb-0 md:pt-28">
      <div className="grid items-end gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center">
        <div className="reveal relative pb-10 md:pb-0">
          <h2 className="font-display text-[24px] font-semibold leading-[.92] tracking-[-0.035em] md:text-[80px]">
            оставьте
            <span className="block pl-[1.2em]">заявку</span>
          </h2>
          <p className="mt-6 max-w-[420px] text-[1.1em] leading-[1.25]">
            Заполните поля и&nbsp;выберите услугу. Увеличьте свою выручку уже&nbsp;за&nbsp;7&nbsp;дней.
          </p>
          <ul className="mt-8 space-y-3">
            {["свяжемся в течение рабочего дня", "разберём вашу ситуацию на созвоне", "владеете сетью — индивидуальные условия"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Icon name="Check" size={16} />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <img
            src="/robot-600.webp?v=2"
            alt=""
            aria-hidden
            width={600}
            height={574}
            loading="lazy"
            decoding="async"
            className="pointer-events-none mt-6 hidden w-[360px] animate-float lg:block"
          />
        </div>

        <div className="reveal rounded-[28px] bg-surface p-4 text-cream md:mb-16 md:p-10">
          {sent ? (
            <div className="flex min-h-[420px] animate-scale-in flex-col items-start justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand text-foreground">
                <Icon name="PartyPopper" size={30} />
              </span>
              <h3 className="mt-6 font-display text-[2.2em] font-semibold leading-none tracking-[-0.02em]">
                спасибо, {name.trim().split(" ")[0]}!
              </h3>
              <p className="mt-4 max-w-[380px] text-cream-muted">
                Заявка у&nbsp;нас. Свяжемся с&nbsp;вами по&nbsp;номеру {phone} в&nbsp;течение рабочего дня.
              </p>
              <button onClick={reset} className="mt-8 rounded-xl border border-cream/30 px-5 py-3 font-medium transition-colors hover:bg-brand hover:text-foreground">
                отправить ещё одну
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              {/* Ловушка для роботов: человек это поле не видит. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                className="absolute left-[-9999px] h-0 w-0 opacity-0"
              />
              <div>
                <Input
                  className={`${field} ${errors.name ? "border-destructive" : ""}`}
                  placeholder="Ваше имя"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={!!errors.name}
                />
                {errors.name && <p className="mt-1.5 text-[max(12px,0.82em)] text-destructive">{errors.name}</p>}
              </div>
              <div>
                <Input
                  className={`${field} ${errors.phone ? "border-destructive" : ""}`}
                  placeholder="+7 (___) ___-__-__"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value ? formatPhone(e.target.value) : "")}
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && <p className="mt-1.5 text-[max(12px,0.82em)] text-destructive">{errors.phone}</p>}
              </div>
              <div>
                <Input
                  className={`${field} ${errors.place ? "border-destructive" : ""}`}
                  placeholder="Заведение или ссылка"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  aria-invalid={!!errors.place}
                />
                {errors.place && <p className="mt-1.5 text-[max(12px,0.82em)] text-destructive">{errors.place}</p>}
              </div>
              <div>
                <Input
                  className={field}
                  placeholder="Город"
                  aria-label="Город"
                  name="city"
                  autoComplete="address-level2"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <ChipGroup label="Вы уже на Яндекс Еде?" options={ON_YANDEX} value={onYandex} onChange={setOnYandex} />
              <ChipGroup label="Сколько точек?" options={POINTS} value={points} onChange={setPoints} />

              <div>
                <p className="mb-2 text-[max(12px,0.94em)] text-cream-muted">Выберите услугу</p>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label="Выберите услугу"
                  className="h-12 w-full rounded-xl border border-cream/25 bg-transparent px-4 text-[0.94em] text-cream sm:hidden"
                >
                  {SERVICE_GROUPS.map((g) => (
                    <optgroup key={g.title} label={g.hint ? `${g.title}, ${g.hint}` : g.title} className="bg-surface text-cream">
                      {g.items.map((s) => (
                        <option key={s} value={s} className="bg-surface text-cream">
                          {s}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <div className="hidden divide-y divide-cream/10 rounded-2xl border border-cream/15 px-4 sm:block">
                  {SERVICE_GROUPS.map((g) => (
                    <div
                      key={g.title}
                      role="group"
                      aria-label={g.title}
                      className="grid gap-x-4 gap-y-2 py-3 md:grid-cols-[130px_1fr] md:items-start"
                    >
                      <p className="pt-2 text-[max(12px,0.82em)] leading-tight text-cream-muted">
                        <span className="font-semibold text-cream">{g.title}</span>
                        {g.hint && <span className="block">{g.hint}</span>}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {g.items.map((s) => (
                          <button
                            type="button"
                            key={s}
                            aria-pressed={status === s}
                            onClick={() => setStatus(s)}
                            className={`rounded-full border px-4 py-2 text-[max(12px,0.94em)] transition-colors ${
                              status === s
                                ? "border-brand bg-brand text-foreground"
                                : "border-cream/20 text-cream-muted hover:border-brand hover:text-cream"
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[max(12px,0.94em)] text-cream-muted">Как с вами связаться?</p>
                <div className="flex flex-wrap gap-2">
                  {CHANNELS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setChannel(c)}
                      className={`rounded-full border px-4 py-2 text-[max(12px,0.94em)] transition-colors ${
                        channel === c
                          ? "border-brand bg-brand text-foreground"
                          : "border-cream/20 text-cream-muted hover:border-brand hover:text-cream"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <Textarea
                className="min-h-[110px] rounded-xl border-cream/20 bg-cream/5 px-4 py-3 text-[1em] text-cream placeholder:text-cream-muted/70 focus-visible:ring-1 focus-visible:ring-brand focus-visible:ring-offset-0"
                placeholder="Комментарий (необязательно)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              {/* htmlFor + id обязательны: галочка shadcn — это кнопка, и без
                  явной связи нажатие по тексту её не переключало. Плюс -my-1.5
                  py-1.5 расширяет область нажатия до удобной на телефоне. */}
              <label
                htmlFor="lead-agree"
                className="-my-1.5 flex cursor-pointer select-none items-start gap-3 py-1.5 text-[max(12px,0.94em)] leading-snug"
              >
                <Checkbox
                  id="lead-agree"
                  aria-label="Согласие на обработку персональных данных"
                  checked={agree}
                  onCheckedChange={(v) => setAgree(v === true)}
                  className="mt-0.5 size-5 shrink-0 border-cream/40 data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-foreground"
                />
                <span>
                  Согласен на обработку персональных данных и&nbsp;с&nbsp;
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-brand underline underline-offset-2"
                  >
                    политикой конфиденциальности
                  </Link>
                </span>
              </label>
              {errors.agree && <p className="text-[max(12px,0.82em)] text-destructive">{errors.agree}</p>}

              <button
                type="submit"
                disabled={loading}
                className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[1.1em] font-medium text-foreground transition-transform hover:-translate-y-0.5 disabled:opacity-70"
              >
                {loading ? <Icon name="Loader2" size={20} className="animate-spin" /> : "оставить заявку"}
              </button>
              <p className="text-center text-[max(12px,0.82em)] leading-snug text-cream-muted">
                Мы не служба поддержки Яндекс Еды. Номер поддержки для партнёров есть в&nbsp;кабинете Вендор.
              </p>
            </form>
          )}
        </div>
      </div>

      <AlertDialog open={confirm !== "closed"} onOpenChange={(o) => !o && setConfirm("closed")}>
        <AlertDialogContent
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            askBtn.current?.focus();
          }}
          className="w-[calc(100%-2rem)] max-w-[460px] gap-0 rounded-[24px] border-cream/15 bg-surface p-6 text-cream md:p-8">
          {confirm === "support" ? (
            <>
              <AlertDialogTitle className="font-display text-[1.5em] font-semibold leading-tight tracking-[-0.02em]">
                Мы не поддержка Яндекс&nbsp;Еды
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-3 text-[1em] leading-snug text-cream-muted">
                Мы агентство: помогаем ресторанам увеличить продажи на&nbsp;агрегаторах. Вопросы по&nbsp;заказам,
                выплатам и&nbsp;кабинету решает поддержка Яндекс&nbsp;Еды. Номер для партнёров есть в&nbsp;кабинете Вендор.
              </AlertDialogDescription>
              <div className="mt-6 flex flex-col gap-3">
                <Link
                  ref={supportLink}
                  to="/blog/podderzhka-yandex-edy-dlya-restoranov"
                  onClick={() => setConfirm("closed")}
                  className="flex h-14 w-full items-center justify-center rounded-xl bg-brand px-4 text-center font-medium text-foreground transition-transform hover:-translate-y-0.5"
                >
                  как связаться с поддержкой
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirm("ask")}
                  className="h-14 w-full rounded-xl border border-cream/30 px-4 font-medium transition-colors hover:bg-cream/10"
                >
                  назад к заявке
                </button>
              </div>
            </>
          ) : (
            <>
              <AlertDialogTitle className="font-display text-[1.5em] font-semibold leading-tight tracking-[-0.02em]">
                Вы оставляете заявку агентству
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-3 text-[1em] leading-snug text-cream-muted">
                Мы agregatory.pro, а&nbsp;не служба поддержки Яндекс&nbsp;Еды. Поможем с&nbsp;продажами, рейтингом
                и&nbsp;продвижением, но&nbsp;не&nbsp;решаем вопросы по&nbsp;заказам, выплатам и&nbsp;блокировкам в&nbsp;сервисе.
              </AlertDialogDescription>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  ref={askBtn}
                  type="button"
                  onClick={send}
                  className="h-14 w-full rounded-xl bg-brand px-4 font-medium text-foreground transition-transform hover:-translate-y-0.5"
                >
                  да, отправить заявку
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirm("support");
                    reachGoal("lead_need_yandex_support");
                  }}
                  className="h-14 w-full rounded-xl border border-cream/30 px-4 font-medium transition-colors hover:bg-cream/10"
                >
                  мне нужна поддержка Яндекса
                </button>
              </div>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};

export default LeadForm;