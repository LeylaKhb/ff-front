import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

interface PriceFormProps {
    setTelInputToParent: (value: string) => void;
    error: string;
    spanClass: string;
    inputClass: string;
    defaultValue: string; // НЕ МЕНЯЕМ
}

function onlyDigits(s: string) {
    return (s ?? "").replace(/\D/g, "");
}

// формат хранения: 8XXXXXXXXXX (11 цифр)
function normalizeTo8(digits: string) {
    let d = digits;

    // 7XXXXXXXXXX -> 8XXXXXXXXXX
    if (/^7\d{10}$/.test(d)) d = "8" + d.slice(1);


    if (/^\d{10}$/.test(d)) {
        d = "8" + d;
    }

    // если длиннее — обрезаем
    if (d.length > 11) {
        d = d.slice(0, 11);
    }
    if (d.length > 11) d = d.slice(0, 11);
    return d;
}

// (999) 999-99-99, но +7 рисуется отдельным span
function maskFromDigits(digits11: string) {
    if (!digits11) return "";

    const d = digits11.startsWith("8") ? digits11.slice(1) : digits11; // 10 цифр
    const a = d.slice(0, 3);
    const b = d.slice(3, 6);
    const c = d.slice(6, 8);
    const e = d.slice(8, 10);

    let out = "";
    if (a.length) out += `(${a}`;
    if (a.length === 3) out += `)`;
    if (b.length) out += ` ${b}`;
    if (c.length) out += `-${c}`;
    if (e.length) out += `-${e}`;
    return out.trim();
}

// позиция курсора: "после N-й цифры" в masked-строке
function caretPosAfterNDigits(masked: string, digitsCount: number) {
    if (digitsCount <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < masked.length; i++) {
        if (/\d/.test(masked[i])) {
            seen++;
            if (seen >= digitsCount) return i + 1;
        }
    }
    return masked.length;
}

const PhoneForm: React.FC<PriceFormProps> = ({
                                                 setTelInputToParent,
                                                 error,
                                                 spanClass,
                                                 inputClass,
                                                 defaultValue,
                                             }) => {
    const inputRef = useRef<HTMLInputElement | null>(null);

    // displayValue — то, что реально видит пользователь (может быть без каких-то скобок/дефисов, если он их стёр)
    const [displayValue, setDisplayValue] = useState(() => {
        const digits = normalizeTo8(onlyDigits(defaultValue));
        return maskFromDigits(digits);
    });

    // для выставления курсора после setState
    const pendingCaretRef = useRef<number | null>(null);

    // синхронизация, если defaultValue пришёл извне
    useEffect(() => {
        const digits = normalizeTo8(onlyDigits(defaultValue));
        const masked = maskFromDigits(digits);
        setDisplayValue(masked);
        setTelInputToParent(digits);
    }, [defaultValue, setTelInputToParent]);

    useLayoutEffect(() => {
        if (pendingCaretRef.current == null) return;
        const pos = pendingCaretRef.current;
        pendingCaretRef.current = null;

        const el = inputRef.current;
        if (!el) return;
        el.setSelectionRange(pos, pos);
    });

    const digitsToParent = useMemo(() => normalizeTo8(onlyDigits(displayValue)), [displayValue]);

    useEffect(() => {
        // всегда отдаём наверх цифры (хранение 8XXXXXXXXXX)
        setTelInputToParent(digitsToParent);
    }, [digitsToParent, setTelInputToParent]);

    return (
        <div className="tel_field">
            <input
                ref={inputRef}
                type="tel"
                inputMode="numeric"
                className={inputClass}
                placeholder="(999) 999-99-99"
                value={displayValue}
                aria-invalid={!!error}
                onChange={(e) => {
                    const raw = e.target.value;

                    // где курсор прямо сейчас (в raw, которое браузер уже применил)
                    const caret = e.target.selectionStart ?? raw.length;

                    // определяем тип изменения: вставка/удаление
                    const native = e.nativeEvent as InputEvent | undefined;
                    const inputType = native?.inputType ?? "";

                    const isDeletion =
                        inputType.startsWith("delete") || inputType === "deleteContentBackward" || inputType === "deleteContentForward";

                    // ограничиваем цифры до 11 (в хранении) — чтобы при вставке “простыни” не расползалось
                    const digitsAll = normalizeTo8(onlyDigits(raw));

                    if (isDeletion) {
                        // ✅ УДАЛЕНИЕ: оставляем то, что пользователь реально удалил (скобки/дефисы НЕ восстанавливаем)
                        // но при этом не даём расползаться по “левым” символам
                        // разрешаем только: цифры, пробел, скобки, дефис
                        let cleaned = raw.replace(/[^\d()\-\s]/g, "");

                        // если цифр стало больше 11 — подрежем через нормализацию и перерисуем маской (редкий крайний случай)
                        const cleanedDigits = normalizeTo8(onlyDigits(cleaned));
                        if (cleanedDigits.length !== normalizeTo8(onlyDigits(raw)).length) {
                            cleaned = maskFromDigits(cleanedDigits);
                        }

                        setDisplayValue(cleaned);
                        pendingCaretRef.current = caret; // курсор остаётся “как есть”
                        return;
                    }

                    // ✅ ВСТАВКА/ВВОД: красиво форматуем и аккуратно возвращаем курсор по количеству цифр до caret
                    const digitsBeforeCaret = onlyDigits(raw.slice(0, caret)).length;
                    const masked = maskFromDigits(digitsAll);

                    const nextCaret = caretPosAfterNDigits(masked, digitsBeforeCaret);

                    setDisplayValue(masked);
                    pendingCaretRef.current = nextCaret;
                }}
            />

            <div className="form_error">{error}</div>
            <span className={spanClass}>+7</span>
        </div>
    );
};

export default PhoneForm;