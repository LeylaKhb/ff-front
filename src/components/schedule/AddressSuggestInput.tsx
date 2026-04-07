import React, {useEffect, useRef, useState} from "react";
import {BASE_URLS} from "../../config/urls";

type SuggestItem = { value: string; unrestrictedValue: string };

export default function AddressSuggestInput({
                                                value,
                                                onChange,
                                                error,
                                                onClearError,
                                                onSetError, // ✅ добавили: чтобы ставить ошибку из компонента
                                                onValidChange, // ✅ опционально: сообщать родителю валидность
                                            }: {
    value: string;
    onChange: (v: string) => void;
    error?: string;
    onClearError?: () => void;
    onSetError?: (msg: string) => void;
    onValidChange?: (valid: boolean) => void;
}) {
    const [query, setQuery] = useState(value);
    const [items, setItems] = useState<SuggestItem[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [touched, setTouched] = useState(false);

    // ✅ храним то, что было выбрано именно из подсказки
    const [selectedUnrestricted, setSelectedUnrestricted] = useState<string | null>(null);

    const timerRef = useRef<any>(null);

    useEffect(() => {
        const v = (value ?? "");
        setQuery(v);

        // ✅ Если пользователь НЕ трогал поле, и значение пришло извне — считаем его валидным "по умолчанию"
        // (иначе автоподстановка из компании всегда будет считаться ручным вводом)
        if (!touched && v) {
            setSelectedUnrestricted(v);
        } else if (!touched && !v) {
            setSelectedUnrestricted(null);
        }

        setItems([]);
        setOpen(false);
    }, [value, touched]);

    // ✅ сообщаем валидность наружу, если нужно
    useEffect(() => {
        if (!onValidChange) return;
        const q = query.trim();
        const valid = !!selectedUnrestricted && q.length > 0 && q === selectedUnrestricted;
        onValidChange(valid);
    }, [query, selectedUnrestricted, onValidChange]);

    useEffect(() => {
        if (timerRef.current) clearTimeout(timerRef.current);

        const q = query.trim();
        if (!touched) {
            setItems([]);
            setOpen(false);
            return;
        }

        if (q.length < 3) {
            setItems([]);
            setOpen(false);
            return;
        }

        timerRef.current = setTimeout(async () => {
            try {
                setLoading(true);
                const res = await fetch(
                    `${BASE_URLS.api}/addresses/suggest?query=${encodeURIComponent(q)}`,
                    { method: "GET", headers: { "Accept": "application/json" } }
                );
                const data = await res.json();
                const list: SuggestItem[] = (data?.suggestions ?? []).map((x: any) => ({
                    value: x.value,
                    unrestrictedValue: x.unrestrictedValue,
                }));
                setItems(list);

                // Открываем только если есть подсказки
                setOpen(list.length > 0);
            } catch (e) {
                setItems([]);
                setOpen(false);
            } finally {
                setLoading(false);
            }
        }, 250);

        return () => timerRef.current && clearTimeout(timerRef.current);
    }, [query, touched]);

    // ✅ единая проверка
    const validateSelected = () => {
        const q = query.trim();
        const ok = !!selectedUnrestricted && q === selectedUnrestricted;

        if (!ok) {
            onSetError?.("Адрес необходимо выбрать из подсказок. Дополнительную информацию укажите в поле «Комментарий»");
        } else {
            onClearError?.();
        }

        return ok;
    };

    return (
        <div style={{ position: "relative", marginTop: 15 }}>
      <textarea
          className="schedule_textarea_input"
          value={query}
          rows={3}
          onChange={(e) => {
              const v = e.target.value;
              setTouched(true);
              setQuery(v);
              onChange(v);

              // ✅ любое ручное изменение = выбор больше не действителен
              setSelectedUnrestricted(null);

              if (error) onClearError?.();
          }}
          onFocus={() => {
              if (touched && items.length) setOpen(true);
          }}
          onBlur={() => {
              // даём кликнуть по подсказке (onMouseDown), потом закрываем и валидируем
              setTimeout(() => {
                  setOpen(false);
                  if (touched) validateSelected();
              }, 150);
          }}
          style={{
              width: "100%",
              borderRadius: 6,
              border: "1px solid #000",
              fontSize: 14,
              padding: 10,
              resize: "none",
              lineHeight: 1.3,
          }}
          aria-invalid={!!error}
          placeholder="Начните вводить адрес..."
      />

            {loading && touched && (
                <div style={{ fontSize: 12, marginTop: 6, opacity: 0.7 }}>Поиск...</div>
            )}

            {open && touched && items.length > 0 && (
                <div
                    style={{
                        position: "absolute",
                        zIndex: 50,
                        top: 80,
                        left: 0,
                        right: 0,
                        background: "#fff",
                        border: "1px solid #e6e6e6",
                        borderRadius: 8,
                        overflow: "hidden",
                        maxHeight: 240,
                        overflowY: "auto",
                    }}
                >
                    {items.map((it, idx) => (
                        <div
                            key={idx}
                            onMouseDown={() => {
                                // ✅ выбор из подсказки
                                setTouched(true);
                                setSelectedUnrestricted(it.unrestrictedValue);

                                onChange(it.unrestrictedValue);
                                setQuery(it.unrestrictedValue);

                                setOpen(false);
                                onClearError?.();
                            }}
                            style={{
                                padding: "10px 12px",
                                cursor: "pointer",
                                borderBottom: idx === items.length - 1 ? "none" : "1px solid #f2f2f2",
                            }}
                        >
                            {it.value}
                        </div>
                    ))}
                </div>
            )}

            {error && (
                <div className="form_error" style={{ marginTop: 6 }}>
                    {error}
                </div>
            )}
        </div>
    );
}