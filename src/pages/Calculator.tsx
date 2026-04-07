import React, {useMemo, useRef, useState} from "react";
import "../styles/calculator/calculator.css";
import "../styles/calculator/dropdown.scss";
import {PriceRequest} from "../models/PriceRequest";
import {Helmet, HelmetProvider} from "react-helmet-async";
import BoxSizes from "../components/forms/BoxSizes";
import SendCityAndStore from "../components/forms/SendCityAndStore";
import {CalculatorService} from "../services/CalculatorService"; // <-- путь проверьте
import {Box} from "../models/Box";
import {BtnSpinner} from "../components/fields/BtnSpinner";

type InputOptions = { length: number; width: number; height: number; amount: number };

const service = new CalculatorService();

const numberFmt = new Intl.NumberFormat("ru-RU");

const Calculator: React.FC = () => {
    const [departureCity, setDepartureCity] = useState("Самара");
    const [store, setStore] = useState("Wildberries");
    const [sendCity, setSendCity] = useState("Казань");

    const [inputs, setInputs] = useState<InputOptions[]>([
        {length: 0, width: 0, height: 0, amount: 0},
    ]);

    const [price, setPrice] = useState<number>(0);
    const [volume, setVolume] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>("");

    // ref на блок результата — чтобы скроллить туда
    const resultRef = useRef<HTMLDivElement | null>(null);

    // валидность и расчёт объёма в м³
    const {totalVolumeM3, isValid} = useMemo(() => {
        let v = 0;
        let amount = 0;
        let valid = true;

        for (const it of inputs) {
            const L = Number(it.length) || 0;
            const W = Number(it.width) || 0;
            const H = Number(it.height) || 0;
            const A = Number(it.amount) || 0;

            if (L <= 0 || W <= 0 || H <= 0 || A <= 0) {
                valid = false;
            }
            v += L * W * H * A;
            amount += A;
        }
        // см³ -> м³
        return {
            totalVolumeM3: v / 1_000_000,
            totalAmount: amount,
            isValid: valid && v > 0,
        };
    }, [inputs]);

    async function countPrice() {
        setError("");
        setPrice(0);
        setLoading(true);
        try {
            if (!isValid) {
                setPrice(0);
                return;
            }

            setVolume(totalVolumeM3);

            // PriceRequest( cityFrom, store, cityTo, volume, fragile, express, amount )
            const req = new PriceRequest(
                departureCity,
                store,
                sendCity,
                false
            );

            // Если API поддерживает коробки — можно передать:
            const boxes: Box[] = inputs.map((i) => ({
                length: Number(i.length) || 0,
                width: Number(i.width) || 0,
                height: Number(i.height) || 0,
                amount: Number(i.amount) || 0,
            }));

            const {price: p, volume: volFromServer} = await service.calculate(req, boxes);

            // сервер может вернуть округлённый/пересчитанный объём
            setVolume(Number.isFinite(volFromServer) && volFromServer > 0 ? volFromServer : totalVolumeM3);
            setPrice(p);
        } catch (e: any) {
            console.error(e);
            setError(e?.message || "Неизвестная ошибка при расчёте.");
            setPrice(0);
        } finally {
            setLoading(false);
            // аккуратный скролл к результату
            setTimeout(() => {
                resultRef.current?.scrollIntoView({behavior: "smooth", block: "start"});
            }, 0);
        }
    }

    return (
        <div className="page_content" style={{flexFlow: "column", minHeight: "90vh"}}>
            <HelmetProvider>
                <Helmet title="Калькулятор"/>
            </HelmetProvider>

            <div className="first_info_title" style={{marginTop: 120, marginBottom: 10, textAlign: "center"}}>
                Калькулятор заказов
            </div>

            <div ref={resultRef}></div>
            <SendCityAndStore
                handleSendCity={setSendCity}
                handleDepartureCity={setDepartureCity}
                handleStore={setStore}
                location="calculator"
            />

            <label className="calculator_label">Коробки (в см):</label>
            <BoxSizes inputs={inputs} handleInputs={setInputs}/>

            <button
                className="count_price_button"
                onClick={countPrice}
                disabled={loading || !isValid}
                title={!isValid ? "Заполните все размеры и количество (> 0)" : "Посчитать"}
            >
                {loading ? <BtnSpinner/> : "Посчитать"}
            </button>

            {/* Результат — внизу, скроллим сюда */}
            <div className="calc_actions" aria-live="polite" role="status">
                {!loading && error && (
                    <div className="result_inline error">Ошибка: {error}</div>
                )}

                {!loading && !error && price && (
                    price !== 0 ? (
                        <div className="result_inline">
              <span className="result_main">
                {numberFmt.format(Number(price))} ₽
              </span>
                            <span className="result_sep">•</span>
                            <span className="result_meta">
                объём {numberFmt.format(Number(Number(volume.toFixed(2))))} м³
              </span>
                        </div>
                    ) : (
                        <div className="result_inline warn">Данные введены некорректно</div>
                    )
                )}

                {loading && <div className="result_inline loading">Считаем…</div>}
            </div>
        </div>
    );
};

export default Calculator;
