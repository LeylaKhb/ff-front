export type SupplyType = 'Короб' | 'Монопаллет' | 'Паллета';

export type BoxInput = {
    length: number;
    width: number;
    height: number;
    amount: number;
};

export type DocLinks = {
    regulations: string;
    oferta: string;
    privacy: string;
};


export type DepartureCityChoice = "Самара" | "Тольятти" | null;
export type PaymentMethod = "ONLINE" | "OFFICE" | "CASHLESS";
export type TakeMode = 'PICKUP' | 'WAREHOUSE' | 'NO';
