import {DepartureCity} from "./DepartureCity";
import {DestinationWarehouse} from "./DestinationWarehouse";

export class SupplyDTO {
    id: number;
    departureDate: Date;
    acceptanceDate: Date;
    acceptanceDateTolyatti: Date;
    title: string;
    warehouses: DestinationWarehouse[];
    departureCities: DepartureCity[];
    isOzon: boolean;
    regular: boolean;

    constructor(id: number, departureDate: Date, acceptanceDate: Date, acceptanceDateTolyatti: Date, title: string, warehouses: DestinationWarehouse[],
                departureCities: DepartureCity[], isOzon: boolean, regular: boolean) {
        this.id = id;
        this.departureDate = departureDate;
        this.acceptanceDate = acceptanceDate;
        this.acceptanceDateTolyatti = acceptanceDateTolyatti;
        this.title = title;
        this.warehouses = warehouses;
        this.departureCities = departureCities;
        this.isOzon = isOzon;
        this.regular = regular;
    }
}