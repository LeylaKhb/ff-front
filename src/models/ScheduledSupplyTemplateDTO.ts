export type ScheduledSupplyTemplateDTO = {
    id: number;
    typeId: number;
    title: string;
    ozon: boolean;

    departureDow: number;   // 1..7
    acceptanceDow: number;  // 1..7
    acceptanceDowTolyatti: number;
    intervalWeeks: 1 | 2;
    phase: 0 | 1;
};
