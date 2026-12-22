// Услуги с онлайн оплатой (только для физических лиц: условие ЮKassa).
// Организации и ИП платят по счёту на расчётный счёт, не через сайт.
// Цены для показа на сайте.
// Сумму платежа считает сервер (api/pay.php в репозитории agregatory-deploy):
// менять цену нужно в обоих местах.

// Реквизиты исполнителя (оплата принимается на ИП Юрия Ситникова).
export const SELLER_INN = "632509481120";
export const SELLER_OGRNIP = "325632700100793";

export type PayProduct = {
  code: "konsultaciya" | "tri-konsultacii" | "audit" | "menyu" | "kurs-komandy";
  title: string;
  short: string;
  price: number; // 0 — сумму вводит клиент
  note: string;
  icon: string;
};

export const PAY_PRODUCTS: PayProduct[] = [
  {
    code: "konsultaciya",
    title: "Консультация по доставке на агрегаторах, 60 минут",
    short: "консультация",
    price: 10000,
    note: "60 минут онлайн, запись и резюме встречи",
    icon: "PhoneCall",
  },
  {
    code: "tri-konsultacii",
    title: "Три консультации по доставке на агрегаторах",
    short: "три консультации",
    price: 30000,
    note: "три встречи по 60 минут за месяц, план после каждой и ответы в чате между ними",
    icon: "MessagesSquare",
  },
  {
    code: "menyu",
    title: "Разработка меню для доставки, до 200 блюд",
    short: "продающее меню для доставки",
    price: 50000,
    note: "до 200 блюд за 7 дней: отбор, разделы, описания, маржа, комбо, загрузка и модерация",
    icon: "UtensilsCrossed",
  },
  {
    code: "audit",
    title: "Аудит ресторана на агрегаторе",
    short: "аудит ресторана",
    price: 10000,
    note: "разбор кабинета и витрины, отчёт с рекомендациями",
    icon: "ClipboardCheck",
  },
  {
    code: "kurs-komandy",
    title: "Курс «Работа с агрегатором» для команды до 6 человек",
    short: "курс для команды",
    price: 80000,
    note: "5 недель, 5 уроков по 45 минут, до 6 человек",
    icon: "GraduationCap",
  },
];

export const formatRub = (n: number) => `${n.toLocaleString("ru-RU").replace(/ /g, " ")} ₽`;
