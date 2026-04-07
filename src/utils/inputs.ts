// src/utils/inputSanitizers.ts

/**
 * Очищает строку ввода чисел по твоим правилам:
 * - нельзя пробелы и нецифры
 * - нельзя одиночный "0"
 * - нельзя '-', '+', 'e', '.', ','
 *
 * Возвращает { cleaned, valid }
 * valid=false означает "мы отрезали последний символ" (как в твоём коде).
 */
export function sanitizePositiveInt(raw: string): { cleaned: string; valid: boolean } {
    if (!raw) return { cleaned: "", valid: true };

    const lastChar = raw.charAt(raw.length - 1);

    // не цифра или пробел
    if (isNaN(Number(lastChar)) || lastChar === " ") {
        return { cleaned: raw.slice(0, -1), valid: false };
    }

    // запрещаем одиночный 0
    if (raw.length === 1 && raw === "0") {
        return { cleaned: "", valid: false };
    }

    // запрещённые символы (на всякий случай)
    if (lastChar === "-" || lastChar === "+" || lastChar === "e" || lastChar === "." || lastChar === ",") {
        return { cleaned: raw.slice(0, -1), valid: false };
    }

    return { cleaned: raw, valid: true };
}