export interface SelectOption {
    value: string;
    label: string;
}

export type ModalMode = "create" | "edit";

export type DepartureCityDTO = { id?: number; city?: string };

export type WarehouseFormRow = {
    id?: number;
    warehouseName: string;
    store: SelectOption | null;
    sendCity: string;
    price: string;
};

export type RelatedOrderDTO = {
    id: number;
    entity: string;
    phoneNumber: string;
    sendCity: string;
    paymentStatus: boolean;
};
