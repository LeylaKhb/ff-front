import {Orders} from "../models/Orders";
import {Box} from "../models/Box";
import {BASE_URLS} from "../config/urls";
import {apiFetch} from "../utils/api";

export class OrderService {

    async create(order: Orders, boxes: Box[]) {
        const body = JSON.stringify({order, boxes});
        const res = await apiFetch(`${BASE_URLS.api}/new_order`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body
        });
        if (!res.ok) {
            const message = (await res.text().catch(() => '')) || 'Ошибка отправки. Попробуйте ещё раз.';
            const error: any = new Error(message);
            error.code = 'BACKEND_ERROR';
            throw error;
        }

        return res.json();
    }
}
