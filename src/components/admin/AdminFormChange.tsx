import React, {useState} from "react";
import {Orders} from "../../models/Orders";
import {BASE_URLS} from "../../config/urls";
import {apiFetch} from "../../utils/api";

interface AdminFormChangeProps {
    orders: Orders[],
    close: any
}

const AdminFormChange: React.FC<AdminFormChangeProps> = ({orders, close}) => {
    const [status, setStatus] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [changeable, setChangeable] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("");


    function changeStatus(e: React.ChangeEvent<HTMLSelectElement>) {
        setStatus(e.target.value);
    }

    function changePaymentStatus(e: React.ChangeEvent<HTMLSelectElement>) {
        setPaymentStatus(e.target.value);
    }

    function changePaymentMethod(e: React.ChangeEvent<HTMLSelectElement>) {
        setPaymentMethod(e.target.value);
    }

    function changeChangeable(e: React.ChangeEvent<HTMLSelectElement>) {
        setChangeable(e.target.value);
    }

    function handleForm(event: React.FormEvent) {
        event.preventDefault();
        let body = JSON.stringify({
            orders: orders,
            status: status,
            changeable: changeable,
            paymentStatus: paymentStatus,
            paymentMethod: paymentMethod
        });

        apiFetch(`${BASE_URLS.api}/admin_change`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: body
        }).then(function () {
                close()
            }
        )
    }

    return (
        <form onSubmit={handleForm}>
            <div className="admin_title">Изменить статус</div>
            <select value={status} onChange={changeStatus} className="select_admin">
                <option value="Доставка на склад">Доставка на склад</option>
                <option value="Доставлен">Доставлен</option>
                <option value=""></option>
            </select>

            <div className="admin_title">Изменяемый</div>
            <select value={changeable} onChange={changeChangeable} className="select_admin">
                <option value="yes">Да</option>
                <option value="no">Нет</option>
                <option value=""></option>
            </select>

            <div className="admin_title">Статус оплаты</div>
            <select value={paymentStatus} onChange={changePaymentStatus} className="select_admin">
                <option value="yes">Оплачен</option>
                <option value="no">Не оплачен</option>
                <option value=""></option>
            </select>

            <div className="admin_title">Способ оплаты</div>
            <select value={paymentMethod} onChange={changePaymentMethod} className="select_admin">
                <option value="ONLINE">Онлайн</option>
                <option value="OFFICE">В офисе</option>
                <option value="CASHLESS">Безнал</option>
                <option value=""></option>
            </select>

            <button type="submit" className="change_password_button" style={{marginBottom: 100}}>Изменить заказы
            </button>

        </form>
    )
}

export default AdminFormChange;