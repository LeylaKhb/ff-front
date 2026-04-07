import { DepartureCityDTO } from "../types";

import {DestinationWarehouse} from "../../../../models/DestinationWarehouse";
import {DestinationWarehouseDTO} from "../../../../models/DestinationWarehouseDTO";
export const isOzonFlag = (x: any) => !!(x?.ozon ?? x?.isOzon ?? false);

export const formatCities = (cities?: (string | DepartureCityDTO)[]) => {
    if (!cities || cities.length === 0) return "—";
    return cities
        .map((c) => (typeof c === "string" ? c : c.city || ""))
        .filter(Boolean)
        .join(", ");
};

export const formatWarehouses = (warehouses?: Array<DestinationWarehouse | DestinationWarehouseDTO>) => {
    if (!warehouses || warehouses.length === 0) return "—";
    return warehouses.map((w: any) => w.warehouseName || "").filter(Boolean).join(", ");
};
