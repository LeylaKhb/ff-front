import React, {useCallback, useEffect, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {Helmet, HelmetProvider} from "react-helmet-async";
import {Person} from "../models/Person";
import Popup from "../components/Popup";
import userProfile from "../static/user_profile.png";
import settingsIcon from "../static/icons/settings.png";
import logoutIcon from "../static/icons/logout.png";
import arrowIcon from "../static/icons/arrow.png";
import "../styles/personal_page/personal_account.css";
import "../styles/orders-table.css";
import {BASE_URLS} from "../config/urls";
import {useAuth} from "../context/AuthContext";
import {apiFetch} from "../utils/api";

interface DashboardSectionCardProps {
    title: string;
    className?: string;
    gridClassName?: string;
    headerAction?: React.ReactNode;
    items: Array<{
        title: string;
        subtitle?: string;
        to?: string;
        showArrowInTitle?: boolean;
        emphasizeTitle?: boolean;
    }>;
}

const DashboardSectionCard: React.FC<DashboardSectionCardProps> = ({title, className = "", gridClassName = "", headerAction, items}) => (
    <section className={`personal-account-card ${className}`.trim()}>
        <div className="personal-account-card__header">
            <h2>{title}</h2>
            {headerAction}
        </div>

        <div className={`personal-account-grid ${gridClassName}`.trim()}>
            {items.map((item) => {
                const content = (
                    <>
                        <div className={`personal-account-tile__title${item.emphasizeTitle ? " personal-account-tile__title--emphasis" : ""}`}>
                            <span>{item.title}</span>
                            {item.showArrowInTitle && (
                                <img src={arrowIcon} alt="" aria-hidden="true" className="personal-account-tile__title-arrow"/>
                            )}
                        </div>
                        {item.subtitle && (
                            <div className="personal-account-tile__meta">
                                <span>{item.subtitle}</span>
                            </div>
                        )}
                    </>
                );

                if (item.to) {
                    return (
                        <Link key={item.title} to={item.to} className="personal-account-tile personal-account-tile--link">
                            {content}
                        </Link>
                    );
                }

                return (
                    <div key={item.title} className="personal-account-tile">
                        {content}
                    </div>
                );
            })}
        </div>
    </section>
);

const PersonalAccount: React.FC = () => {
    const {logout, isAdmin} = useAuth();
    const navigate = useNavigate();

    const [person, setPerson] = useState<Person>(new Person("", "", ""));
    const [orderCounters, setOrderCounters] = useState({
        currentOrdersCount: 0,
        historyOrdersCount: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isFirstPopupVisible, setFirstPopupVisible] = useState(false);
    const [isSecondPopupVisible, setSecondPopupVisible] = useState(false);
    const [isCompaniesPopupVisible, setCompaniesPopupVisible] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const loadPersonalAccount = async () => {
            setIsLoading(true);
            try {
                const [profileResp, countersResp] = await Promise.all([
                    apiFetch(`${BASE_URLS.api}/personal_account`),
                    apiFetch(`${BASE_URLS.api}/personal_account/order-counters`),
                ]);

                const profileData = await profileResp.json();
                if (!cancelled) {
                    const hasNoCompanies = !profileData.companies || profileData.companies.length === 0;
                    setPerson(profileData);
                    setCompaniesPopupVisible(hasNoCompanies && !isAdmin);
                }

                if (countersResp.ok) {
                    const countersData = await countersResp.json();
                    const currentOrdersCount = Number(countersData?.currentOrdersCount);
                    const historyOrdersCount = Number(countersData?.historyOrdersCount);

                    if (!cancelled) {
                        setOrderCounters({
                            currentOrdersCount: Number.isFinite(currentOrdersCount) ? currentOrdersCount : 0,
                            historyOrdersCount: Number.isFinite(historyOrdersCount) ? historyOrdersCount : 0,
                        });
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void loadPersonalAccount();

        return () => {
            cancelled = true;
        };
    }, [isAdmin]);

    useEffect(() => {
        const hasOpenPopup = isFirstPopupVisible || isSecondPopupVisible || isCompaniesPopupVisible;
        document.body.style.overflow = hasOpenPopup ? "hidden" : "scroll";

        return () => {
            document.body.style.overflow = "scroll";
        };
    }, [isCompaniesPopupVisible, isFirstPopupVisible, isSecondPopupVisible]);

    const openFirst = useCallback(() => setFirstPopupVisible(true), []);
    const closeFirst = useCallback(() => setFirstPopupVisible(false), []);
    const openSecond = useCallback(() => setSecondPopupVisible(true), []);
    const closeSecond = useCallback(() => setSecondPopupVisible(false), []);
    const openCompanies = useCallback(() => setCompaniesPopupVisible(true), []);
    const closeCompanies = useCallback(() => setCompaniesPopupVisible(false), []);

    const handleLogout = useCallback(async () => {
        try {
            await apiFetch(`${BASE_URLS.api}/logout`, {
                method: "POST",
            });
        } catch (e) {
            console.error("Logout error:", e);
        }

        logout();
        navigate("/login", {replace: true});
    }, [logout, navigate]);

    const formatDate = useCallback((dateInput: Date | string | undefined): string => {
        if (dateInput === undefined) return "";
        const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = String(date.getFullYear());
        return `${day}.${month}.${year}`;
    }, []);

    return (
        <div className="personal-account-page">
            <HelmetProvider>
                <Helmet title="Личный кабинет"/>
            </HelmetProvider>

            {isLoading && (
                <div className="spinner-wrapper personal-account-spinner-wrapper">
                    <div className="spinner"></div>
                </div>
            )}

            {!isLoading && (
                <>
                    <section className="personal-account-card personal-account-card--profile">
                        <div className="personal-account-profile">
                            <div className="personal-account-profile__main">
                                <img src={userProfile} alt="Профиль пользователя" className="personal-account-profile__avatar"/>
                                <div className="personal-account-profile__info">
                                    <h1>{person.name || "Личный кабинет"}</h1>
                                    <p>{person.email || "email не указан"}</p>
                                    <button
                                        type="button"
                                        className="personal-account-companies-button"
                                        onClick={openCompanies}
                                    >
                                        Мои компании
                                    </button>
                                </div>
                            </div>

                            <div className="personal-account-actions" aria-label="Действия профиля">
                                <button
                                    type="button"
                                    className="personal-account-action"
                                    onClick={openFirst}
                                    aria-label="Изменить пользователя"
                                    title="Изменить пользователя"
                                >
                                    <img src={settingsIcon} alt="" aria-hidden="true" className="personal-account-action__icon"/>
                                </button>
                                <button
                                    type="button"
                                    className="personal-account-action personal-account-action--logout"
                                    onClick={handleLogout}
                                    aria-label="Выйти из аккаунта"
                                    title="Выйти из аккаунта"
                                >
                                    <img src={logoutIcon} alt="" aria-hidden="true" className="personal-account-action__icon"/>
                                </button>
                            </div>
                        </div>
                    </section>

                    <div className="personal-account-sections-row">
                        <DashboardSectionCard
                            title="Заказы"
                            className="personal-account-card--orders"
                            headerAction={(
                                <Link to="/schedule" className="personal-account-card__button">
                                    Записаться
                                </Link>
                            )}
                            items={[
                                {title: "Текущие", subtitle: String(orderCounters.currentOrdersCount), to: "/current_orders", showArrowInTitle: true},
                                {title: "История", subtitle: String(orderCounters.historyOrdersCount), to: "/orders_history", showArrowInTitle: true},
                            ]}
                        />
                    </div>
                </>
            )}

            <Popup
                isVisible={isFirstPopupVisible}
                setVisibleFalse={closeFirst}
                content="profile"
                person={person}
                openSecondPopup={openSecond}
            />
            <Popup
                isVisible={isSecondPopupVisible}
                setVisibleFalse={closeSecond}
                content="change_password"
                person={person}
            />
            <Popup
                isVisible={isCompaniesPopupVisible}
                setVisibleFalse={closeCompanies}
                content="companies"
                person={person}
            />
        </div>
    );
};

export default PersonalAccount;
