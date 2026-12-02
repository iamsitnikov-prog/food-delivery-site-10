import { useEffect, useState } from "react";
import Icon from "@/components/ui/icon";
import { parseAmount, formatAmount, type Unit } from "@/lib/calc";

type Props = {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  /** Осталось от числового поля, на ввод не влияет. */
  step?: number;
  unit?: Unit;
  onUnitChange?: (u: Unit) => void;
  note?: string;
};

const CalcField = ({
  label,
  hint,
  value,
  onChange,
  suffix,
  min = 0,
  max,
  unit,
  onUnitChange,
  note,
}: Props) => {
  const id = `f-${label.replace(/\s+/g, "-").toLowerCase()}`;
  const hasUnits = !!unit && !!onUnitChange;
  const shownSuffix = hasUnits ? undefined : suffix;
  const isPercent = hasUnits ? unit === "percent" : suffix === "%";
  // Без явной границы — не больше 9 999 999 999: дальше числа перестают помещаться.
  const upper = isPercent ? Math.min(100, max ?? 100) : (max ?? 9_999_999_999);

  // Пока человек печатает, в поле стоит ровно то, что он набрал (draft):
  // можно стереть всё, набрать «0,5» или «1 500». Раньше поле было числовым:
  // его нельзя было очистить (оставался «0», и набор давал «01500»),
  // «1.500» превращалось в полтора рубля, а запятая в части браузеров
  // молча выбрасывалась («35,65» → 3565).
  const [draft, setDraft] = useState<string | null>(null);

  // Значение поменяли снаружи (сброс, смена единицы, ограничение сверху),
  // пока курсор в поле: показываем то число, по которому идёт расчёт.
  useEffect(() => {
    setDraft((d) => (d !== null && parseAmount(d, !isPercent) !== value ? null : d));
  }, [value, isPercent]);

  const shown = draft ?? formatAmount(value);

  return (
    <div>
      <label htmlFor={id} className="relative flex items-center gap-1.5 text-[max(12px,0.9em)] font-medium text-cream">
        {label}
        {hint && (
          <span className="group relative inline-flex max-sm:static">
            <Icon name="Info" size={14} className="text-cream-muted" />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 max-sm:left-0 max-sm:right-0 max-sm:w-auto max-sm:translate-x-0 w-[210px] -translate-x-1/2 rounded-xl bg-cream p-3 text-[max(12px,0.82em)] font-normal leading-snug text-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {hint}
            </span>
          </span>
        )}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={14}
          value={shown}
          onFocus={(e) => e.target.select()}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            // Оставляем цифры, запятую, точку и пробелы. Минус и буквы не вводятся:
            // отрицательных значений в расчёте нет.
            const text = e.target.value.replace(/[^\d.,\s]/g, "");
            const raw = parseAmount(text, !isPercent);
            const bounded = Math.min(upper ?? Number.POSITIVE_INFINITY, Math.max(min, raw));
            // Если число пришлось ограничить, поле показывает то, что попало в расчёт.
            setDraft(bounded === raw ? text : formatAmount(bounded));
            onChange(bounded);
          }}
          className={`h-13 w-full rounded-xl border border-cream/20 bg-cream/[0.06] py-3.5 pl-4 text-[1.05em] font-medium text-cream outline-none transition-colors focus:border-brand ${
            hasUnits ? "pr-[92px]" : "pr-12"
          }`}
        />
        {shownSuffix && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[0.92em] text-cream-muted">
            {shownSuffix}
          </span>
        )}
        {hasUnits && (
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 overflow-hidden rounded-lg border border-cream/20">
            {(["percent", "rub"] as Unit[]).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                aria-label={u === "percent" ? "в процентах" : "в рублях"}
                onClick={() => onUnitChange(u)}
                className={`w-9 py-1.5 text-[max(12px,0.9em)] font-semibold transition-colors ${
                  unit === u
                    ? "bg-brand text-foreground"
                    : "bg-transparent text-cream-muted hover:text-cream"
                }`}
              >
                {u === "percent" ? "%" : "₽"}
              </button>
            ))}
          </div>
        )}
      </div>
      {note && <p className="mt-1.5 text-[max(12px,0.82em)] leading-snug text-cream-muted">{note}</p>}
    </div>
  );
};

export default CalcField;
