import React, {useState} from "react";
import "../../styles/admin/admin_page.css";
import SendCityAndStore from "../../components/forms/SendCityAndStore";
import DatePicker from "react-datepicker";
import {AdminRequest} from "../../models/AdminRequest";
import {Orders} from "../../models/Orders";
import Popup from "../../components/Popup";
import {Helmet} from "react-helmet";
import {HelmetProvider} from "react-helmet-async";
import AdminLayout from "../../components/layout/AdminLayout";
import {BASE_URLS} from "../../config/urls";
import {apiFetch} from "../../utils/api";
import {Link} from "react-router-dom";
import {paymentMethodLabelShort} from "../../utils/utils";
import {formatDate} from "../../components/admin/supply/utils/date";

const AdminOrdersPage: React.FC = () => {
    const [departureCity, setDepartureCity] = useState("Самара");
    const [store, setStore] = useState("Wildberries");
    const [sendCity, setSendCity] = useState("Казань");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [entity, setEntity] = useState("");

    const [startDepartureDate, setStartDepartureDate] = useState<null | Date>(null);
    const [endDepartureDate, setEndDepartureDate] = useState<null | Date>(null);
    const [startOrderDate, setStartOrderDate] = useState<null | Date>(null);
    const [endOrderDate, setEndOrderDate] = useState<null | Date>(null);
    const [acceptanceDate, setAcceptanceDate] = useState<null | Date>(null);

    const [status, setStatus] = useState("");
    const [orders, setOrders] = useState<Array<Orders>>([]);
    const [selectedOrderIds, setSelectedOrderIds] = useState<Array<number>>([]);

    const [sortField, setSortField] = useState<string>("");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const [tablesAcceptanceDate, setTablesAcceptanceDate] = useState<null | Date>(null);
    const [tablesAcceptanceOrders, setTablesAcceptanceOrders] = useState<Array<Orders>>([]);
    const [isTablesAcceptanceLoading, setIsTablesAcceptanceLoading] = useState(false);
    const [tablesLoaded, setTablesLoaded] = useState(false);

    const [tablesDepartureDate, setTablesDepartureDate] = useState<null | Date>(null);
    const [tablesDepartureOrders, setTablesDepartureOrders] = useState<Array<Orders>>([]);
    const [isTablesDepartureLoading, setIsTablesDepartureLoading] = useState(false);
    const [tablesDepartureLoaded, setTablesDepartureLoaded] = useState(false);

    const pad = (n: number) => String(n).padStart(2, "0");
    const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const tablesSelectedISO = tablesAcceptanceDate ? toISODate(tablesAcceptanceDate) : null;
    const tablesDepartureSelectedISO = tablesDepartureDate ? toISODate(tablesDepartureDate) : null;

    const tablesReady =
        !!tablesSelectedISO &&
        tablesLoaded &&
        !isTablesAcceptanceLoading;

    const tablesDepartureReady =
        !!tablesDepartureSelectedISO &&
        tablesDepartureLoaded &&
        !isTablesDepartureLoading;

    function fetchOrdersByAcceptanceDate() {
        if (!tablesAcceptanceDate) {
            alert("Выберите приемный день");
            return;
        }

        const dateISO = toISODate(tablesAcceptanceDate);
        setIsTablesAcceptanceLoading(true);
        setTablesLoaded(false); // <- важно, на время запроса

        apiFetch(`${BASE_URLS.api}/admin/orders?acceptanceDate=${dateISO}`, {
            method: "GET",
            headers: {Accept: "application/json"},
        })
            .then((resp) => resp.json())
            .then((data) => {
                const list = data || [];
                setTablesAcceptanceOrders(list);
                setTablesLoaded(true); // <- только после успешного получения
            })
            .catch((e) => {
                console.error(e);
                setTablesAcceptanceOrders([]);
                setTablesLoaded(false);
            })
            .finally(() => setIsTablesAcceptanceLoading(false));
    }

    function fetchOrdersByDepartureDate() {
        if (!tablesDepartureDate) {
            alert("Выберите дату отгрузки");
            return;
        }

        const dateISO = toISODate(tablesDepartureDate);
        setIsTablesDepartureLoading(true);
        setTablesDepartureLoaded(false); // <- важно, на время запроса

        apiFetch(`${BASE_URLS.api}/admin/get-orders?departureDate=${dateISO}`, {
            method: "GET",
            headers: {Accept: "application/json"},
        })
            .then((resp) => resp.json())
            .then((data) => {
                const list = data || [];
                setTablesDepartureOrders(list);
                setTablesDepartureLoaded(true);
            })
            .catch((e) => {
                console.error(e);
                setTablesDepartureOrders([]);
                setTablesDepartureLoaded(false);
            })
            .finally(() => setIsTablesDepartureLoading(false));
    }

    function setPopupTrue() {
        setIsPopupVisible(true);
        document.body.style.overflow = "hidden";
    }

    function setPopupFalse() {
        setIsPopupVisible(false);
        document.body.style.overflow = "auto";
        // по твоей логике — после изменения в попапе перезагружаем список
        fetchAdmin();
    }

    function handleDepartureCity(city: string) {
        setDepartureCity(city);
    }

    function handleStore(nextStore: string) {
        setStore(nextStore);
        if (nextStore === "") setSendCity("");
    }

    function handleSendCity(city: string) {
        setSendCity(city);
    }

    function handlePhone(e: React.ChangeEvent<HTMLInputElement>) {
        setPhoneNumber(e.target.value);
    }

    function handleEntity(e: React.ChangeEvent<HTMLInputElement>) {
        setEntity(e.target.value);
    }

    function shiftDate(d: Date | null): Date | null {
        if (!d) return null;
        const copy = new Date(d.getTime());
        copy.setDate(copy.getDate() + 1);
        return copy;
    }

    function toStr(v: any) {
        return (v ?? "").toString().toLowerCase();
    }

    function parseDate(v: any): number {
        if (!v) return 0;
        const d = new Date(v);
        const t = d.getTime();
        return Number.isNaN(t) ? 0 : t;
    }

    function compare(a: any, b: any): number {
        if (a === b) return 0;
        if (a === null || a === undefined) return -1;
        if (b === null || b === undefined) return 1;

        if (typeof a === "number" && typeof b === "number") return a - b;
        if (typeof a === "boolean" && typeof b === "boolean") {
            return a === b ? 0 : a ? 1 : -1;
        }
        return toStr(a).localeCompare(toStr(b), "ru");
    }

    const SORT_ACCESSOR: Record<string, (o: Orders) => any> = {
        order_date: (o) => parseDate(o.orderDateTime),
        departure_date: (o) => parseDate(o.departureDate),
        departure_city: (o) => o.departureCity,
        send_city: (o) => o.sendCity,
        store: (o) => o.store,
        phone_number: (o) => o.phoneNumber,
        entity: (o) => o.entity,
        inn: (o) => o.inn,
        supplyType: (o) => o.supplyType,
        volume: (o) => Number(o.volume ?? 0),
        price: (o) => Number(o.price ?? 0) || toStr(o.price),
        will_taken: (o) => !!o.willTaken,
        payment_method: (o) => o.paymentMethod,
        payment_status: (o) => !!o.paymentStatus,
        status: (o) => o.status,
        changeable: (o) => !!o.changeable,
        boxes_amount: (o) =>
            (o.boxes ?? []).reduce(
                (sum, box) => sum + (box.amount ?? 0),
                0
            ),
    };

    function onSortClick(field: string) {
        const nextDir =
            sortField === field ? (sortDir === "asc" ? "desc" : "asc") : "asc";

        setSortField(field);
        setSortDir(nextDir);

        const accessor = SORT_ACCESSOR[field];
        if (!accessor) return;

        setOrders((prev) => {
            const copy = [...prev];
            copy.sort((x, y) => {
                const res = compare(accessor(x), accessor(y));
                return nextDir === "asc" ? res : -res;
            });
            return copy;
        });
    }

    function sortIcon(field: string) {
        if (sortField !== field) return "↕";
        return sortDir === "asc" ? "↑" : "↓";
    }

    function fetchAdmin() {
        // ВАЖНО: убрали sortBy (теперь сортировка на фронте)
        const body = JSON.stringify(
            new AdminRequest(
                departureCity,
                store,
                sendCity,
                phoneNumber,
                entity,
                shiftDate(startDepartureDate),
                shiftDate(endDepartureDate),
                shiftDate(startOrderDate),
                shiftDate(endOrderDate),
                shiftDate(acceptanceDate),
                status
            )
        );

        setIsLoading(true);

        apiFetch(`${BASE_URLS.api}/admin`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body,
        })
            .then((resp) => resp.json())
            .then((data) => {
                setOrders(data);
                setSelectedOrderIds([]); // логично сбросить выбор после нового поиска
            })
            .catch((e) => {
                console.error(e);
                setOrders([]);
                setSelectedOrderIds([]);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }

    function handleForm(event: React.FormEvent) {
        event.preventDefault();
        fetchAdmin();
    }

    function changeStatus(e: React.ChangeEvent<HTMLSelectElement>) {
        setStatus(e.target.value);
    }

    function toggleSelected(id: number, checked: boolean) {
        if (!id) return;
        if (checked) {
            setSelectedOrderIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        } else {
            setSelectedOrderIds((prev) => prev.filter((x) => x !== id));
        }
    }

    function selectAll() {
        const ids = orders.map((o) => Number(o.id)).filter(Boolean);
        setSelectedOrderIds(ids);
    }

    function selectNone() {
        setSelectedOrderIds([]);
    }

    const selectedOrders = orders.filter((o) => selectedOrderIds.includes(Number(o.id)));
    const selectedSingleId = selectedOrderIds.length === 1 ? selectedOrderIds[0] : null;

    return (
        <AdminLayout>
            <HelmetProvider>
                <Helmet title="Админка"/>
            </HelmetProvider>

            <div className="page_content admin-orders-page">
                <Popup
                    isVisible={isPopupVisible}
                    setVisibleFalse={setPopupFalse}
                    content="admin"
                    orders={selectedOrders}
                />

                {/* Карточка с фильтрами */}
                <section className="admin-card admin-card-filters">
                    <h1 className="admin-heading">Управление заказами</h1>
                    <p className="admin-subtitle">
                        Отфильтруйте заказы по городу, складу, датам и статусу, чтобы быстро найти нужные заявки.
                    </p>

                    <form className="admin_form" onSubmit={handleForm}>
                        <SendCityAndStore
                            handleSendCity={handleSendCity}
                            handleDepartureCity={handleDepartureCity}
                            handleStore={handleStore}
                            location="admin"
                        />

                        <div className="admin-field">
                            <div className="admin_title">Номер телефона</div>
                            <input
                                type="text"
                                onInput={handlePhone}
                                className="admin-input"
                                placeholder="8..."
                            />
                        </div>

                        <div className="admin-field">
                            <div className="admin_title">Имя</div>
                            <input
                                type="text"
                                onInput={handleEntity}
                                className="admin-input"
                                placeholder="Имя клиента"
                            />
                        </div>

                        <div className="admin-filter-grid">
                            <div className="admin-field">
                                <div className="admin_title">От даты доставки</div>
                                <DatePicker
                                    selected={startDepartureDate}
                                    onChange={(date: Date) => setStartDepartureDate(date)}
                                    calendarStartDay={1}
                                    dateFormat={"dd.MM.yyyy"}
                                />
                            </div>

                            <div className="admin-field">
                                <div className="admin_title">До даты доставки</div>
                                <DatePicker
                                    selected={endDepartureDate}
                                    onChange={(date: Date) => setEndDepartureDate(date)}
                                    calendarStartDay={1}
                                    dateFormat={"dd.MM.yyyy"}
                                />
                            </div>

                            <div className="admin-field">
                                <div className="admin_title">От даты заказа</div>
                                <DatePicker
                                    selected={startOrderDate}
                                    onChange={(date: Date) => setStartOrderDate(date)}
                                    calendarStartDay={1}
                                    dateFormat={"dd.MM.yyyy"}
                                />
                            </div>

                            <div className="admin-field">
                                <div className="admin_title">До даты заказа</div>
                                <DatePicker
                                    selected={endOrderDate}
                                    onChange={(date: Date) => setEndOrderDate(date)}
                                    calendarStartDay={1}
                                    dateFormat={"dd.MM.yyyy"}
                                />
                            </div>

                            <div className="admin-field">
                                <div className="admin_title">Дата приема</div>
                                <DatePicker
                                    selected={acceptanceDate}
                                    onChange={(date: Date) => setAcceptanceDate(date)}
                                    calendarStartDay={1}
                                    dateFormat={"dd.MM.yyyy"}
                                />
                            </div>
                        </div>

                        <div className="admin-field">
                            <div className="admin_title">Статус</div>
                            <select
                                value={status}
                                onChange={changeStatus}
                                className="select_admin admin-select"
                            >
                                <option value="">Без фильтра</option>
                                <option value="Ожидает на ФФ">Ожидает на ФФ</option>
                                <option value="Ожидает оплаты">Ожидает оплаты</option>
                                <option value="Доставка на склад">Доставка на склад</option>
                                <option value="Доставлен">Доставлен</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="admin-button-primary admin-button-primary--full"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <span className="admin-spinner"/> Загрузка...
                                </>
                            ) : (
                                "Найти заказы"
                            )}
                        </button>
                    </form>
                </section>

                {/* Карточка действий + таблица */}
                <section className="admin-card">
                    <div className="admin-actions-header">
                        <div className="admin-actions-group">
                            <button
                                type="button"
                                className="admin-button-secondary"
                                onClick={selectAll}
                                disabled={isLoading}
                            >
                                Выбрать все заказы
                            </button>
                            <button
                                type="button"
                                className="admin-button-secondary admin-button-secondary--ghost"
                                onClick={selectNone}
                                disabled={isLoading}
                            >
                                Снять выделение
                            </button>
                        </div>

                        <div className="admin-actions-group" style={{marginRight: 50}}>
                            <button
                                type="button"
                                className="admin-button-secondary admin-button-secondary--ghost"
                                style={{height: 35, marginTop: 10}}
                                onClick={setPopupTrue}
                                disabled={selectedOrderIds.length === 0 || isLoading}
                            >
                                Изменить выбранные заказы
                            </button>

                            {selectedSingleId && !isLoading && (
                                <Link
                                    to={`/admin/orders/${selectedSingleId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="admin-button-secondary"
                                    style={{
                                        height: 35,
                                        marginTop: 10,
                                        marginLeft: 8,
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        textDecoration: "none",
                                    }}
                                >
                                    Изменить 1 заказ
                                </Link>
                            )}

                        </div>
                    </div>

                    <div className="admin-table-wrapper">
                        <table className="admin_table admin-orders-table">
                            <thead>
                            <tr>
                                <th style={{width: "3%"}}>Галочка</th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("order_date")}
                                    title="Сортировать"
                                >
                                    Дата<br/>заказа {sortIcon("order_date")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("departure_date")}
                                    title="Сортировать"
                                >
                                    Дата<br/>поставки {sortIcon("departure_date")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("departure_city")}
                                    title="Сортировать"
                                >
                                    Город<br/>отправки {sortIcon("departure_city")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("send_city")}
                                    title="Сортировать"
                                >
                                    Город назначения {sortIcon("send_city")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("store")}
                                    title="Сортировать"
                                >
                                    Склад {sortIcon("store")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("phone_number")}
                                    title="Сортировать"
                                >
                                    Номер телефона {sortIcon("phone_number")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("entity")}
                                    title="Сортировать"
                                >
                                    Имя {sortIcon("entity")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("inn")}
                                    title="Сортировать"
                                >
                                    ИНН {sortIcon("inn")}
                                </th>

                                <th style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("supplyType")}
                                    title="Сортировать">Тип поставки {sortIcon("supplyType")}</th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("boxes_amount")}
                                    title="Сортировать"
                                >
                                    Кол-во коробов {sortIcon("boxes_amount")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("volume")}
                                    title="Сортировать"
                                >
                                    Объем {sortIcon("volume")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("price")}
                                    title="Сортировать"
                                >
                                    Цена {sortIcon("price")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("will_taken")}
                                    title="Сортировать"
                                >
                                    Забор {sortIcon("will_taken")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("payment_site")}
                                    title="Сортировать"
                                >
                                    Где оплата {sortIcon("payment_site")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("payment_status")}
                                    title="Сортировать"
                                >
                                    Оплачен {sortIcon("payment_status")}
                                </th>

                                <th
                                    style={{width: "10%", cursor: "pointer"}}
                                    onClick={() => onSortClick("status")}
                                    title="Сортировать"
                                >
                                    Статус {sortIcon("status")}
                                </th>

                                <th
                                    style={{width: "5%", cursor: "pointer"}}
                                    onClick={() => onSortClick("changeable")}
                                    title="Сортировать"
                                >
                                    Изменяемый {sortIcon("changeable")}
                                </th>
                            </tr>
                            </thead>

                            <tbody>
                            {isLoading && (
                                <tr>
                                    <td colSpan={17} className="admin-table-loading">
                                        <span className="admin-spinner"/>
                                        Загрузка заказов...
                                    </td>
                                </tr>
                            )}

                            {!isLoading &&
                                orders.map((order, index) => {
                                    const id = Number(order.id);
                                    return (
                                        <tr key={id || index}>
                                            <td>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedOrderIds.includes(id)}
                                                    onChange={(e) => toggleSelected(id, e.target.checked)}
                                                />
                                            </td>

                                            <td>
                                                {order.orderDateTime
                                                    ? new Date(order.orderDateTime).toLocaleString("ru-RU", {
                                                        year: "numeric",
                                                        month: "2-digit",
                                                        day: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })
                                                    : ""}
                                            </td>

                                            <td>{formatDate(order.departureDate) ?? ""}</td>
                                            <td>{order.departureCity}</td>
                                            <td>{order.sendCity}</td>
                                            <td>{order.store}</td>
                                            <td>{order.phoneNumber}</td>
                                            <td>{order.entity}</td>
                                            <td>{order.inn}</td>
                                            <td>{order.supplyType}</td>
                                            <td>{(order.boxes ?? []).reduce(
                                                (sum, box) => sum + (box.amount ?? 0),
                                                0
                                            )}
                                            </td>
                                            <td>{order.volume}</td>
                                            <td>{order.price}</td>
                                            <td>{order.willTaken ? "Да" : "Нет"}</td>
                                            <td>{paymentMethodLabelShort(order).toLowerCase()}</td>
                                            <td>{order.paymentStatus ? "Да" : "Нет"}</td>
                                            <td>{order.status}</td>
                                            <td>{order.changeable ? "Да" : "Нет"}</td>
                                        </tr>
                                    );
                                })}

                            {!isLoading && orders.length === 0 && (
                                <tr>
                                    <td colSpan={17} className="admin-table-empty">
                                        Для отображения данных задайте фильтры и нажмите «Найти заказы».
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
};

export default AdminOrdersPage;
