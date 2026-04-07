// AdminChangeOrdersPage.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {Helmet, HelmetProvider} from "react-helmet-async";
import "../../styles/admin/admin_page.css";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import { format } from "date-fns";

import { Orders } from "../../models/Orders";
import { SupplyDTO } from "../../models/SupplyDTO";
import { Company } from "../../models/Company";

import AdminLayout from "../../components/layout/AdminLayout";
import { BASE_URLS } from "../../config/urls";
import { apiFetch } from "../../utils/api";

import {BoxInput, PaymentMethod, SupplyType} from "../../types/form";
import { useOrderSubmission } from "../../hooks/useOrderSubmission";
import { areBoxesValid, isPhoneMaskedValid } from "../../utils/validators";
import { ERRORS, PAYMENT } from "../../constants/strings";
import { Link, useParams } from "react-router-dom";

import CalculatorDropdown from "../../components/calculator/CalculatorDropdown";
import PhoneForm from "../../components/forms/PhoneForm";
import BoxSizes from "../../components/forms/BoxSizes";
import { RadioGroup } from "../../components/fields/RadioGroup";
import { BtnSpinner } from "../../components/fields/BtnSpinner";
import AddressSuggestInput from "../../components/schedule/AddressSuggestInput";

import {
    isAllowedWeekday,
    isAllowedWeekdayWithoutSunday,
} from "../../utils/dateUtils";

import {
    calcPickupPrice,
    formatRub,
    getAcceptanceDateForCutoff,
    isTolyattiCity,
} from "../../utils/utils";

import { CalculatorService } from "../../services/CalculatorService";
import { PriceRequest } from "../../models/PriceRequest";
import { buildBoxes } from "../../mappers/orderMappers";
import { sanitizePositiveInt } from "../../utils/inputs";

type Breakdown = {
    pickupPrice: number;
    markingPrice: number;
    logisticsPrice: number;
    totalPrice: number;
};

const MARKING_PRICE_PER_BOX = 50;
type TakeMode = "PICKUP" | "WAREHOUSE" | "NO";

function safeDate(x: any): Date | null {
    if (!x) return null;
    if (x instanceof Date) return isNaN(x.getTime()) ? null : x;
    const d = new Date(x);
    return isNaN(d.getTime()) ? null : d;
}

function onlyDigits(s: string) {
    return (s ?? "").replace(/\D/g, "");
}

function areBoxesFullyFilled(vals: BoxInput[]) {
    const rows = (vals || []).filter(
        (r) => Number(r.length) || Number(r.width) || Number(r.height) || Number(r.amount)
    );
    if (!rows.length) return false;
    return rows.every(
        (r) => Number(r.length) > 0 && Number(r.width) > 0 && Number(r.height) > 0 && Number(r.amount) > 0
    );
}

const AdminChangeOrdersPage: React.FC = () => {
    const { id } = useParams();

    // --- данные с бэка ---
    const [order, setOrder] = useState<Orders | null>(null);
    const [supply, setSupply] = useState<SupplyDTO | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);

    // --- стейты формы ---
    const [tel, setTel] = useState("");
    const [telError, setTelError] = useState("");

    const [inputs, setInputs] = useState<BoxInput[]>([{ length: 0, width: 0, height: 0, amount: 0 }]);
    const [supplyType, setSupplyType] = useState<SupplyType>("Короб");
    const [selectedStoreIndex, setSelectedStoreIndex] = useState(0);
    const [departureCity, setDepartureCity] = useState("");

    const [paymentOnline, setPaymentOnline] = useState(false);
    const [ozonNumber, setOzonNumber] = useState("");

    const [departureDate, setDepartureDate] = useState<Date | null>(null);
    const [acceptanceDate, setAcceptanceDate] = useState<Date | null>(null);

    const [comment, setComment] = useState("");
    const [entityIndex, setEntityIndex] = useState(0);

    // admin fields
    const [paymentStatus, setPaymentStatus] = useState(false);
    const [changeable, setChangeable] = useState(false);
    const [status, setStatus] = useState("");

    // как в ScheduleForm: адрес/маркировка/груз на складе + режим забора
    const [pickupAddress, setPickupAddress] = useState("");
    const [pickupAddressError, setPickupAddressError] = useState("");

    const [needMarking, setNeedMarking] = useState(false);
    const [markingBoxesCount, setMarkingBoxesCount] = useState<number>(0);
    const [markingError, setMarkingError] = useState("");

    const [takeMode, setTakeMode] = useState<TakeMode>("NO");
    const [cargoAlreadyAtWarehouse, setCargoAlreadyAtWarehouse] = useState(false);
    const willTaken = takeMode === "PICKUP";

    // submit flags
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [inputsValid, setInputsValid] = useState(true);

    // custom errors
    const [commentError, setCommentError] = useState("");
    const [ozonError, setOzonError] = useState("");
    const [dateError, setDateError] = useState("");

    const { submit } = useOrderSubmission();

    // refs for smooth scroll to first error
    const phoneBlockRef = useRef<HTMLDivElement>(null);
    const boxesErrorRef = useRef<HTMLDivElement>(null);
    const ozonRef = useRef<HTMLInputElement>(null);
    const commentRef = useRef<HTMLTextAreaElement>(null);
    const datePickerRef = useRef<HTMLDivElement>(null);
    const agreementInputRef = useRef<HTMLInputElement>(null);
    const companiesBlockRef = useRef<HTMLDivElement>(null);
    const pickupAddressRef = useRef<HTMLInputElement | null>(null);
    const markingCountRef = useRef<HTMLInputElement | null>(null);

    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
        const pm = order?.paymentMethod as PaymentMethod | undefined;
        if (pm) return pm;

        return "OFFICE";
    });
    const companyCashless = !!companies?.[entityIndex]?.cashless;

    // производные значения от supply
    const warehouse = supply ? supply.warehouses?.[selectedStoreIndex] ?? null : null;
    const pallet = supplyType === "Монопаллет" || supplyType === "Паллета";

    const departureDateStr = supply ? String(supply.departureDate) : "";
    const is1970 = departureDateStr === "1970-01-01";
    const is1980or1990 = departureDateStr === "1980-01-01" || departureDateStr === "1990-01-01";
    const needCustomDepartureDate = is1970 || is1980or1990;

    const storeIsOzon = warehouse?.store === "Ozon";
    const isTolyatti = useMemo(() => isTolyattiCity(String(departureCity ?? "")), [departureCity]);

    const companiesStrings: string[] = useMemo(
        () => companies?.map((c) => `${c.companyName} (${c.inn})`) ?? [],
        [companies]
    );

    // ====== NEW: логика noLogistics + "pickup уже существует" ======
    const noLogistics = supply?.id === 3;

    const [pickupAlreadyExists, setPickupAlreadyExists] = useState(false);
    const [pickupExistingOrderSendCity, setPickupExistingOrderSendCity] = useState<string | null>(null);

    const takeModeTouchedRef = useRef(false);
    const prevEntityIndexRef = useRef<number>(entityIndex);

    // --------- live calc ----------
    const calculator = useMemo(() => new CalculatorService(), []);
    const calcReqIdRef = useRef(0);

    const derived = useMemo(() => {
        const { volume, amount } = inputs.reduce(
            (acc, i) => ({
                volume: acc.volume + i.length * i.width * i.height * i.amount,
                amount: acc.amount + i.amount,
            }),
            { volume: 0, amount: 0 }
        );

        const volumeM3 = volume / 1_000_000;

        const pickup = willTaken
            ? (noLogistics
                ? calcPickupPrice(pickupAddress, volumeM3)
                : pickupAlreadyExists
                    ? 0
                    : calcPickupPrice(pickupAddress, volumeM3))
            : 0;

        const marking = noLogistics
            ? 0
            : needMarking
                ? Math.max(0, markingBoxesCount) * MARKING_PRICE_PER_BOX
                : 0;

        return { volumeM3, amount, pickup, marking };
    }, [
        inputs,
        willTaken,
        noLogistics,
        pickupAlreadyExists,
        pickupAddress,
        needMarking,
        markingBoxesCount,
    ]);

    const [breakdown, setBreakdown] = useState<Breakdown>({
        pickupPrice: 0,
        markingPrice: 0,
        logisticsPrice: 0,
        totalPrice: 0,
    });

    // синхронизация pickup/marking + noLogistics
    useEffect(() => {
        setBreakdown((prev) => ({
            pickupPrice: derived.pickup,
            markingPrice: noLogistics ? 0 : derived.marking,
            logisticsPrice: noLogistics ? 0 : prev.logisticsPrice || 0,
            totalPrice: noLogistics
                ? derived.pickup
                : derived.pickup + derived.marking + (prev.logisticsPrice || 0),
        }));
    }, [derived.pickup, derived.marking, noLogistics]);

    // логистика (если не noLogistics)
    useEffect(() => {
        if (!warehouse) return;

        if (noLogistics) {
            setBreakdown({
                pickupPrice: derived.pickup,
                markingPrice: 0,
                logisticsPrice: 0,
                totalPrice: derived.pickup,
            });
            return;
        }

        const boxesOk = areBoxesValid(inputs) && areBoxesFullyFilled(inputs);
        if (!boxesOk) {
            setBreakdown((prev) => ({
                pickupPrice: derived.pickup,
                markingPrice: derived.marking,
                logisticsPrice: 0,
                totalPrice: derived.pickup + derived.marking,
            }));
            return;
        }

        const myReqId = ++calcReqIdRef.current;
        const req = new PriceRequest(departureCity, warehouse.store, warehouse.sendCity, pallet);
        const boxesForCalc = buildBoxes(inputs);

        const t = window.setTimeout(async () => {
            try {
                const { price } = await calculator.calculate(req, boxesForCalc as any);
                if (myReqId !== calcReqIdRef.current) return;

                const logisticsSafe = Number.isFinite(price) ? Math.max(0, price) : 0;

                setBreakdown({
                    pickupPrice: derived.pickup,
                    markingPrice: derived.marking,
                    logisticsPrice: logisticsSafe,
                    totalPrice: derived.pickup + derived.marking + logisticsSafe,
                });
            } catch (e) {
                console.error(e);
            }
        }, 350);

        return () => window.clearTimeout(t);
    }, [
        inputs,
        departureCity,
        warehouse?.store,
        warehouse?.sendCity,
        pallet,
        calculator,
        warehouse,
        noLogistics,
        derived.pickup,
        derived.marking,
    ]);

    // ===== useEffect: грузим заказ по id =====
    useEffect(() => {
        if (!id) return;

        const loadOrder = async () => {
            try {
                const resp = await apiFetch(`${BASE_URLS.api}/orders/${id}`, {
                    method: "GET",
                    headers: { Accept: "application/json" },
                });

                const data: Orders = await resp.json();

                setOrder(data);
                const s = (data as any).supply ?? null;
                setSupply(s);

                // companies как объекты
                const comps: Company[] = (data as any).companies ?? [];
                setCompanies(comps);

                // телефон
                const p = (data as any).phoneNumber ?? "";
                const digits = onlyDigits(p);
                setTel(
                    digits && digits.length >= 11
                        ? `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`
                        : ""
                );

                // коробки
                if ((data as any).boxes?.length) {
                    setInputs(
                        (data as any).boxes.map((b: any) => ({
                            length: b.length,
                            width: b.width,
                            height: b.height,
                            amount: b.amount,
                        }))
                    );
                } else {
                    setInputs([{ length: 0, width: 0, height: 0, amount: 0 }]);
                }

                // тип поставки
                setSupplyType(((data as any).supplyType as SupplyType) ?? "Короб");

                // флаги / статусы
                setPaymentOnline(!!(data as any).paymentSite);
                setPaymentStatus(!!(data as any).paymentStatus);
                setChangeable(!!(data as any).changeable);
                setStatus((data as any).status ?? "");
                setOzonNumber((data as any).numberOzon ?? "");

                // даты
                setDepartureDate(safeDate((data as any).departureDate));
                setAcceptanceDate(safeDate((data as any).acceptanceDate));

                // комментарий
                setComment((data as any).comment ?? "");

                // адрес/маркировка/режим
                setPickupAddress((data as any).pickupAddress ?? "");
                setNeedMarking(!!(data as any).needMarking);
                setMarkingBoxesCount((data as any).markingBoxesCount ?? 0);

                const cargo = !!(data as any).cargoAlreadyAtWarehouse;
                const pickup = !!(data as any).willTaken;
                setCargoAlreadyAtWarehouse(cargo);
                setTakeMode(pickup ? "PICKUP" : cargo ? "WAREHOUSE" : "NO");

                // индекс компании по companyId (предпочтительно) или по entity
                const orderCompanyId = Number((data as any).companyId ?? 0);
                if (comps?.length) {
                    let idx = -1;
                    if (orderCompanyId) idx = comps.findIndex((c: any) => Number((c as any).id) === orderCompanyId);
                    if (idx < 0 && (data as any).entity) {
                        const ent = String((data as any).entity);
                        idx = comps.findIndex((c) => `${c.companyName} (${c.inn})`.includes(ent));
                    }
                    setEntityIndex(Math.max(0, idx));
                    prevEntityIndexRef.current = Math.max(0, idx);
                } else {
                    setEntityIndex(0);
                    prevEntityIndexRef.current = 0;
                }

                // склад / город отправки
                if (s?.warehouses?.length) {
                    const idxWh = s.warehouses.findIndex(
                        (w: any) => w.store === (data as any).store && w.sendCity === (data as any).sendCity
                    );
                    setSelectedStoreIndex(Math.max(0, idxWh));
                } else {
                    setSelectedStoreIndex(0);
                }

                if ((data as any).departureCity) {
                    setDepartureCity((data as any).departureCity);
                } else if (s?.departureCities?.length) {
                    setDepartureCity(s.departureCities[0].city);
                } else {
                    setDepartureCity("");
                }
            } catch (e) {
                console.error("Ошибка загрузки заказа", e);
            }
        };

        loadOrder();
    }, [id]);

    // Тольятти: только онлайн
    useEffect(() => {
        if (isTolyatti && !paymentOnline) setPaymentOnline(true);
    }, [isTolyatti, paymentOnline]);

    // noLogistics: принудительно PICKUP, без маркировки/логистики
    useEffect(() => {
        if (!noLogistics) return;

        setTakeMode("PICKUP");
        setCargoAlreadyAtWarehouse(false);

        setPickupAlreadyExists(false);
        setPickupExistingOrderSendCity(null);

        setNeedMarking(false);
        setMarkingBoxesCount(0);
        setMarkingError("");
    }, [noLogistics]);

    // автоподстановка адреса/комментария и takeMode (если не трогали руками)
    useEffect(() => {
        if (!companies?.length) return;

        const prevIdx = prevEntityIndexRef.current;
        const prevCompany: any = companies?.[prevIdx];
        const nextCompany: any = companies?.[entityIndex];
        if (!nextCompany) return;

        const prevAddress = String(prevCompany?.address ?? "");
        const nextAddress = String(nextCompany?.address ?? "");

        const prevComment = String(prevCompany?.comment ?? "");
        const nextComment = String(nextCompany?.comment ?? "");

        setPickupAddress((prev) => {
            const cur = String(prev ?? "");
            const shouldReplace = !cur.trim() || (prevAddress.trim() && cur.trim() === prevAddress.trim());
            return shouldReplace ? nextAddress : cur;
        });
        setPickupAddressError("");

        setComment((prev) => {
            const cur = String(prev ?? "");
            const shouldReplace = !cur.trim() || (prevComment.trim() && cur.trim() === prevComment.trim());
            return shouldReplace ? nextComment : cur;
        });
        setCommentError("");

        const hasPackaging = !!(nextCompany?.hasPackaging ?? nextCompany?.packaging ?? nextCompany?.isPackaging);

        if (!takeModeTouchedRef.current) {
            const nextMode: TakeMode = hasPackaging ? "WAREHOUSE" : "NO";
            setTakeMode(nextMode);
            setCargoAlreadyAtWarehouse(nextMode === "WAREHOUSE");
        } else {
            setCargoAlreadyAtWarehouse(takeMode === "WAREHOUSE");
        }

        prevEntityIndexRef.current = entityIndex;
    }, [entityIndex, companies, takeMode]);

    // acceptanceDate для проверки pickup-exists
    const acceptanceForPickupCheck = useMemo(() => {
        if (!warehouse) return null;

        if (isTolyatti && needCustomDepartureDate && departureDate) {
            return getAcceptanceDateForCutoff(departureDate, warehouse.sendCity, warehouse.store);
        } else if (!isTolyatti && needCustomDepartureDate && departureDate) {
            return departureDate;
        }

        return isTolyatti ? supply?.acceptanceDateTolyatti ?? null : supply?.acceptanceDate ?? null;
    }, [
        isTolyatti,
        needCustomDepartureDate,
        departureDate,
        warehouse?.sendCity,
        warehouse?.store,
        supply?.acceptanceDate,
        supply?.acceptanceDateTolyatti,
        warehouse,
        supply,
    ]);

    // проверка: уже есть забор на эту дату для компании (исключаем текущий заказ)
    useEffect(() => {
        let cancelled = false;

        async function run() {
            if (!willTaken || noLogistics) {
                setPickupAlreadyExists(false);
                setPickupExistingOrderSendCity(null);
                return;
            }
            if (!acceptanceForPickupCheck) return;
            if (!companies?.[entityIndex]?.id) return;

            try {
                const dateStr = format(acceptanceForPickupCheck, "yyyy-MM-dd");
                const companyId = `&companyId=${companies[entityIndex].id}`;
                const exclude = order?.id ? `&currentOrderId=${(order as any).id}` : "";

                const resp = await fetch(
                    `${BASE_URLS.api}/orders/pickup-exists?acceptanceDate=${dateStr}${companyId}${exclude}`,
                    { credentials: "include", headers: { Accept: "application/json" } }
                );
                if (!resp.ok) return;

                const data = await resp.json();
                if (cancelled) return;

                setPickupAlreadyExists(!!data.exists);
                setPickupExistingOrderSendCity(data.sendCity ?? null);
            } catch (e) {
                console.error(e);
            }
        }

        run();
        return () => {
            cancelled = true;
        };
    }, [noLogistics, willTaken, acceptanceForPickupCheck, order?.id, companies, entityIndex]);

    // пока не загрузили order/supply
    if (!order || !supply) {
        return (
            <AdminLayout>
                <HelmetProvider>
                    <Helmet title="Редактирование заказа"/>
                </HelmetProvider>
                <div className="schedule_form">
                    <div className="modal_window_title">Загрузка заявки...</div>
                </div>
            </AdminLayout>
        );
    }

    const filterDepartureDateWithCutoff = (baseFilter: (d: Date) => boolean) => (d: Date) => {
        if (!baseFilter(d)) return false;
        if (!needCustomDepartureDate) return true;
        return true;
    };

    function handleChangeMarkingBoxesCount(e: React.ChangeEvent<HTMLInputElement>) {
        const { cleaned, valid } = sanitizePositiveInt(e.target.value);
        if (!valid) {
            e.target.value = cleaned;
            return;
        }
        const newValue = Number(cleaned);
        setMarkingBoxesCount(Number.isFinite(newValue) ? newValue : 0);
        if (markingError) setMarkingError("");
    }

    // ---------------- handlers ----------------
    const handleSave = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);

        // reset errors
        setTelError("");
        setInputsValid(true);
        setOzonError("");
        setCommentError("");
        setDateError("");
        setPickupAddressError("");
        setMarkingError("");

        let firstErrorEl: HTMLElement | null = null;

        if (!companies.length) {
            firstErrorEl = companiesBlockRef.current || null;
        }

        if (!isPhoneMaskedValid(tel)) {
            setTelError(ERRORS.PHONE_INVALID);
            if (!firstErrorEl) firstErrorEl = phoneBlockRef.current || null;
        }

        if (!areBoxesValid(inputs) || !areBoxesFullyFilled(inputs)) {
            setInputsValid(false);
            if (!firstErrorEl) firstErrorEl = boxesErrorRef.current || null;
        }

        if (storeIsOzon && !ozonNumber.trim()) {
            setOzonError("Укажите номер заказа Ozon");
            if (!firstErrorEl) firstErrorEl = ozonRef.current || null;
        }

        if (needCustomDepartureDate && !departureDate) {
            setDateError("Пожалуйста, выберите дату отправки");
            if (!firstErrorEl) firstErrorEl = datePickerRef.current || null;
        }

        if (willTaken && cargoAlreadyAtWarehouse) {
            setPickupAddressError("Если груз уже на складе, забор груза выбрать нельзя.");
            if (!firstErrorEl) firstErrorEl = pickupAddressRef.current || null;
        }

        // адрес обязателен только если забора ещё нет
        if (willTaken && !pickupAlreadyExists && !pickupAddress.trim()) {
            setPickupAddressError("Пожалуйста, укажите адрес забора груза");
            if (!firstErrorEl) firstErrorEl = pickupAddressRef.current || null;
        }

        // маркировка запрещена при noLogistics
        if (!noLogistics && needMarking && (!markingBoxesCount || markingBoxesCount <= 0)) {
            setMarkingError("Введите кол-во коробов для маркировки");
            if (!firstErrorEl) firstErrorEl = markingCountRef.current || null;
        }

        if (!noLogistics && needMarking) {
            const totalBoxes = derived.amount;
            if (markingBoxesCount > totalBoxes) {
                setMarkingError(`Количество коробов для маркировки не может быть больше общего количества (${totalBoxes})`);
                if (!firstErrorEl) firstErrorEl = markingCountRef.current || null;
            }
        }

        if (firstErrorEl) {
            firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
            (firstErrorEl as any).focus?.();
            setIsSubmitting(false);
            return;
        }

        if (!warehouse) {
            setCommentError("Не удалось определить склад");
            setIsSubmitting(false);
            return;
        }

        try {
            await submit({
                boxesInputs: inputs,
                pallet,
                needCustomDepartureDate,
                supplyMeta: {
                    // как в ScheduleForm: entity string + companyId
                    entity: companiesStrings[entityIndex] ?? (order as any).entity ?? "",
                    companyId: (companies as any)[entityIndex]?.id ?? 0,

                    departureDate: departureDate ?? (supply as any).departureDate,
                    acceptanceDate: acceptanceDate ?? (supply as any).acceptanceDate,
                    acceptanceDateTolyatti: acceptanceDate ?? (supply as any).acceptanceDateTolyatti,

                    phoneMasked: tel,
                    sendCity: warehouse.sendCity,
                    selectedDepartureCity: departureCity,
                    store: warehouse.store,
                    supplyType,

                    willTaken,
                    pickupAddress,
                    cargoAlreadyAtWarehouse,

                    needMarking: noLogistics ? false : needMarking,
                    markingBoxesCount: noLogistics ? 0 : (needMarking ? markingBoxesCount : 0),

                    payment: paymentMethod,
                    comment,
                    ozonNumber,
                    supplyId: (supply as any).id,

                    // admin поля
                    paymentStatus,
                    changeable,
                    status,

                    baseOrder: order,
                },
            });

            window.location.assign(`${BASE_URLS.app}/admin/orders/${(order as any).id}`);
        } catch (e: any) {
            console.error(e);
            setCommentError("Ошибка отправки. Попробуйте ещё раз.");
            agreementInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const deleteOrder = (o: Orders) => {
        apiFetch(`${BASE_URLS.api}/delete/${(o as any).id}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
        }).then(function () {
            window.location.assign(`${BASE_URLS.app}/admin/orders`);
        });
    };

    // ---------------- render ----------------
    return (
        <AdminLayout>
            <HelmetProvider>
                <Helmet title="Редактирование заказа"/>
            </HelmetProvider>
            <div className="schedule_form" style={{ paddingTop: "150px", margin: "0 auto", maxWidth: 900 }}>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSave();
                    }}
                >
                    <div className="modal_window_title">Заполните все необходимые поля</div>

                    <div className="schedule_form_title" style={{ marginTop: 20, marginBottom: 5 }}>
                        Юридическое лицо
                    </div>

                    <div ref={companiesBlockRef} tabIndex={-1}>
                        {!companies.length ? (
                            <div className="form_error" style={{ height: "auto" }}>
                                Вы еще не заполнили данные о своих компаниях. Пожалуйста, заполните данные в{" "}
                                <Link to="/personal_account">личном кабинете</Link>
                            </div>
                        ) : (
                            <CalculatorDropdown
                                items={companiesStrings}
                                handleSelectClick={(idx: number) => setEntityIndex(Math.max(0, idx))}
                                selectTitle={companiesStrings[entityIndex]}
                            />
                        )}
                    </div>

                    <div ref={phoneBlockRef}>
                        <PhoneForm
                            setTelInputToParent={(v: string) => {
                                setTel(v);
                                setTelError("");
                            }}
                            error={telError}
                            spanClass="popup_span_tel"
                            inputClass="popup_tel_input"
                            defaultValue={tel}
                        />
                    </div>

                    <div className="schedule_form_title">Размеры и количество коробок/паллет</div>
                    <div
                        ref={boxesErrorRef}
                        className="form_error"
                        style={{ visibility: inputsValid ? "hidden" : "visible", top: 155 }}
                    >
                        Коробки заполнены не корректно
                    </div>

                    <BoxSizes
                        inputs={inputs}
                        handleInputs={(vals: BoxInput[]) => {
                            setInputs(vals);
                            setInputsValid(true);
                        }}
                    />

                    <div className="schedule_form_title">Тип поставки</div>
                    <RadioGroup
                        name="supplyType"
                        value={supplyType}
                        options={[
                            { label: "Короб", value: "Короб" },
                            { label: "Монопаллет", value: "Монопаллет" },
                            { label: "Паллета", value: "Паллета" },
                        ]}
                        onChange={(v) => setSupplyType(v as SupplyType)}
                    />

                    <div className="schedule_form_title">Склад</div>
                    <RadioGroup
                        name="store"
                        value={String(selectedStoreIndex)}
                        options={(supply as any).warehouses.map((w: any, i: number) => ({
                            label: w.warehouseName,
                            value: String(i),
                        }))}
                        onChange={(v) => setSelectedStoreIndex(parseInt(v, 10))}
                    />

                    {storeIsOzon && (
                        <div>
                            <div className="schedule_form_title">Номер заказа (Ozon)</div>
                            <input
                                ref={ozonRef}
                                type="text"
                                onInput={(e: any) => {
                                    setOzonNumber(e.target.value);
                                    if (ozonError) setOzonError("");
                                }}
                                style={{ marginTop: 15, marginLeft: 13, height: 25, width: 300 }}
                                defaultValue={ozonNumber}
                                aria-invalid={!!ozonError}
                            />
                            {ozonError && (
                                <div className="form_error" style={{ marginLeft: 13, marginTop: 6 }}>
                                    {ozonError}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="schedule_form_title">Город отправки</div>
                    <RadioGroup
                        name="departure city"
                        value={departureCity}
                        options={(supply as any).departureCities
                            .slice()
                            .sort((a: any, b: any) => a.city.localeCompare(b.city))
                            .map((c: any) => ({ label: c.city, value: c.city }))}
                        onChange={setDepartureCity}
                    />

                    {is1970 && (
                        <div ref={datePickerRef}>
                            <div className="schedule_form_title" style={{ marginBottom: 10 }}>
                                Дата отправки
                            </div>
                            <DatePicker
                                selected={departureDate}
                                onChange={(date) => {
                                    setDepartureDate(date as Date);
                                    if (dateError) setDateError("");
                                }}
                                calendarStartDay={1}
                                filterDate={filterDepartureDateWithCutoff(isAllowedWeekday)}
                                minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)}
                                dateFormat="dd.MM.yyyy"
                                placeholderText="Выберите дату..."
                            />
                            {dateError && <div className="form_error" style={{ marginTop: 6 }}>{dateError}</div>}
                        </div>
                    )}

                    {is1980or1990 && (
                        <div ref={datePickerRef}>
                            <div className="schedule_form_title" style={{ marginBottom: 10 }}>
                                Дата отправки
                            </div>
                            <DatePicker
                                selected={departureDate}
                                onChange={(date) => {
                                    setDepartureDate(date as Date);
                                    if (dateError) setDateError("");
                                }}
                                calendarStartDay={1}
                                filterDate={filterDepartureDateWithCutoff(isAllowedWeekdayWithoutSunday)}
                                minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)}
                                dateFormat="dd.MM.yyyy"
                                placeholderText="Выберите дату..."
                            />
                            {dateError && <div className="form_error" style={{ marginTop: 6 }}>{dateError}</div>}
                        </div>
                    )}

                    <div className="schedule_form_title">Требуется забор груза</div>
                    {noLogistics ? (
                        <RadioGroup
                            name="takeMode"
                            value={takeMode}
                            options={[{ label: "Да, требуется забор с адреса", value: "PICKUP" }]}
                            onChange={() => {
                                takeModeTouchedRef.current = true;
                                setTakeMode("PICKUP");
                                setCargoAlreadyAtWarehouse(false);
                                setPickupAddressError("");
                            }}
                        />
                    ) : (
                        <RadioGroup
                            name="takeMode"
                            value={takeMode}
                            options={[
                                { label: "Да, требуется забор с адреса", value: "PICKUP" },
                                { label: "Нет, привезём самостоятельно", value: "NO" },
                                { label: "Груз уже на складе", value: "WAREHOUSE" },
                            ]}
                            onChange={(v) => {
                                takeModeTouchedRef.current = true;
                                const mode = v as TakeMode;
                                setTakeMode(mode);
                                setCargoAlreadyAtWarehouse(mode === "WAREHOUSE");
                                if (mode !== "PICKUP") setPickupAddressError("");
                            }}
                        />
                    )}

                    {willTaken && pickupAlreadyExists && (
                        <div className="schedule_pickup_alert" style={{ marginTop: 12 }}>
                            <div className="schedule_pickup_alert_header">
                                <span className="schedule_pickup_alert_icon">i</span>
                                <span>Забор груза уже есть</span>
                            </div>
                            <div className="schedule_pickup_alert_text">
                                На этот приёмный день уже оформлен забор груза
                                {pickupExistingOrderSendCity ? <> (заказ в {pickupExistingOrderSendCity})</> : null}.
                                Этот заказ будет включён в существующий забор — стоимость забора не увеличится.
                            </div>
                        </div>
                    )}

                    {willTaken && !pickupAlreadyExists && (
                        <div>
                            <div className="schedule_form_title">Адрес забора груза</div>
                            <AddressSuggestInput
                                value={pickupAddress}
                                onChange={(v) => {
                                    setPickupAddress(v);
                                    if (pickupAddressError) setPickupAddressError("");
                                }}
                                error={pickupAddressError}
                                onClearError={() => setPickupAddressError("")}
                            />
                            <input ref={pickupAddressRef} style={{ position: "absolute", opacity: 0, height: 0, width: 0 }} />
                        </div>
                    )}

                    <div className="schedule_form_title">Доп. услуги</div>
                    <div className="schedule_extra_block">
                        <label className="schedule_check_row">
                            <input
                                type="checkbox"
                                checked={noLogistics ? false : needMarking}
                                disabled={noLogistics}
                                onChange={(e) => {
                                    const v = e.target.checked;
                                    setNeedMarking(v);
                                    setMarkingError("");
                                    if (!v) setMarkingBoxesCount(0);
                                }}
                            />
                            <span>Требуется маркировка коробов</span>
                        </label>

                        {!noLogistics && needMarking && (
                            <div style={{ marginTop: 10 }}>
                                <input
                                    ref={markingCountRef}
                                    className="schedule_text_input"
                                    value={markingBoxesCount ? String(markingBoxesCount) : ""}
                                    onChange={handleChangeMarkingBoxesCount}
                                    placeholder="Введите кол-во коробов, которое необходимо промаркировать"
                                />
                                {markingError && <div className="form_error" style={{ marginTop: 6 }}>{markingError}</div>}
                            </div>
                        )}
                    </div>

                    <div className="schedule_form_title">Способ оплаты</div>
                    <RadioGroup
                        name="paymentMethod"
                        value={paymentMethod}
                        options={
                            isTolyatti
                                ? (companyCashless
                                    ? [
                                        { label: PAYMENT.ONLINE, value: "ONLINE" },
                                        { label: PAYMENT.CASHLESS, value: "CASHLESS" },
                                    ]
                                    : [
                                        { label: PAYMENT.ONLINE, value: "ONLINE" },
                                    ])
                                : (companyCashless
                                    ? [
                                        { label: PAYMENT.ONLINE, value: "ONLINE" },
                                        { label: PAYMENT.OFFICE, value: "OFFICE" },
                                        { label: PAYMENT.CASHLESS, value: "CASHLESS" },
                                    ]
                                    : [
                                        { label: PAYMENT.ONLINE, value: "ONLINE" },
                                        { label: PAYMENT.OFFICE, value: "OFFICE" },
                                    ])
                        }
                        onChange={(v) => setPaymentMethod(v as PaymentMethod)}
                    />


                    <div className="schedule_form_title">Доп. комментарий</div>
                    <textarea
                        ref={commentRef}
                        className="schedule_comment"
                        placeholder="Укажите, откуда забрать товар или напишите иные комментарии"
                        onInput={(e: any) => {
                            setComment(e.target.value);
                            if (commentError) setCommentError("");
                        }}
                        defaultValue={comment}
                        aria-invalid={!!commentError}
                    />
                    {commentError && <div className="form_error" style={{ marginTop: 6 }}>{commentError}</div>}

                    {/* Предрасчёт (до сохранения) */}
                    <div className="schedule_total_alert" style={{ marginTop: 16 }}>
                        <div className="schedule_total_alert_header">
                            <span className="schedule_total_alert_icon">₽</span>
                            <span>Предрасчёт (до сохранения)</span>
                        </div>
                        <div className="schedule_total_rows">
                            <div className="schedule_total_row">
                                <span>Забор</span>
                                <b>{willTaken ? formatRub(breakdown.pickupPrice) : "—"}</b>
                            </div>
                            <div className="schedule_total_row">
                                <span>Маркировка</span>
                                <b>{!noLogistics && needMarking ? formatRub(breakdown.markingPrice) : "—"}</b>
                            </div>
                            <div className="schedule_total_row">
                                <span>Логистика</span>
                                <b>{!noLogistics && breakdown.logisticsPrice > 0 ? formatRub(breakdown.logisticsPrice) : "—"}</b>
                            </div>
                            <div className="schedule_total_divider" />
                            <div className="schedule_total_row schedule_total_row_total">
                                <span>Итого</span>
                                <b>{breakdown.totalPrice > 0 ? formatRub(breakdown.totalPrice) : formatRub(derived.pickup + derived.marking)}</b>
                            </div>
                        </div>
                        <div className="schedule_total_hint">
                            Финальный пересчёт выполняется на бэке при сохранении заявки.
                        </div>
                    </div>

                    {/* Текущие стоимости с бэка */}
                    <div className="schedule_total_alert" style={{ marginTop: 16 }}>
                        <div className="schedule_total_alert_header">
                            <span className="schedule_total_alert_icon">₽</span>
                            <span>Текущая стоимость (в заказе)</span>
                        </div>
                        <div className="schedule_total_rows">
                            <div className="schedule_total_row">
                                <span>Забор</span>
                                <b>{(order as any).pickupPrice ?? "—"}</b>
                            </div>
                            <div className="schedule_total_row">
                                <span>Маркировка</span>
                                <b>{(order as any).markingPrice ?? "—"}</b>
                            </div>
                            <div className="schedule_total_row">
                                <span>Логистика</span>
                                <b>{(order as any).logisticsPrice ?? "—"}</b>
                            </div>
                            <div className="schedule_total_divider" />
                            <div className="schedule_total_row schedule_total_row_total">
                                <span>Итого</span>
                                <b>{(order as any).price ?? "—"}</b>
                            </div>
                        </div>
                    </div>

                    <hr style={{ marginTop: 30 }} />

                    <div className="schedule_form_title">Оплачен</div>
                    <RadioGroup
                        name="paymentStatus"
                        value={paymentStatus ? "Да" : "Нет"}
                        options={[
                            { label: "Да", value: "Да" },
                            { label: "Нет", value: "Нет" },
                        ]}
                        onChange={(v) => setPaymentStatus(v === "Да")}
                    />

                    <div className="schedule_form_title">Изменяемый</div>
                    <RadioGroup
                        name="changeable"
                        value={changeable ? "Да" : "Нет"}
                        options={[
                            { label: "Да", value: "Да" },
                            { label: "Нет", value: "Нет" },
                        ]}
                        onChange={(v) => setChangeable(v === "Да")}
                    />

                    <div className="schedule_form_title">Статус</div>
                    <RadioGroup
                        name="status"
                        value={status}
                        options={[
                            { label: "Ожидает на ФФ", value: "Ожидает на ФФ" },
                            { label: "Ожидает оплаты", value: "Ожидает оплаты" },
                            { label: "Доставка на склад", value: "Доставка на склад" },
                            { label: "Доставлен", value: "Доставлен" },
                        ]}
                        onChange={(v) => setStatus(v)}
                    />

                    <button
                        type="submit"
                        className="schedule_form_button"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        style={{ margin: "30px auto 10px" }}
                    >
                        {isSubmitting ? <BtnSpinner /> : "Сохранить заявку"}
                    </button>

                    <button
                        type="button"
                        className="schedule_form_button"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        style={{ margin: "10px auto 50px" }}
                        onClick={() => deleteOrder(order)}
                    >
                        {isSubmitting ? <BtnSpinner /> : "Удалить заявку"}
                    </button>
                </form>
            </div>
        </AdminLayout>
    );
};

export default AdminChangeOrdersPage;
