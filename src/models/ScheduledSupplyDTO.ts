export type ScheduledSupplyDTO = {
    id: number;
    templateId: number;
    departureDate: string | Date;
    acceptanceDate: string | Date;
    acceptanceDateTolyatti: string | Date;

    title: string;
    ozon: boolean;
};
