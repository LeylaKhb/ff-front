import {Company} from "./Company";

export class Person {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    discount?: string;
    companies?: Company[];
    agreeToTerms?: boolean;
    agreeToTermsDate?: Date;
    departureCity?: string;

    constructor(name: string, email: string, password?: string, phone?: string, discount?: string, companies?: Company[],
                agreeToTerms?: boolean, agreeToTermsDate?: Date, departureCity?: string) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.phone = phone;
        this.discount = discount;
        this.companies = companies;
        this.agreeToTerms = agreeToTerms;
        this.agreeToTermsDate = agreeToTermsDate;
        this.departureCity = departureCity;
    }
}
