export type DestinationWarehouseDTO = {
    id?: number;
    warehouseName: string;
    store: string;
    sendCity: string;
    pricePerCube: number;
    newSum?: number;
    firstApplyDate?: Date;
};