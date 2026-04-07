import {Orders} from "../models/Orders";
import {Box} from "../models/Box";

export const buildBoxes = (inputs: Array<Record<string, number>>) =>
    inputs.map(i => new Box(i.length, i.width, i.height, i.amount));

export const normalizePhone = (masked: string) =>
    masked.replaceAll("(", "").replaceAll(") ", "").replaceAll("-", "");

export const shiftDateToMidnightPlus1 = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

export const createOrder = (params: {
    entity: string;
    departureDate: Date;
    acceptanceDate: Date;
    phone: string;
    sendCity: string;
    selectedDepartureCity: string;
    store: string;
    supplyType: string;
    willTaken: boolean;
    payment: string;
    comment: string;
    ozonNumber: string;
    supplyId: number;
    companyId: number;
    pickupAddress: string;
    needMarking: boolean;
    markingBoxesCount: number;
    cargoAlreadyAtWarehouse: boolean;
    paymentStatus?: boolean;
    changeable?: boolean;
    status?: string;
    base?: Partial<Orders>;
}) => {
    const order: Orders = {
        entity: params.entity,
        departureDate: shiftDateToMidnightPlus1(new Date(params.departureDate)),
        acceptanceDate: shiftDateToMidnightPlus1(new Date(params.acceptanceDate)),
        phoneNumber: params.phone,
        sendCity: params.sendCity,
        departureCity: params.selectedDepartureCity,
        store: params.store,
        supplyType: params.supplyType,
        willTaken: params.willTaken,
        paymentMethod: params.payment,
        comment: params.comment,
        numberOzon: params.ozonNumber,
        pickupAddress: params.pickupAddress,
        supplyId: params.supplyId,
        companyId: params.companyId,
        needMarking: params.needMarking,
        markingBoxesCount: params.markingBoxesCount,
        cargoAlreadyAtWarehouse: params.cargoAlreadyAtWarehouse,
        paymentStatus: params.paymentStatus,
        changeable: params.changeable,
        status: params.status,
        id: params.base?.id,
    };

    return order;
};
