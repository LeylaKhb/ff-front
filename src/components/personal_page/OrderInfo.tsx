import React from "react";
import {Orders} from "../../models/Orders";
import "../../static/Roboto-normal";
import "../../static/Roboto-bold";
import {format} from "date-fns";
import {formatRub, paymentMethodLabel, toPaykeeperSum} from "../../utils/utils";
import {formatDate} from "../../utils/dateUtils";

interface OrderInfoProps {
    order: Orders;
    openSecondPopup: any
}

const OrderInfo: React.FC<OrderInfoProps> = ({order, openSecondPopup}) => {
    return (
        <div style={{marginTop: 20, display: 'flex', justifyContent: 'center', flexFlow: 'column', marginBottom: 100}}>
            <div className="order_form">
                <strong>Дата заказа: </strong> {order.orderDate === undefined ? "" : formatDate(order.orderDate)}
            </div>
            <div className="order_form">
                <strong>Юридическое лицо:</strong> {order.entity} ({order.inn})
            </div>
            <div className="order_form">
                <strong>Номер телефона: </strong> {order.phoneNumber}
            </div>
            <div className="order_form">
                <strong>Склад назначения: </strong> {order.sendCity} ({order.store})
            </div>
            {order.store === "Ozon" &&
                <div className="order_form">
                    <strong>Номер поставки (Ozon): </strong> {order.numberOzon}
                </div>
            }
            <div className="order_form">
                <strong>Дата
                    поставки: </strong> {order.departureDate === undefined ? "" : formatDate(order.departureDate)}
            </div>
            <div className="order_form">
                <strong>Дата приёмки: </strong> {order.acceptanceDate ? formatDate(order.acceptanceDate) : ""}
            </div>
            <div className="order_form">
                <strong>Город отправки: </strong> {order.departureCity}
            </div>
            <div className="order_form">
                <strong>Тип отправки: </strong> {order.supplyType}
            </div>
            <div className="order_form">
                <strong>Коробки: </strong> {order.boxes?.map((box, index) => (
                <div style={{marginBottom: 3}} key={index}>{box.length}/{box.height}/{box.width} - {box.amount}</div>
            ))}
            </div>
            <div className="order_form">
                <strong>Объем: </strong> {order.volume}
            </div>
            {order.needMarking && (
                <div className="order_form">
                    <strong>Коробов на маркировку: </strong> {order.markingBoxesCount ?? 0}
                </div>
            )}
            <div className="order_form">
                <strong>Забор со склада: </strong> {order.willTaken ? "Да" : "Нет"}
            </div>
            {order.willTaken &&
                <div className="order_form">
                    <strong>Адрес забора: </strong> {order.pickupAddress ? order.pickupAddress : "-"}
                </div>}
            {order.cargoAlreadyAtWarehouse &&
                <div className="order_form">
                    <strong>Груз уже на складе: </strong> {order.cargoAlreadyAtWarehouse ? "Да" : "Нет"}
                </div>}
            <div className="order_form">
                <strong>Способ оплаты: </strong> {paymentMethodLabel(order)}
            </div>
            <div className="order_form">
                <strong>Комментарии: </strong> {order.comment}
            </div>
            <div className="order_form">
                <strong>Цена: </strong> {formatRub(order.price ?? 0)}
            </div>
            <div className="order_form">
                <strong>Статус: </strong> {order.status}
            </div>
            <div className="order_form">
                <strong>Статус оплаты: </strong> {order.paymentStatus ? "Оплачен" : "Не оплачен"}
            </div>
            {order.paymentMethod === "ONLINE" && !order.paymentStatus && (
                <form
                    method='POST'
                    action='https://ivlev-ff.server.paykeeper.ru/create/'
                    id="paymentForm"
                >
                    <input type='hidden' name='client_phone' value={order.phoneNumber.replace(/^8/, "7")}/>
                    <input type='hidden' name='client_email' value={order.email}/>
                    <input type='hidden' name='clientid' value={order.entity}/>
                    <input type='hidden' name='orderid' value={order.id}/>
                    <input type='hidden' name='sum' value={toPaykeeperSum(order.price)}/>
                    <input type="hidden" name="user_result_callback"
                           value={"https://ivlev-ff.ru/personal_account"}/>
                    <input
                        type='hidden'
                        name='service_name'
                        value={'Заказ в ' + order.sendCity + " " + order.store + " от "
                            + format(order.departureDate, "yyyy-MM-dd")}
                    />
                    <input type='submit' value='Оплатить онлайн' className="change_order"
                           style={{width: 150, cursor: "pointer"}}/>
                </form>
            )}
            {order.changeable &&
                <>
                    <button className="change_order" onClick={openSecondPopup} style={{marginTop: 10}}>Изменить</button>
                </>
            }
        </div>
    )
}

export default OrderInfo;