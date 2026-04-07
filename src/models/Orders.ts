import {Box} from "./Box";
import {Person} from "./Person";
import {SupplyDTO} from "./SupplyDTO";
import {Company} from "./Company";

export interface Orders {
    id?: number;

    entity: string;
    departureDate: Date;
    acceptanceDate: Date;
    orderDate?: Date;
    orderDateTime?: Date;

    phoneNumber: string;
    sendCity: string;
    departureCity: string;

    store: string;
    supplyType: string;

    volume?: number;
    price?: number;
    pickupPrice?: number;
    markingPrice?: number;
    logisticsPrice?: number;

    willTaken: boolean;
    paymentMethod: string;
    paymentStatus?: boolean;

    comment: string;
    numberOzon: string;

    supply?: SupplyDTO;
    supplyId?: number;
    companyId?: number;

    boxes?: Box[];
    boxesString?: string;
    boxesAmount?: number;

    status?: string;
    changeable?: boolean;

    email?: string;
    person?: Person;

    inn?: string;
    companies?: Company[];
    company?: Company;

    pickupAddress: string;
    needMarking: boolean;
    markingBoxesCount: number;
    cargoAlreadyAtWarehouse: boolean;
}
