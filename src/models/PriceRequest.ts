export class PriceRequest {
    departureDate?: Date;
    departureCity: string;
    store: string;
    sendCity: string;
    pallet: boolean;

    constructor(departureCity: string, store: string, sendCity: string, pallet: boolean, departureDate?: Date) {
        if (departureDate) {
            this.departureDate = shiftDateToMidnightPlus1(new Date(departureDate));
        }
        this.departureCity = departureCity;
        this.store = store;
        this.sendCity = sendCity;
        this.pallet = pallet;
    }
}

export const shiftDateToMidnightPlus1 = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
