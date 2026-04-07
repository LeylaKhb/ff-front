export class Company {
    companyName: string;
    inn: string;
    cashless?: boolean;
    packaging?: boolean;
    address?: string;
    comment?: string;
    id?: number;

    constructor(companyName: string, inn: string, cashless?: boolean, packaging?: boolean,
                address?: string, comment?: string, id?: number) {
        this.companyName = companyName;
        this.inn = inn;
        this.cashless = cashless;
        this.packaging = packaging;
        this.address = address;
        this.comment = comment;
        this.id = id;
    }
}
