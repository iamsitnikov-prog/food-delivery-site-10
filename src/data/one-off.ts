// Разовые услуги: одна таблица для главной, /uslugi, готового HTML и файлов для нейросетей (22.12.2026).
// Цены консультации, аудита и курса берём из payments.ts: их можно оплатить онлайн.
// Меню, три консультации и проект оплачиваются по договору и счёту.
import { PAY_PRODUCTS, formatRub } from "./payments";

export type OneOffService = {
  name: string;
  note: string;
  price: string;
  period: string;
  to: string;
  icon: string;
};

const paid = (code: string) => PAY_PRODUCTS.find((p) => p.code === code)!;

export const ONE_OFF_SERVICES: OneOffService[] = [
  {
    name: "Продающее меню для доставки",
    note: "до 200 блюд за 10 рабочих дней: отбор, разделы, описания, маржа, комбо, загрузка и модерация",
    price: "50 000 ₽",
    period: "разово",
    to: "/uslugi/sostavlenie-menyu",
    icon: "UtensilsCrossed",
  },
  {
    name: "Консультация",
    note: paid("konsultaciya").note,
    price: formatRub(paid("konsultaciya").price),
    period: "разово",
    to: "/uslugi/konsultatsiya-restoratora",
    icon: "PhoneCall",
  },
  {
    name: "Три консультации",
    note: "три встречи по 60 минут за месяц, план после каждой и ответы в чате между ними",
    price: "50 000 ₽",
    period: "за три встречи",
    to: "/uslugi/konsultatsiya-restoratora",
    icon: "MessagesSquare",
  },
  {
    name: "Аудит ресторана",
    note: paid("audit").note,
    price: formatRub(paid("audit").price),
    period: "разово",
    to: "/uslugi/audit-kabineta",
    icon: "ClipboardCheck",
  },
  {
    name: "Курс для команды",
    note: paid("kurs-komandy").note,
    price: formatRub(paid("kurs-komandy").price),
    period: "разово",
    to: "/uslugi/obuchenie-personala",
    icon: "GraduationCap",
  },
  {
    name: "Проектная работа",
    note: "одна задача с понятным итогом на 1–3 месяца: доставка с нуля, вторая кухня, сеть, свой менеджер",
    price: "от 100 000 ₽",
    period: "в месяц",
    to: "/uslugi/proektnaya-rabota",
    icon: "Rocket",
  },
];
