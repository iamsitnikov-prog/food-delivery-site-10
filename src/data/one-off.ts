// Разовые услуги: одна таблица для главной, /uslugi, готового HTML и файлов для нейросетей (22.12.2026).
// Цены и описания берём из payments.ts: всё, кроме проекта, можно оплатить онлайн.
// Проектная работа оплачивается по договору и счёту, цена после созвона.
import { PAY_PRODUCTS, formatRub } from "./payments";

export type OneOffService = {
  name: string;
  note: string;
  price: string;
  period: string;
  to: string;
  icon: string;
  /** Код товара для онлайн-оплаты; у проектной работы его нет. */
  pay?: string;
};

const paid = (code: string, name: string, to: string, period = "разово"): OneOffService => {
  const p = PAY_PRODUCTS.find((x) => x.code === code)!;
  return { name, note: p.note, price: formatRub(p.price), period, to, icon: p.icon, pay: code };
};

export const ONE_OFF_SERVICES: OneOffService[] = [
  paid("menyu", "Продающее меню для доставки", "/uslugi/sostavlenie-menyu"),
  paid("foto-paket", "Пакет фото блюд", "/uslugi/fotokontent-dlya-menyu", "за 50 фото"),
  paid("konsultaciya", "Консультация", "/uslugi/konsultatsiya-restoratora"),
  paid("tri-konsultacii", "Три консультации", "/uslugi/konsultatsiya-restoratora", "за три встречи"),
  paid("audit", "Аудит ресторана", "/uslugi/audit-kabineta"),
  paid("kurs-komandy", "Курс для команды", "/uslugi/obuchenie-personala"),
  {
    name: "Проектная работа",
    note: "одна задача с понятным итогом на 1–3 месяца: доставка с нуля, вторая кухня, сеть, свой менеджер",
    price: "от 100 000 ₽",
    period: "в месяц",
    to: "/uslugi/proektnaya-rabota",
    icon: "Rocket",
  },
];
