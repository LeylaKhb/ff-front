import React, {useEffect, useMemo, useRef, useState} from 'react';
import {SupplyDTO} from '../../models/SupplyDTO';
import {Orders} from '../../models/Orders';
import {Person} from '../../models/Person';
import '../../styles/schedule/schedule_form.css';
import PhoneForm from '../forms/PhoneForm';
import BoxSizes from '../forms/BoxSizes';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import {Link} from 'react-router-dom';
import CalculatorDropdown from '../calculator/CalculatorDropdown';
import {PriceRequest} from '../../models/PriceRequest';
import {areBoxesValid, isPhoneMaskedValid} from '../../utils/validators';
import {
    isAfterCutoff22,
    isAfterCutoff22Today,
    isAllowedWeekday,
    isAllowedWeekdayWithoutSunday,
    isPastTolyattiAcceptance,
    isTomorrowByTimeZone
} from '../../utils/dateUtils';
import {useOrderSubmission} from '../../hooks/useOrderSubmission';
import {BoxInput, DepartureCityChoice, PaymentMethod, SupplyType, TakeMode} from '../../types/form';
import {ERRORS} from '../../constants/strings';
import {BtnSpinner} from "../fields/BtnSpinner";
import {RadioGroup} from "../fields/RadioGroup";
import {BASE_URLS} from "../../config/urls";
import {format} from "date-fns";
import AddressSuggestInput from './AddressSuggestInput';
import {Company} from "../../models/Company";
import {CalculatorService} from "../../services/CalculatorService";
import {buildBoxes} from "../../mappers/orderMappers";
import successCheck from "../../static/icons/check.gif";
import {calcPickupPrice, getAcceptanceDateForCutoff, isTolyattiCity, toPaykeeperSum} from "../../utils/utils";
import {sanitizePositiveInt} from "../../utils/inputs";

interface Props {
    supply: SupplyDTO;
    companies?: Company[];
    order?: Orders;
    person?: Person;
    departureCityChoice?: DepartureCityChoice,
    onStayInSchedule?: () => void;
}

type Breakdown = {
    pickupPrice: number;
    markingPrice: number;
    logisticsPrice: number;
    totalPrice: number;
};

const MARKING_PRICE_PER_BOX = 50;

export default function ScheduleForm({
    supply,
    companies = [],
    order,
    person,
    departureCityChoice,
    onStayInSchedule
}: Props) {
    // ---------------- state ----------------
    const [tel, setTel] = useState(() => {
        return order?.phoneNumber ?? person?.phone ?? '';
    });
    const [telError, setTelError] = useState('');

    const [inputs, setInputs] = useState<BoxInput[]>(() => {
        if (order?.boxes?.length) {
            return order.boxes.map(b => ({length: b.length, width: b.width, height: b.height, amount: b.amount}));
        }
        return [{length: 0, width: 0, height: 0, amount: 0}];
    });

    const [supplyType, setSupplyType] = useState<SupplyType>((order?.supplyType as SupplyType) ?? 'Короб');

    const [selectedStoreIndex, setSelectedStoreIndex] = useState(() => {
        if (!order) return 0;
        const idx = supply.warehouses.findIndex(w => w.store === order.store && w.sendCity === order.sendCity);
        return Math.max(0, idx);
    });

    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
        const pm = order?.paymentMethod as PaymentMethod | undefined;
        if (pm) return pm;

        return "OFFICE";
    });

    const [ozonNumber, setOzonNumber] = useState(order?.numberOzon ?? '');
    const [departureDate, setDepartureDate] = useState<Date | null>(order?.departureDate ?? null);
    const [acceptanceDate, setAcceptanceDate] = useState<Date | null>(order?.acceptanceDate ?? null);
    const departureCity = order?.departureCity ?? departureCityChoice;
    const departureCitySafe: string = (order?.departureCity ?? departureCityChoice ?? "").toString();

    const companiesStrings: string[] =
        companies?.map(c => `${c.companyName} (${c.inn})`) ?? [];

    const [entityIndex, setEntityIndex] = useState(() => {
        if (!companiesStrings.length || !order?.entity) return 0;
        const idx = companiesStrings.findIndex(c => c.includes(order.entity!));
        return Math.max(0, idx);
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createdOrder, setCreatedOrder] = useState<Orders | null>(order ?? null);
    const [inputsValid, setInputsValid] = useState(true);
    const [isPaying, setIsPaying] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const noLogistics = supply?.id === 3;

    const [pickupAddress, setPickupAddress] = useState<string>(order?.pickupAddress ?? "");
    const [needMarking, setNeedMarking] = useState<boolean>(order?.needMarking ?? false);
    const [markingBoxesCount, setMarkingBoxesCount] = useState<number>(order?.markingBoxesCount ?? 0);
    const [pickupAlreadyExists, setPickupAlreadyExists] = useState(false);
    const [pickupExistingOrderSendCity, setPickupExistingOrderSendCity] = useState<string | null>(null);
    const [takeMode, setTakeMode] = useState<TakeMode>(() => {
        if (noLogistics) return 'PICKUP';
        if (order) {
            if (order.willTaken) return 'PICKUP';
            if (order.cargoAlreadyAtWarehouse) return 'WAREHOUSE';
            return 'NO';
        }

        return 'NO';
    });

    const [cargoAlreadyAtWarehouse, setCargoAlreadyAtWarehouse] = useState<boolean>(() => {
        if (order) return !!order.cargoAlreadyAtWarehouse;
        return false;
    });
    const willTaken = takeMode === 'PICKUP';
    const [comment, setComment] = useState<string>(order?.comment ?? "");

    // custom errors
    const [commentError, setCommentError] = useState('');
    const [ozonError, setOzonError] = useState('');
    const [dateError, setDateError] = useState('');
    const [agreementError, setAgreementError] = useState('');
    const [pickupAddressError, setPickupAddressError] = useState("");
    const [markingError, setMarkingError] = useState("");
    const [pickupAddressValid, setPickupAddressValid] = useState<boolean>(false);

    const [breakdown, setBreakdown] = useState<Breakdown>({
        pickupPrice: 0,
        markingPrice: 0,
        logisticsPrice: 0,
        totalPrice: 0,
    });

    const {submit} = useOrderSubmission();

    const warehouse = supply.warehouses[selectedStoreIndex];
    const pallet = supplyType === 'Монопаллет' || supplyType === 'Паллета';

    const needCustomDepartureDate =
        String(supply.departureDate) === '1970-01-01' ||
        String(supply.departureDate) === '1980-01-01' ||
        String(supply.departureDate) === '1990-01-01';
    const storeIsOzon = warehouse.store === 'Ozon';
    const isTolyatti = isTolyattiCity(departureCitySafe);
    const companyCashless = !!companies?.[entityIndex]?.cashless;

    // refs for smooth scroll to first error
    const phoneBlockRef = useRef<HTMLDivElement>(null);
    const boxesErrorRef = useRef<HTMLDivElement>(null);
    const ozonRef = useRef<HTMLInputElement>(null);
    const commentRef = useRef<HTMLTextAreaElement>(null);
    const datePickerRef = useRef<HTMLDivElement>(null);
    const agreementInputRef = useRef<HTMLInputElement>(null);
    const companiesBlockRef = useRef<HTMLDivElement>(null);
    const paymentFormRef = useRef<HTMLFormElement>(null);
    const pickupAddressRef = useRef<HTMLInputElement | null>(null);
    const markingCountRef = useRef<HTMLInputElement | null>(null);
    const formRootRef = useRef<HTMLDivElement>(null);

    const payFlowRef = useRef(false);
    const calculator = useMemo(() => new CalculatorService(), []);
    const calcReqIdRef = useRef(0);
    const takeModeTouchedRef = useRef(false);

    // запоминаем предыдущую компанию, чтобы корректно понимать "автоподставлено/вручную"
    const prevEntityIndexRef = useRef<number>(entityIndex);

    useEffect(() => {
        if (!willTaken || pickupAlreadyExists) {
            setPickupAddressError("");
            setPickupAddressValid(true); // когда адрес не требуется/не влияет
        }
    }, [willTaken, pickupAlreadyExists]);

    useEffect(() => {
        if (!noLogistics) return;
        setTakeMode('PICKUP');
        setCargoAlreadyAtWarehouse(false);
        setPickupAlreadyExists(false);
        setPickupExistingOrderSendCity(null);
        setNeedMarking(false);
        setMarkingBoxesCount(0);
        setMarkingError('');
    }, [noLogistics]);

    useEffect(() => {
        if (order) return;
        if (!companies?.length) return;

        const prevIdx = prevEntityIndexRef.current;
        const prevCompany: any = companies?.[prevIdx];
        const nextCompany: any = companies?.[entityIndex];

        // если компании нет — ничего не делаем
        if (!nextCompany) return;

        const prevAddress = String(prevCompany?.address ?? "");
        const nextAddress = String(nextCompany?.address ?? "");

        const prevComment = String(prevCompany?.comment ?? "");
        const nextComment = String(nextCompany?.comment ?? "");

        // 1) адрес: подставляем если пусто или совпадает с предыдущей автоподстановкой
        setPickupAddress((prev) => {
            const cur = String(prev ?? "");
            const shouldReplace =
                !cur.trim() || (prevAddress.trim() && cur.trim() === prevAddress.trim());
            return shouldReplace ? nextAddress : cur;
        });
        setPickupAddressError("");

        // 2) комментарий: аналогично
        setComment((prev) => {
            const cur = String(prev ?? "");
            const shouldReplace =
                !cur.trim() || (prevComment.trim() && cur.trim() === prevComment.trim());
            return shouldReplace ? nextComment : cur;
        });
        setCommentError("");

        // 3) груз уже на складе: если у тебя логика "как у компании" — просто ставим
        const hasPackaging = !!(nextCompany?.hasPackaging ?? nextCompany?.packaging ?? nextCompany?.isPackaging);

        if (!takeModeTouchedRef.current) {
            const nextMode: TakeMode = hasPackaging ? 'WAREHOUSE' : 'NO';
            setTakeMode(nextMode);
            setCargoAlreadyAtWarehouse(nextMode === 'WAREHOUSE');
        } else {
            // если пользователь трогал руками — просто синхронизируем флаг cargo с текущим режимом
            setCargoAlreadyAtWarehouse(takeMode === 'WAREHOUSE');
        }
        if (noLogistics) {
            setTakeMode("PICKUP");
            setCargoAlreadyAtWarehouse(false);
        }
        prevEntityIndexRef.current = entityIndex;
    }, [entityIndex, companies, order, takeMode]);

    useEffect(() => {
        if (order) return;
        if (isTolyatti) {
            if (companyCashless) {
                setPaymentMethod((prev) => (prev === "OFFICE" ? "CASHLESS" : prev));
            } else {
                setPaymentMethod("ONLINE");
            }
            return;
        }
        if (companyCashless) {
            setPaymentMethod((prev) => (prev === "OFFICE" ? "CASHLESS" : prev));
        }
    }, [entityIndex, companyCashless, isTolyatti, order]);

    useEffect(() => {
        if (payFlowRef.current && paymentMethod === "ONLINE" && createdOrder?.id && paymentFormRef.current) {
            paymentFormRef.current.submit();
        }
    }, [createdOrder, paymentMethod]);

    useEffect(() => {
        const popupSchedule = formRootRef.current?.closest('.popup_schedule');
        if (!popupSchedule) return;

        popupSchedule.classList.toggle('popup_schedule_success', showSuccessModal);

        return () => {
            popupSchedule.classList.remove('popup_schedule_success');
        };
    }, [showSuccessModal]);

    const derived = useMemo(() => {
        const {volume, amount} = inputs.reduce(
            (acc, i) => ({
                volume: acc.volume + i.length * i.width * i.height * i.amount,
                amount: acc.amount + i.amount,
            }),
            {volume: 0, amount: 0}
        );
        const volumeM3 = volume / 1_000_000;

        const pickup = willTaken
            ? (noLogistics ? calcPickupPrice(pickupAddress, volumeM3) : (pickupAlreadyExists ? 0 : calcPickupPrice(pickupAddress, volumeM3)))
            : 0;

        const marking = noLogistics ? 0 : (needMarking ? (Math.max(0, markingBoxesCount) * MARKING_PRICE_PER_BOX) : 0);

        return {volumeM3, amount, pickup, marking};
    }, [inputs, willTaken, pickupAlreadyExists, pickupAddress, needMarking, markingBoxesCount, noLogistics]);

    useEffect(() => {
        setBreakdown(prev => ({
            pickupPrice: derived.pickup,
            markingPrice: noLogistics ? 0 : derived.marking,
            logisticsPrice: noLogistics ? 0 : (prev.logisticsPrice || 0),
            totalPrice: noLogistics
                ? derived.pickup
                : (derived.pickup + derived.marking + (prev.logisticsPrice || 0)),
        }));
    }, [derived.pickup, derived.marking, noLogistics]);

    useEffect(() => {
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
            // коробки не готовы -> логистику сбрасываем
            setBreakdown({
                pickupPrice: derived.pickup,
                markingPrice: derived.marking,
                logisticsPrice: 0,
                totalPrice: derived.pickup + derived.marking,
            });
            return;
        }

        const myReqId = ++calcReqIdRef.current;
        const priceRequestDepartureDate = departureDate ?? new Date(supply.departureDate);
        const priceReq = new PriceRequest(
            departureCitySafe,
            warehouse.store,
            warehouse.sendCity,
            pallet,
            priceRequestDepartureDate
        );

        const boxesForCalc = buildBoxes(inputs); // если buildBoxes у тебя доступен

        const t = window.setTimeout(async () => {
            try {
                const {price} = await calculator.calculate(priceReq, boxesForCalc as any);

                if (myReqId !== calcReqIdRef.current) return; // устаревший ответ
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
    }, [noLogistics, inputs, warehouse.store, warehouse.sendCity, pallet, willTaken, derived.volumeM3, derived.amount,
        derived.pickup, derived.marking, calculator, departureCitySafe, departureDate, supply.departureDate
    ]);

    const acceptanceForPickupCheck = useMemo(() => {
        if (isTolyatti && needCustomDepartureDate && departureDate) {
            return getAcceptanceDateForCutoff(departureDate, warehouse.sendCity, warehouse.store);
        } else if (!isTolyatti && needCustomDepartureDate && departureDate) {
            return departureDate;
        }

        // обычный supply
        return isTolyatti ? supply.acceptanceDateTolyatti : supply.acceptanceDate;
    }, [
        needCustomDepartureDate,
        departureDate,
        warehouse.sendCity,
        warehouse.store,
        supply.acceptanceDate,
        supply.acceptanceDateTolyatti,
        isTolyatti
    ]);

    useEffect(() => {
        let cancelled = false;

        async function run() {
            if (!willTaken || noLogistics) {
                setPickupAlreadyExists(false);
                setPickupExistingOrderSendCity(null);
                return;
            }
            if (!acceptanceForPickupCheck) return;

            try {
                const dateStr = format(acceptanceForPickupCheck, "yyyy-MM-dd");
                const companyId = `&companyId=${companies[entityIndex].id}`;
                const exclude = order?.id ? `&currentOrderId=${order.id}` : "";

                console.log(`${BASE_URLS.api}/orders/pickup-exists?acceptanceDate=${dateStr}${companyId}${exclude}`)
                const resp = await fetch(`${BASE_URLS.api}/orders/pickup-exists?acceptanceDate=${dateStr}${companyId}${exclude}`, {
                    credentials: "include",
                    headers: {Accept: "application/json"}
                })
                if (!resp.ok) return;
                const data = await resp.json();
                console.log(data);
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

    function handleChangeMarkingBoxesCount(e: React.ChangeEvent<HTMLInputElement>) {
        const {cleaned, valid} = sanitizePositiveInt(e.target.value);

        if (!valid) {
            e.target.value = cleaned; // как у тебя было
            return;
        }

        const newValue = Number(cleaned);
        setMarkingBoxesCount(Number.isFinite(newValue) ? newValue : 0);
    }

    const handleCompanyChange = (idx: number) => {
        setEntityIndex(Math.max(0, idx));
    };

    function areBoxesFullyFilled(inputs: BoxInput[]) {
        // Берём только строки, где пользователь хоть что-то начал вводить
        const rows = (inputs || []).filter(r =>
            Number(r.length) || Number(r.width) || Number(r.height) || Number(r.amount)
        );

        if (!rows.length) return false;

        return rows.every(r =>
            Number(r.length) > 0 &&
            Number(r.width) > 0 &&
            Number(r.height) > 0 &&
            Number(r.amount) > 0
        );
    }

    // ---------------- handlers ----------------
    const handleSaveOrPay = async (isPayment: boolean) => {
        if (isSubmitting || isPaying) return;
        if (isPayment) setIsPaying(true);
        else setIsSubmitting(true);

        // reset errors
        setTelError('');
        setInputsValid(true);
        setOzonError('');
        setCommentError('');
        setDateError('');
        setAgreementError('');
        setPickupAddressError('');
        setMarkingError('');

        // collect first error target
        let firstErrorEl: HTMLElement | null = null;

        if (!companies.length) {
            firstErrorEl = companiesBlockRef.current || null;
        }
        if (!isPhoneMaskedValid(tel)) {
            setTelError(ERRORS.PHONE_INVALID);
            if (!firstErrorEl) firstErrorEl = phoneBlockRef.current || null;
        }
        if (!areBoxesValid(inputs)) {
            setInputsValid(false);
            if (!firstErrorEl) firstErrorEl = boxesErrorRef.current || null;
        }
        if (storeIsOzon && !ozonNumber.trim()) {
            setOzonError('Укажите номер заказа Ozon');
            if (!firstErrorEl) firstErrorEl = ozonRef.current || null;
        }
        if (needCustomDepartureDate && !departureDate) {
            setDateError('Пожалуйста, выберите дату отправки');
            if (!firstErrorEl) firstErrorEl = datePickerRef.current || null;
        }
        if (needCustomDepartureDate && departureDate) {
            if (!isTolyatti) {
                if (isTomorrowByTimeZone(departureDate) && isAfterCutoff22Today()) {
                    setDateError("Запись на завтра доступна только до 22:00. Выберите другую дату.");
                    if (!firstErrorEl) firstErrorEl = datePickerRef.current || null;
                }
            } else {
                const acceptanceDateForCutoff = getAcceptanceDateForCutoff(
                    departureDate,
                    warehouse.sendCity,
                    warehouse.store
                );
                if (isPastTolyattiAcceptance(acceptanceDateForCutoff)) {
                    setDateError("Приём в Тольятти осуществляется только по средам и пятницам. Выбранная дата относится к уже прошедшему приёму — выберите другую дату.");
                    if (!firstErrorEl) firstErrorEl = datePickerRef.current || null;
                } else if (isAfterCutoff22(acceptanceDateForCutoff)) {
                    setDateError("Приём в Тольятти осуществляется только по средам и пятницам. Запись доступна до 22:00 накануне приёма.");
                    if (!firstErrorEl) firstErrorEl = datePickerRef.current || null;
                }
            }
        }
        if (willTaken && !pickupAlreadyExists) {
            if (!pickupAddress.trim()) {
                setPickupAddressError("Пожалуйста, укажите адрес забора груза");
                if (!firstErrorEl) firstErrorEl = pickupAddressRef.current || null;
            } else if (!pickupAddressValid) {
                setPickupAddressError("Выберите адрес из подсказок. Ручной ввод/добавление текста не допускается.");
                if (!firstErrorEl) firstErrorEl = pickupAddressRef.current || null;
            }
        }
        if (willTaken && cargoAlreadyAtWarehouse) {
            setPickupAddressError("Если груз уже на складе, забор груза выбрать нельзя.");
            if (!firstErrorEl) firstErrorEl = pickupAddressRef.current || null;
        }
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
        if (!noLogistics && areBoxesValid(inputs) && breakdown.logisticsPrice <= 0) {
            setAgreementError("Подождите, рассчитываем стоимость логистики…");
            if (!firstErrorEl) firstErrorEl = agreementInputRef.current || null;
        }
        if (!order) {
            const agreed = !!agreementInputRef.current?.checked;
            if (!agreed) {
                setAgreementError('Необходимо подтвердить согласие с условиями');
                if (!firstErrorEl) firstErrorEl = agreementInputRef.current || null;
            }
        }

        if (firstErrorEl) {
            firstErrorEl.scrollIntoView({behavior: 'smooth', block: 'center'});
            (firstErrorEl as any).focus?.();
            setIsSubmitting(false);
            setIsPaying(false);
            return;
        }

        try {
            const result = await submit({
                boxesInputs: inputs,
                pallet,
                needCustomDepartureDate,
                supplyMeta: {
                    entity: companiesStrings[entityIndex] ?? createdOrder?.entity ?? '',
                    departureDate: departureDate ?? supply.departureDate,
                    acceptanceDate: acceptanceDate ?? supply.acceptanceDate,
                    acceptanceDateTolyatti: acceptanceDate ?? supply.acceptanceDateTolyatti,
                    phoneMasked: tel,
                    sendCity: warehouse.sendCity,
                    selectedDepartureCity: departureCitySafe,
                    store: warehouse.store,
                    supplyType,
                    willTaken,
                    pickupAddress,
                    payment: paymentMethod,
                    comment,
                    ozonNumber,
                    supplyId: supply.id,
                    companyId: companies[entityIndex].id ?? 0,
                    baseOrder: order,

                    needMarking,
                    markingBoxesCount: needMarking ? markingBoxesCount : 0,
                    cargoAlreadyAtWarehouse
                },
            });
            if (!isPayment) {
                setShowSuccessModal(true);
                return;
            } else {
                payFlowRef.current = true;
                setCreatedOrder(result.created);
            }
        } catch (e: any) {
            if (e?.code === 'AFTER_CUTOFF') {
                setAgreementError(ERRORS.AFTER_CUTOFF);
            } else if (e?.code === 'BACKEND_ERROR') {
                setAgreementError(e?.message || 'Ошибка отправки. Попробуйте ещё раз.');
            } else {
                console.error(e);
                setAgreementError('Ошибка отправки. Попробуйте ещё раз.');
            }
            agreementInputRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
        } finally {
            if (isPayment) setIsPaying(false);
            else setIsSubmitting(false);
        }
    };

    const filterDepartureDateWithCutoff = (baseFilter: (d: Date) => boolean) => (d: Date) => {
        if (!baseFilter(d)) return false;
        if (!needCustomDepartureDate) return true;
        return !(isTomorrowByTimeZone(d) && isAfterCutoff22Today());

    };

    if (!order && !departureCity) {
        return (
            <div className="schedule_form">
                <div className="form_error" style={{height: "auto", marginTop: 10}}>
                    Выберите город сдачи в расписании и откройте заявку заново.
                </div>
            </div>
        );
    }

    const titleDateText = needCustomDepartureDate
        ? "по графику"
        : format(supply.departureDate, "dd.MM.yy");

    // ---------------- render ----------------
    return (
        <div className="schedule_form" ref={formRootRef}>
            {showSuccessModal ? (
                <div className="schedule_success_modal">
                    <div className="schedule_success_icon_wrap">
                        <img
                            src={successCheck}
                            alt="Успешно"
                            className="schedule_success_icon"
                        />
                    </div>
                    <div className="modal_window_title schedule_success_title">
                        {order ? 'Заявка успешно обновлена' : 'Заявка успешно сохранена'}
                    </div>
                    <div className="schedule_success_text">
                        {order
                            ? 'Изменения сохранены. Вы можете перейти к текущим заявкам или вернуться к расписанию'
                            : 'Вы можете перейти к текущим заявкам или остаться в расписании и создать следующую заявку'}
                    </div>

                    <div className="schedule_success_actions">
                        <button
                            type="button"
                            className="schedule_form_button schedule_success_button schedule_success_button_primary"
                            onClick={() => window.location.assign(`${BASE_URLS.app}/current_orders`)}
                        >
                            Перейти в текущие заявки
                        </button>
                        <button
                            type="button"
                            className="schedule_form_button schedule_success_button schedule_success_button_secondary"
                            onClick={() => {
                                setShowSuccessModal(false);
                                onStayInSchedule?.();
                            }}
                        >
                            Продолжить в расписании
                        </button>
                    </div>
                </div>
            ) : (
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveOrPay(false);
                }}
            >
                <div className="modal_window_title">
                    Запись на поставку в {supply.title} ({titleDateText})
                </div>

                <div className="schedule_form_title" style={{marginTop: 20, marginBottom: 5}}>
                    Юридическое лицо
                </div>

                <div ref={companiesBlockRef} tabIndex={-1}>
                    {!companies.length ? (
                        <div className="form_error" style={{height: 'auto'}}>
                            Вы еще не заполнили данные о своих компаниях. Пожалуйста, заполните данные в{' '}
                            <Link to="/personal_account">личном кабинете</Link>
                        </div>
                    ) : (
                        <CalculatorDropdown
                            items={companiesStrings}
                            handleSelectClick={handleCompanyChange}
                            selectTitle={companiesStrings[entityIndex]}
                        />
                    )}
                </div>

                <div ref={phoneBlockRef}>
                    <PhoneForm
                        setTelInputToParent={(v: string) => {
                            setTel(v);
                            setTelError('');
                        }}
                        error={telError}
                        spanClass="popup_span_tel"
                        inputClass="popup_tel_input"
                        defaultValue={tel}
                    />
                </div>

                <div className="schedule_form_title" ref={boxesErrorRef}>Размеры и количество коробок/паллет</div>
                {!inputsValid && (
                    <div
                        className="form_error"
                        style={{visibility: inputsValid ? 'hidden' : 'visible', top: 155}}
                    >
                        Коробки заполнены не корректно
                    </div>
                )}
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
                        {label: 'Короб', value: 'Короб'},
                        {label: 'Монопаллет', value: 'Монопаллет'},
                        {label: 'Паллета', value: 'Паллета'},
                    ]}
                    onChange={(v) => setSupplyType(v as SupplyType)}
                />

                <div className="schedule_form_title">Склад</div>
                <RadioGroup
                    name="store"
                    value={String(selectedStoreIndex)}
                    options={supply.warehouses.map((w, i) => ({label: w.warehouseName, value: String(i)}))}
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
                                if (ozonError) setOzonError('');
                            }}
                            style={{marginTop: 15, marginLeft: 13, height: 25, width: 300}}
                            defaultValue={ozonNumber}
                            aria-invalid={!!ozonError}
                        />
                        {ozonError && (
                            <div className="form_error" style={{marginLeft: 13, marginTop: 6}}>
                                {ozonError}
                            </div>
                        )}
                    </div>
                )}

                <div className="schedule_form_title">Город сдачи</div>

                <div className="schedule_text_input"
                     style={{display: "flex", alignItems: "center", height: 40, marginTop: 5}}>
                    <b style={{marginLeft: 12}}>{departureCitySafe}</b>
                </div>

                {!order && <div style={{marginTop: 6, opacity: 0.75, fontSize: 13}}>
                    Чтобы выбрать другой город, выйдите из заявки и переключите город в расписании.
                </div>}

                {String(supply.departureDate) === '1970-01-01' && (
                    <div ref={datePickerRef}>
                        <div className="schedule_form_title" style={{marginBottom: 10}}>
                            Дата отправки
                        </div>
                        <DatePicker
                            selected={departureDate}
                            onChange={(date) => {
                                setDepartureDate(date as Date);
                                if (dateError) setDateError('');
                            }}
                            calendarStartDay={1}
                            filterDate={filterDepartureDateWithCutoff(isAllowedWeekday)}
                            minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)}
                            dateFormat="dd.MM.yyyy"
                            placeholderText="Выберите дату..."
                        />
                        {dateError && <div className="form_error" style={{marginTop: 6}}>{dateError}</div>}
                    </div>
                )}

                {(String(supply.departureDate) === '1980-01-01' || String(supply.departureDate) === '1990-01-01') && (
                    <div ref={datePickerRef}>
                        <div className="schedule_form_title" style={{marginBottom: 10}}>
                            Дата отправки
                        </div>
                        <DatePicker
                            selected={departureDate}
                            onChange={(date) => {
                                setDepartureDate(date as Date);
                                if (dateError) setDateError('');
                            }}
                            calendarStartDay={1}
                            filterDate={filterDepartureDateWithCutoff(isAllowedWeekdayWithoutSunday)}
                            minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)}
                            dateFormat="dd.MM.yyyy"
                            placeholderText="Выберите дату..."
                        />
                        {dateError && <div className="form_error" style={{marginTop: 6}}>{dateError}</div>}
                    </div>
                )}

                <div className="schedule_form_title">Требуется забор груза</div>
                {noLogistics ? (
                    <RadioGroup
                        name="takeMode"
                        value={takeMode}
                        options={[
                            {label: 'Да, требуется забор с адреса', value: 'PICKUP'},
                        ]}
                        onChange={(v) => {
                            takeModeTouchedRef.current = true;
                            const mode = 'PICKUP' as TakeMode;
                            setTakeMode(mode);
                        }}
                    />
                ) : (
                    <RadioGroup
                        name="takeMode"
                        value={takeMode}
                        options={[
                            {label: 'Да, требуется забор с адреса', value: 'PICKUP'},
                            {label: 'Нет, привезём самостоятельно', value: 'NO'},
                            {label: 'Груз уже на складе', value: 'WAREHOUSE'},
                        ]}
                        onChange={(v) => {
                            takeModeTouchedRef.current = true;
                            const mode = v as TakeMode;
                            setTakeMode(mode);
                            setCargoAlreadyAtWarehouse(mode === 'WAREHOUSE');
                            if (mode !== 'PICKUP') setPickupAddressError("");
                        }}
                    />
                )}

                {willTaken && pickupAlreadyExists && (
                    <div className="schedule_pickup_alert" style={{marginTop: 12}}>
                        <div className="schedule_pickup_alert_header">
                            <span className="schedule_pickup_alert_icon">i</span>
                            <span>Забор груза уже есть</span>
                        </div>

                        <div className="schedule_pickup_alert_text">
                            На выбранную дату приёма уже оформлен забор груза
                            {pickupExistingOrderSendCity ? <> (заказ в {pickupExistingOrderSendCity})</> : null}.
                            Этот заказ будет включён в существующий забор —
                            при суммарном объёме свыше 3 м³ стоимость забора будет пересчитана и выставлена дополнительно.
                        </div>
                    </div>
                )}

                {willTaken && !pickupAlreadyExists && (
                    <>
                        <div>
                            <div className="schedule_form_title">Адрес забора груза</div>
                            <AddressSuggestInput
                                value={pickupAddress}
                                onChange={(v) => {
                                    setPickupAddress(v);
                                    // ошибку чистим только когда пользователь начал что-то править
                                    if (pickupAddressError) setPickupAddressError("");
                                }}
                                error={pickupAddressError}
                                onClearError={() => setPickupAddressError("")}
                                onSetError={(msg) => setPickupAddressError(msg)}
                                onValidChange={(valid) => setPickupAddressValid(valid)}
                            />
                            {/* если нужно прокинуть ref внутрь AddressSuggestInput — добавь forwardRef в компонент */}
                            <input ref={pickupAddressRef}
                                   style={{position: 'absolute', opacity: 0, height: 0, width: 0}}/>
                        </div>
                    </>
                )}

                <div className="schedule_form_title">Доп. комментарий</div>
                <textarea
                    ref={commentRef}
                    className="schedule_comment"
                    placeholder="Напишите комментарии, если требуется"
                    onInput={(e: any) => {
                        setComment(e.target.value);
                        if (commentError) setCommentError('');
                    }}
                    defaultValue={comment}
                    aria-invalid={!!commentError}
                />

                <button type="submit"
                        className="schedule_form_button"
                        disabled={isSubmitting || isPaying}
                        aria-busy={isSubmitting}
                        style={{margin: paymentMethod === "ONLINE" ? '30px auto 10px' : '30px auto 50px'}}
                >
                    {isSubmitting ? (<BtnSpinner/>) : 'Сохранить заявку'}
                </button>
            </form>
            )}

            {createdOrder && createdOrder.paymentMethod === "ONLINE" && (
                <form
                    ref={paymentFormRef}
                    method='POST'
                    action='https://ivlev-ff.server.paykeeper.ru/create/'
                    id="paymentForm"
                    style={{display: 'none'}}
                >
                    <input type='hidden' name='client_phone' value={createdOrder.phoneNumber.replace(/^8/, "7")}/>
                    <input type='hidden' name='client_email' value={person?.email}/>
                    <input type='hidden' name='clientid' value={companiesStrings[entityIndex] ?? createdOrder.entity}/>
                    <input type='hidden' name='orderid' value={createdOrder.id}/>
                    <input type='hidden' name='sum' value={toPaykeeperSum(createdOrder.price)}/>
                    <input type="hidden" name="user_result_callback"
                           value={"https://ivlev-ff.ru/personal_account"}/>
                    <input
                        type='hidden'
                        name='service_name'
                        value={'Заказ в ' + createdOrder.sendCity + " " + createdOrder.store + " от "
                            + format(createdOrder.departureDate, "yyyy-MM-dd")}
                    />
                    <input type='submit' id="paymentSubmit"/>
                </form>
            )}
        </div>
    );
}
