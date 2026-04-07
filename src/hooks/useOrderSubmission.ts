import {CalculatorService} from '../services/CalculatorService';
import {OrderService} from '../services/OrderService';
import {createOrder, buildBoxes, normalizePhone} from '../mappers/orderMappers';
import {isAfterCutoff22, isFakeAcceptanceDate} from '../utils/dateUtils';
import {PriceRequest} from '../models/PriceRequest';
import {BoxInput} from '../types/form';
import {getAcceptanceDateForCutoff, isTolyattiCity} from "../utils/utils";

type SubmitCtx = {
    boxesInputs: BoxInput[];
    pallet: boolean;
    needCustomDepartureDate: boolean;
    supplyMeta: {
        entity: string;
        departureDate: Date;
        acceptanceDate: Date;
        acceptanceDateTolyatti: Date,
        phoneMasked: string;
        sendCity: string;
        selectedDepartureCity: string;
        store: string;
        supplyType: string;
        willTaken: boolean;
        pickupAddress: string;
        payment: string;
        comment: string;
        ozonNumber: string;
        supplyId: number;
        companyId: number;
        needMarking: boolean;
        markingBoxesCount: number;
        cargoAlreadyAtWarehouse: boolean;
        paymentStatus?: boolean;
        changeable?: boolean;
        status?: string;
        baseOrder?: any;
    };
    now?: Date;
};

export const useOrderSubmission = () => {
    const orders = new OrderService();

    const submit = async (ctx: SubmitCtx) => {
        let acceptance = isTolyattiCity(ctx.supplyMeta.selectedDepartureCity)
            ? ctx.supplyMeta.acceptanceDateTolyatti
            : ctx.supplyMeta.acceptanceDate;

        if (isAfterCutoff22(acceptance, ctx.now) && !ctx.supplyMeta.baseOrder) {
            const err: any = new Error('AFTER_CUTOFF');
            err.code = 'AFTER_CUTOFF';
            throw err;
        }

        const boxes = buildBoxes(ctx.boxesInputs);

        if (ctx.needCustomDepartureDate) {
            const dep = new Date(ctx.supplyMeta.departureDate);

            acceptance = isTolyattiCity(ctx.supplyMeta.selectedDepartureCity)
                ? getAcceptanceDateForCutoff(dep, ctx.supplyMeta.sendCity, ctx.supplyMeta.store)
                : dep;
        }

        const order = createOrder({
            ...ctx.supplyMeta,
            acceptanceDate: acceptance,
            phone: normalizePhone(ctx.supplyMeta.phoneMasked),
            base: ctx.supplyMeta.baseOrder,
        });

        const created = await orders.create(order, boxes);
        return {created};
    };

    return {submit};
};
