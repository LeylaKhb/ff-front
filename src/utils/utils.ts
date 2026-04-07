import {Orders} from "../models/Orders";
import {PaymentMethod} from "../types/form";

export function toPaykeeperSum(value: unknown): string {
    if (value == null) return "0.00";

    // если уже число
    if (typeof value === "number") {
        return Number.isFinite(value) ? value.toFixed(2) : "0.00";
    }

    // если строка (например "1234,56" или "1234.5")
    const normalized = String(value)
        .replace(/\s/g, "")   // убрать пробелы
        .replace(",", ".");   // заменить запятую на точку

    const num = Number(normalized);

    return Number.isFinite(num) ? num.toFixed(2) : "0.00";
}


export function formatRub(n: number) {
    const x = Number.isFinite(n) ? n : 0;
    return new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0}).format(x);
}

export const isTolyattiCity = (s?: string) => {
    const v = String(s || '').toLowerCase();
    return v.includes('тольятти');
};

export function calcPickupPrice(pickupAddress: string, volumeM3: number): number {
    if (!pickupAddress?.trim()) return 0;

    const v = (pickupAddress || '').toLowerCase();
    const isOver3 = volumeM3 > 3;

    const hasSamara = v.includes('самарская обл') && v.includes('г самара');
    const hasTolyatti = v.includes('самарская обл') && v.includes('г тольятти');
    const hasTimofeevka = v.includes('самарская обл') && v.includes('село тимофеевка');

    const isKuyb = v.includes('куйбышевский р-н');
    const isKrasno = v.includes('красноглинский р-н');
    const isVolzhsky = v.includes('волжский р-н');

    // зона 2 (дороже): Куйбышевский / Красноглинский / Волжский
    if (
        (hasSamara && (isKuyb || isKrasno)) ||
        (v.includes('самарская обл') && isVolzhsky)
    ) {
        return isOver3 ? 2100 : 1200;
    }

    // зона 1 (база): Самара (кроме 2 районов) и Тольятти
    if (hasSamara || hasTolyatti || hasTimofeevka) {
        return isOver3 ? 1800 : 900;
    }

    // зона 3 (прочее)
    return isOver3 ? 2900 : 2000;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const addDays = (d: Date, days: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

const norm = (s?: string) => String(s ?? "").trim();

const asDate = (v: any): Date | null => {
    if (!v) return null;
    if (v instanceof Date) return v;
    const d = new Date(v); // поддержит "2026-02-23"
    return isNaN(d.getTime()) ? null : d;
};

/**
 * Возвращает дату забора (Тольятти: СР или ПТ), которая относится к указанной дате ПРИЁМКИ
 * и находится ДО неё (или равна ей, если приёмка = СР для Новосемейкино).
 *
 * store='ТК' -> забор = приёмка
 */
export const getAcceptanceDateForCutoff = (
    departureDate: Date,
    sendCity: string,
    store: string
): Date => {
    const date = asDate(departureDate);
    console.log(date)
    console.log(sendCity)
    console.log(store)
    if (date === null) return departureDate;

    const day = startOfDay(date);

    const storeNorm = norm(store);
    const sendCityNorm = norm(sendCity);

    if (storeNorm === "ТК") return day;

    const isNovosemeykino = sendCityNorm === "Новосемейкино";
    const dow = day.getDay(); // 0=вс,1=пн,2=вт,3=ср,4=чт,5=пт,6=сб

    const wednesdayThisWeek = addDays(day, 3 - dow);
    const fridayThisWeek = addDays(day, 5 - dow);
    const previousFriday = addDays(fridayThisWeek, -7);

    switch (dow) {
        case 3: // среда
            return isNovosemeykino ? day : previousFriday;

        case 4: // четверг
        case 5: // пятница
            return wednesdayThisWeek;

        case 6: // суббота → вчерашняя пятница
        case 0: // воскресенье → текущая пятница
            return fridayThisWeek;

        case 1: // понедельник
        case 2: // вторник
        default:
            return previousFriday;
    }
};

export const paymentMethodLabel = (order: Orders) => {
    const pmRaw = order?.paymentMethod as PaymentMethod | undefined;

    // Новый вариант
    if (pmRaw === "ONLINE") return "Онлайн";
    if (pmRaw === "OFFICE") return "В офисе";
    if (pmRaw === "CASHLESS") return "Безналичный расчет";

    return "";
};

export const paymentMethodLabelShort = (order: Orders) => {
    const pmRaw = order?.paymentMethod as PaymentMethod | undefined;

    // Новый вариант
    if (pmRaw === "ONLINE") return "Онлайн";
    if (pmRaw === "OFFICE") return "В офисе";
    if (pmRaw === "CASHLESS") return "Безналичный расчет";

    return "";
};