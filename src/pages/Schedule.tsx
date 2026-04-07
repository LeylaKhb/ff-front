import React, {useEffect, useState} from "react";
import "../styles/schedule/schedule.css";
import FirstBlock from "../components/schedule/FirstBlock";
import CalcuatorBlock from "../components/schedule/CalcuatorBlock";
import {Helmet, HelmetProvider} from "react-helmet-async";
import {SupplyDTO} from "../models/SupplyDTO";
import {format} from "date-fns";
import Popup from "../components/Popup";
import moment from "moment";
import {Person} from "../models/Person";
import {BASE_URLS} from "../config/urls";
import "../styles/status-messages.css";
import {useAuth} from "../context/AuthContext";
import {Company} from "../models/Company";
import {DepartureCityChoice} from "../types/form";

const getWeekDay = (d: Date) => {
    const days = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    return days[new Date(d).getDay()];
};

const Schedule: React.FC = () => {
    const {isAuth} = useAuth();

    const [allSupplies, setAllSupplies] = useState<SupplyDTO[]>([]);
    const [supplies, setSupplies] = useState<SupplyDTO[]>([]);
    const [isSchedulePopupVisible, setIsSchedulePopupVisible] = useState(false);
    const [activeSupply, setActiveSupply] = useState<SupplyDTO | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [isNoCompaniesPopupVisible, setIsNoCompaniesPopupVisible] = useState(false);
    const [person, setPerson] = useState<Person | undefined>(undefined);
    const [ozon, setOzon] = useState(false);
    const [loading, setLoading] = useState(true);
    const [maintenance, setMaintenance] = useState(false);
    const [error, setError] = useState(false);

    const [departureCityChoice, setDepartureCityChoice] = useState<DepartureCityChoice>(null);
    const isTolyatti = departureCityChoice === "Тольятти";

    const setPopupTrue = (supply: SupplyDTO) => {
        setActiveSupply(supply);
        setIsSchedulePopupVisible(true);
        document.body.style.overflow = "hidden";
    };

    const setPopupFalse = () => {
        setIsSchedulePopupVisible(false);
        setActiveSupply(null);
        document.body.style.overflow = "scroll";
    };

    const setNoCompaniesPopupTrue = () => {
        setIsNoCompaniesPopupVisible(true);
        document.body.style.overflow = "hidden";
    };

    const setNoCompaniesPopupFalse = () => {
        setIsNoCompaniesPopupVisible(false);
        document.body.style.overflow = "scroll";
    };

    // определяем дефолт по первой компании пользователя
    const detectTolyattiByPerson = (p?: Person) => {
        return p?.departureCity?.toLowerCase().includes("тольятти") || false;
    };

    const mapPersonCityToChoice = (city?: string | null): DepartureCityChoice => {
        const v = (city ?? "").toLowerCase();
        if (v.includes("тольятти")) return "Тольятти";
        if (v.includes("самара")) return "Самара";
        return null;
    };

// достаём "правильную" дату приёма из supply
    const getAcceptanceDateForCity = (s: SupplyDTO) => {
        const tolyattiRaw = s.acceptanceDateTolyatti;
        const baseRaw = s.acceptanceDate;

        return isTolyatti ? (tolyattiRaw ?? baseRaw) : baseRaw;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value === "true";
        setOzon(val);
        setSupplies(allSupplies.filter(s => s.isOzon === val));
    };

    useEffect(() => {
        let isCancelled = false;

        const loadData = async () => {
            try {
                setLoading(true);

                const scheduleReq = fetch(`${BASE_URLS.api}/schedule`, {
                    headers: {Accept: "application/json"},
                });

                const personReq = isAuth
                    ? fetch(`${BASE_URLS.api}/personal_account`, {
                        credentials: "include",
                        headers: {Accept: "application/json"},
                    }).catch(() => undefined)
                    : Promise.resolve(undefined);

                const [scheduleResp, personResp] = await Promise.all([
                    scheduleReq,
                    personReq,
                ]);

                if (isCancelled) return;

                // техработы
                if (scheduleResp && scheduleResp.status === 502) {
                    setMaintenance(true);
                    setLoading(false);
                    return;
                }

                if (!scheduleResp?.ok || (isAuth && !personResp?.ok)) {
                    throw new Error("load_failed");
                }

                const scheduleData: SupplyDTO[] = await scheduleResp.json();
                const suppliesFiltered = scheduleData.filter(s => !s.isOzon);

                let loadedPerson: Person | undefined = undefined;
                if (isAuth && personResp && personResp.ok) {
                    try {
                        loadedPerson = await personResp.json();
                    } catch {
                        // игнор
                    }
                }

                setAllSupplies(scheduleData);
                setSupplies(suppliesFiltered);
                setPerson(loadedPerson);
                setCompanies(loadedPerson?.companies ?? []);
                setDepartureCityChoice(isAuth ? mapPersonCityToChoice(loadedPerson?.departureCity) : null);

                if (isAuth && loadedPerson?.companies?.length === 0) {
                    setNoCompaniesPopupTrue();
                }

                setLoading(false);
            } catch (e) {
                console.error(e);
                if (!isCancelled) {
                    setLoading(false);
                    setError(true);
                }
            }
        };

        loadData();

        return () => {
            isCancelled = true;
        };
    }, [isAuth]);

    // --- ТЕХРАБОТЫ ---
    if (maintenance) {
        return (
            <div className="page_content status-wrapper">
                <HelmetProvider>
                    <Helmet title="Расписание поставок"/>
                </HelmetProvider>

                <div className="status-card">
                    <h2 className="status-title">Технические работы</h2>

                    <p className="status-text">
                        На сайте ведутся технические работы.
                        <br/>
                        Пожалуйста, попробуйте позже.
                    </p>

                    <button
                        className="status-button"
                        onClick={() => window.location.reload()}
                    >
                        Обновить страницу
                    </button>
                </div>
            </div>
        );
    }

    // --- ОШИБКА ---
    if (error) {
        return (
            <div className="page_content status-wrapper">
                <HelmetProvider>
                    <Helmet title="Расписание поставок"/>
                </HelmetProvider>

                <div className="status-card">
                    <h2 className="status-title">Ошибка загрузки данных</h2>

                    <p className="status-text">
                        К сожалению, не удалось получить расписание поставок.
                        <br/>
                        Пожалуйста, попробуйте обновить страницу или{" "}
                        <a href="tg://resolve?domain=Ivlevff">обратитесь в поддержку.</a>
                    </p>

                    <button
                        className="status-button"
                        onClick={() => window.location.reload()}
                    >
                        Обновить страницу
                    </button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{height: "90vh", paddingTop: 100}}>
                <div className="spinner-wrapper">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    // --- ОСНОВНОЙ КОНТЕНТ ---
    return (
        <div className="page_content" style={{flexFlow: "column"}}>
            <HelmetProvider>
                <Helmet title="Расписание поставок"/>
            </HelmetProvider>

            <FirstBlock/>
            {/*<CalcuatorBlock/>*/}

            <div className="user-type-selector" id="userTypeSelector">
                <div className="user-type-option">
                    <label
                        className={`user-type-label ${!ozon ? "active" : ""}`}
                        id="wbChoice"
                    >
                        <input
                            type="radio"
                            name="ozon"
                            value="false"
                            className="hidden-radio"
                            checked={!ozon}
                            onChange={handleChange}
                        />
                        WB
                    </label>
                </div>
                <div className="user-type-option">
                    <label
                        className={`user-type-label ${ozon ? "active" : ""}`}
                        id="ozonChoice"
                    >
                        <input
                            type="radio"
                            name="ozon"
                            value="true"
                            className="hidden-radio"
                            checked={ozon}
                            onChange={handleChange}
                        />
                        OZON / ЯМ / Забор с ТК
                    </label>
                </div>
            </div>

            <div style={{marginTop: 14, marginBottom: 10, textAlign: "center"}}>
                <div className="city-switch">
                    <button
                        type="button"
                        className={`city-switch-btn ${departureCityChoice === "Самара" ? "active" : ""}`}
                        onClick={() => setDepartureCityChoice("Самара")}
                    >
                        Самара
                    </button>

                    <button
                        type="button"
                        className={`city-switch-btn ${departureCityChoice === "Тольятти" ? "active" : ""}`}
                        onClick={() => setDepartureCityChoice("Тольятти")}
                    >
                        Тольятти
                    </button>
                </div>

                {departureCityChoice === null && (
                    <div style={{marginTop: 12, fontSize: 14, opacity: 0.6}}>
                        Выберите город сдачи, чтобы увидеть расписание
                    </div>
                )}
            </div>

            {departureCityChoice !== null && (
                <>
                    <div className="table_header">
                        <label className="first_column_schedule">Дата поставки</label>
                        <label className="second_column_schedule">Город отправки</label>
                        <label className="third_column_schedule">Отправка на склад</label>
                        <label className="fourth_column_schedule">Записаться</label>
                    </div>

                    {supplies.map((value, index) => (
                        <div
                            className="table_row"
                            key={value.id}
                            style={{
                                backgroundColor: index % 2 === 0 ? "#f2f2f2" : "white",
                                height: (value.departureDate.toString() === "1980-01-01" ||
                                    value.departureDate.toString() === "1990-01-01") ? 80 : 60,
                            }}
                        >
                            {value.departureDate.toString() === "1970-01-01" && (
                                <><label
                                    className="first_column_schedule"
                                >
                                    Вт, Ср, Пт
                                </label>
                                    <label
                                        className="first_column_schedule"
                                        style={{top: 45, fontSize: 12}}
                                    >
                                        {(() => {
                                            return isTolyatti ? <>Приём по ср и пт</> : <>Приём день в день</>;
                                        })()}
                                    </label></>
                            )}

                            {(value.departureDate.toString() === "1980-01-01" ||
                                value.departureDate.toString() === "1990-01-01") && (
                                <><label
                                    className="first_column_schedule"
                                    style={{bottom: 0}}
                                >
                                    Пн, Вт, Ср,
                                    <br/> Чт, Пт, Сб
                                </label><label
                                    className="first_column_schedule"
                                    style={{top: 65, fontSize: 12}}
                                >
                                    {(() => {
                                        return isTolyatti && value.departureDate.toString() === "1980-01-01" ? <>Приём
                                            по ср и пт</> : <>Приём день в день</>;
                                    })()}
                                </label></>
                            )}

                            {value.departureDate.toString() !== "1970-01-01" &&
                                value.departureDate.toString() !== "1980-01-01" &&
                                value.departureDate.toString() !== "1990-01-01" && (
                                    <>
                                        <label className="first_column_schedule"
                                               style={{top: "50%"}}>
                                            {format(value.departureDate, "dd.MM.yy")} (
                                            {getWeekDay(value.departureDate)})
                                        </label>
                                        <label
                                            className="first_column_schedule"
                                            style={{top: 45, fontSize: 12, textAlign: "center"}}
                                        >
                                            {(() => {
                                                const acc = getAcceptanceDateForCity(value);
                                                return <>Приём до {format(acc, "dd.MM")}</>;
                                            })()}
                                        </label>
                                    </>
                                )}

                            <label
                                className="second_column_schedule"
                                style={{bottom: 17}}
                            >
                                {value.departureCities
                                    .sort((a, b) => a.city.localeCompare(b.city))
                                    .map(c => c.city)
                                    .join(", ")}
                            </label>

                            <label className="third_column_schedule">
                                {value.title}
                            </label>

                            <label
                                className="fourth_column_schedule"
                                style={{bottom: 17}}
                            >
                                <button
                                    className="sign_up_schedule_button"
                                    onClick={() => {
                                        if (!departureCityChoice) return;

                                        setPopupTrue(value);
                                    }}
                                    style={{
                                        display: moment()
                                            .add(1, "days")
                                            .isBefore(
                                                moment(getAcceptanceDateForCity(value)).add(22, "hours"),
                                                "hour"
                                            )
                                            ? "initial"
                                            : "none",
                                    }}
                                >
                                    Записаться
                                </button>
                            </label>

                        </div>
                    ))}
                </>
            )}
            {isAuth && person && activeSupply && (
                <Popup
                    isVisible={isSchedulePopupVisible}
                    setVisibleFalse={setPopupFalse}
                    content="schedule_form"
                    supply={activeSupply}
                    companies={companies}
                    person={person}
                    departureCityChoice={departureCityChoice}
                />
            )}

            {!isAuth && (
                <Popup
                    isVisible={isSchedulePopupVisible}
                    setVisibleFalse={setPopupFalse}
                    content="schedule_form_error"
                />
            )}
            <Popup
                isVisible={isNoCompaniesPopupVisible}
                setVisibleFalse={setNoCompaniesPopupFalse}
                content="no_companies"
            />
        </div>

    );
};

export default Schedule;
