import { useMemo, useRef, useState } from "react";
import Icon from "@/components/ui/icon";
import CalcPrint from "./CalcPrint";
import CalcForm from "./CalcForm";
import CalcOutput from "./CalcOutput";
import CalcStickyBar from "./CalcStickyBar";
import {
  calculate,
  DEFAULTS,
  COMMISSION_SERVICE,
  COMMISSION_OWN,
  ULTIMA_RATE_LOW,
  SUBSCRIPTION_RATE,
  type CalcInput,
  type SubscriptionPlan,
  type AdBase,
  type Platform,
  type DeliveryType,
  type TaxMode,
  type Unit,
} from "@/lib/calc";
import { reachGoal } from "@/lib/metrika";

import type { CalcMode } from "@/data/calculators";

export type { CalcMode };

// К какому полю относится переключатель единицы и от какой суммы считается процент.
type UnitBase = "agg" | "self" | "selfIncome" | "shared";
const UNIT_FIELDS: Partial<Record<keyof CalcInput, { value: keyof CalcInput; base: UnitBase }>> = {
  commissionUnit: { value: "commission", base: "agg" },
  subscriptionUnit: { value: "subscriptionShare", base: "agg" },
  aggAdUnit: { value: "aggAdShare", base: "agg" },
  aggPromoUnit: { value: "aggPromoShare", base: "agg" },
  refundUnit: { value: "refundShare", base: "agg" },
  penaltyUnit: { value: "penaltyShare", base: "agg" },
  selfCommissionUnit: { value: "selfCommission", base: "self" },
  serviceFeeUnit: { value: "serviceFee", base: "self" },
  selfAdUnit: { value: "selfAdShare", base: "self" },
  selfPromoUnit: { value: "selfPromoShare", base: "self" },
  royaltyUnit: { value: "royaltyShare", base: "selfIncome" },
  foodCostUnit: { value: "foodCost", base: "shared" },
  writeOffUnit: { value: "writeOffShare", base: "shared" },
};

const unitBase = (p: CalcInput, base: UnitBase): number => {
  if (base === "agg") return p.aggAvgCheck;
  if (base === "self") return p.selfAvgCheck;
  const r = calculate(p);
  if (base === "selfIncome") return r.self.enabled ? r.self.income : p.selfAvgCheck;
  // Фудкост и списания общие для обоих каналов: берём средний чек по включённым каналам.
  const orders = r.agg.orders + r.self.orders;
  if (orders > 0) return (r.agg.avgCheck * r.agg.orders + r.self.avgCheck * r.self.orders) / orders;
  return p.aggEnabled ? p.aggAvgCheck : p.selfAvgCheck;
};

const Calculator = ({ mode = "all", hideCta = false }: { mode?: CalcMode; hideCta?: boolean }) => {
  const [input, setInput] = useState<CalcInput>(DEFAULTS);
  const r = useMemo(() => calculate(input), [input]);

  // Поля, которые человек правил сам. От этого зависит поведение переключателя «% / ₽».
  const touched = useRef(new Set<keyof CalcInput>());

  const set = (key: keyof CalcInput) => (v: number) => {
    touched.current.add(key);
    setInput((p) => ({ ...p, [key]: v }));
    reachGoal("calc_use", { mode, field: key });
  };

  const flag = (key: keyof CalcInput) => (v: boolean) => {
    setInput((p) => ({ ...p, [key]: v }));
    reachGoal("calc_use", { mode, field: key });
  };

  // Переключатель «% / ₽».
  //
  // Если человек ввёл число сам — меняем только единицу: он набрал «200»
  // и уточняет, что это рубли. Число не трогаем.
  // Если в поле стоит нетронутое значение по умолчанию — пересчитываем его,
  // чтобы 35,6% не превращались в 35,6 ₽ (и обратно), а расчёт не менялся.
  const setUnit = (key: keyof CalcInput) => (u: Unit) => {
    setInput((p) => {
      if (p[key] === u) return p;
      const link = UNIT_FIELDS[key];
      if (!link || touched.current.has(link.value)) return { ...p, [key]: u };
      const base = unitBase(p, link.base);
      const current = p[link.value] as number;
      if (!(base > 0) || !Number.isFinite(current)) return { ...p, [key]: u };
      const converted =
        u === "rub"
          ? Math.round(base * current) / 100
          : Math.round((current / base) * 1e6) / 1e4;
      return { ...p, [key]: u, [link.value]: converted };
    });
  };

  const setDelivery = (v: DeliveryType) => {
    // Ставка подставлена заново — поле снова считается нетронутым.
    touched.current.delete("commission");
    setInput((p) => ({
      ...p,
      deliveryType: v,
      commission: v === "service" ? COMMISSION_SERVICE : COMMISSION_OWN,
      commissionUnit: "percent",
      useYandexDelivery: v === "service" ? false : p.useYandexDelivery,
    }));
    reachGoal("calc_use", { mode, field: "deliveryType" });
  };

  const setYandexDelivery = (v: number) => {
    setInput((p) => ({ ...p, useYandexDelivery: v === 1 }));
    reachGoal("calc_use", { mode, field: "useYandexDelivery" });
  };

  const setSubscriptionPlan = (v: SubscriptionPlan) => {
    touched.current.delete("subscriptionShare");
    setInput((p) => ({
      ...p,
      subscriptionPlan: v,
      subscriptionShare: v === "none" ? 0 : SUBSCRIPTION_RATE,
      subscriptionUnit: "percent",
    }));
    reachGoal("calc_use", { mode, field: "subscriptionPlan" });
  };

  const setAdBase = (v: AdBase) => {
    setInput((p) => ({ ...p, aggAdBase: v, aggAdReach: v === "all" ? 100 : p.aggAdReach }));
    reachGoal("calc_use", { mode, field: "aggAdBase" });
  };

  const setPlatform = (v: Platform) => {
    setInput((p) => ({
      ...p,
      platform: v,
      marketingShare: v === "ultima" ? (p.marketingShare > 0 ? p.marketingShare : ULTIMA_RATE_LOW) : 0,
    }));
    reachGoal("calc_use", { mode, field: "platform" });
  };

  const setTaxMode = (v: TaxMode) => {
    setInput((p) => ({ ...p, taxMode: v }));
    reachGoal("calc_use", { mode, field: "taxMode" });
  };

  const show = (block: CalcMode) =>
    mode === "all" || mode === block || (mode === "breakeven" && block === "drr");
  const isVat = mode === "vat";
  const isFull = mode === "all" || mode === "breakeven";

  const handlePrint = () => {
    reachGoal("calc_print", { mode });
    document.body.classList.add("printing-calc");
    const cleanup = () => {
      document.body.classList.remove("printing-calc");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  return (
    <div className="rounded-[24px] md:rounded-[32px] bg-surface p-4 text-cream md:p-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-11">
        <div>
          <h2 className="font-display text-[1.5em] font-semibold tracking-[-0.02em]">ваши данные</h2>
          <p className="mt-2 text-[0.92em] leading-snug text-cream-muted">
            Отметьте каналы, которые у вас работают. Расчёт обновится сразу.
          </p>

          <CalcForm
            input={input}
            r={r}
            isVat={isVat}
            isFull={isFull}
            set={set}
            flag={flag}
            setUnit={setUnit}
            setDelivery={setDelivery}
            setYandexDelivery={setYandexDelivery}
            setTaxMode={setTaxMode}
            setSubscriptionPlan={setSubscriptionPlan}
            setAdBase={setAdBase}
            setPlatform={setPlatform}
          />

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={() => {
                touched.current.clear();
                setInput(DEFAULTS);
              }}
              className="inline-flex items-center gap-2 text-[max(12px,0.88em)] text-cream-muted transition-colors hover:text-cream"
            >
              <Icon name="RotateCcw" size={15} />
              сбросить значения
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl border border-cream/25 px-4 py-2.5 text-[max(12px,0.88em)] font-medium text-cream transition-colors hover:border-brand hover:bg-brand hover:text-foreground"
            >
              <Icon name="Download" size={15} />
              сохранить расчёт в PDF
            </button>
          </div>
        </div>

        <div id="calc-results" className="scroll-mt-24">
          <CalcOutput input={input} r={r} show={show} />
        </div>
      </div>

      <CalcStickyBar r={r} mode={mode} />

      {!hideCta && (
      <div className="mt-8 rounded-[24px] bg-brand p-4 text-foreground md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
          <div className="min-w-0">
            <h3 className="font-display text-[1.35em] font-semibold leading-tight tracking-[-0.02em] md:text-[1.7em]">
              Проверим ваши цифры на реальных данных
            </h3>
            <p className="mt-2 max-w-[520px] leading-relaxed text-foreground/80">
              Разберём ваши отчёты и кабинет, найдём, где теряется маржа, и покажем, что можно
              изменить. Бесплатно, результат за 2 рабочих дня.
            </p>
          </div>
          <a
            href="#lead"
            onClick={() => reachGoal("calc_to_lead", { mode })}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-center font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            бесплатный разбор
            <Icon name="ArrowRight" size={18} className="hidden shrink-0 min-[360px]:block" />
          </a>
        </div>
      </div>
      )}

      <CalcPrint
        input={input}
        r={r}
        full={isFull}
        title={isFull ? "Экономика доставки — расчёт" : "Рентабельность заказа — расчёт"}
      />
    </div>
  );
};

export default Calculator;
