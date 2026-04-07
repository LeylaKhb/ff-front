export interface Supply {
    id: number;
    titleType: SupplyTitleType;
    departureDate?: string;
    regular: boolean;
}

interface SupplyTitleType {
    title: string;
}