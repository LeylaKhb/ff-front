import {addDays, isSameDay, set, startOfDay} from 'date-fns';
import {fromZonedTime, toZonedTime} from 'date-fns-tz';

const SAMARA_TZ = 'Europe/Samara';


export const isAllowedWeekday = (date: Date) => {
    const day = date.getDay();

    // --- Базовое правило по дням недели ---
    return day !== 0 && day !== 1 && day !== 4 && day !== 6;
};


export const isAllowedWeekdayWithoutSunday = (date: Date) => {
    return date.getDay() !== 0;
};

export const isTomorrowByTimeZone = (selectedDate: Date, now: Date = new Date()) => {
    const nowSamara = toZonedTime(now, SAMARA_TZ);
    const todaySamara = startOfDay(nowSamara);
    const tomorrowSamara = addDays(todaySamara, 1);

    const selectedSamara = toZonedTime(selectedDate, SAMARA_TZ);
    return isSameDay(selectedSamara, tomorrowSamara);
};

export const isAfterCutoff22Today = (now: Date = new Date()) => {
    const nowSamara = toZonedTime(now, SAMARA_TZ);
    const todaySamara = startOfDay(nowSamara);

    const cutoffSamaraWallClock = set(todaySamara, {
        hours: 22,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
    });

    const cutoffUtc = fromZonedTime(cutoffSamaraWallClock, SAMARA_TZ);
    return now.getTime() > cutoffUtc.getTime();
};

export const isAfterCutoff22 = (acceptanceDate: Date, now: Date = new Date()) => {
    const wallClockCutoff = set(addDays(acceptanceDate, -1), {
        hours: 22,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
    });
    const cutoffUtc = fromZonedTime(wallClockCutoff, SAMARA_TZ);
    return now.getTime() > cutoffUtc.getTime();
};

export const isFakeAcceptanceDate = (d: Date) => {
    const s = d?.toString?.() ?? '';
    return s === '2060-01-01';
};

export const isPastTolyattiAcceptance = (
    acceptanceDate: Date,
    now: Date = new Date()
): boolean => {
    const nowSamara = toZonedTime(now, SAMARA_TZ);
    const todaySamara = startOfDay(nowSamara);

    const acceptanceSamara = startOfDay(
        toZonedTime(acceptanceDate, SAMARA_TZ)
    );

    return acceptanceSamara.getTime() < todaySamara.getTime();
};

export function formatDate(dateInput: Date | string): string {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = String(date.getFullYear()).slice(-2);
    return `${day}.${month}.${year}`;
}