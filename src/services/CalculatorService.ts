import {PriceRequest} from "../models/PriceRequest";
import {Box} from "../models/Box";
import {BASE_URLS} from "../config/urls";

type CalcResponse = { price: number; volume: number };

export class CalculatorService {
    constructor(
        private baseUrl = `${BASE_URLS.api}/calculator`,
        private timeoutMs = 15000
    ) {
    }

    async calculate(req: PriceRequest, boxes?: Box[]): Promise<CalcResponse> {
        const body: any = {priceRequestDTO: req};
        if (boxes?.length) body.boxes = boxes;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
            const res = await fetch(this.baseUrl, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
                signal: controller.signal,
            });

            // Ошибки HTTP
            if (!res.ok) {
                const text = await res.text().catch(() => "");
                throw new Error(
                    `Ошибка ${res.status}: ${res.statusText || "Bad response"}${text ? ` — ${text}` : ""}`
                );
            }

            const data = await res.json().catch(() => ({} as any));

            if (typeof data?.price !== "undefined" && typeof data?.volume !== "undefined") {
                const price = Number(String(data.price).replace(",", "."));
                const volume = Number(String(data.volume).replace(",", "."));
                return {price: Number.isFinite(price) ? price : 0, volume: Number.isFinite(volume) ? volume : 0};
            }

            throw new Error("Неожиданный формат ответа калькулятора.");
        } finally {
            clearTimeout(timer);
        }
    }
}
