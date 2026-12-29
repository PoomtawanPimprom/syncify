import { PaymentStatusInterface } from "./IpaymentStatus";
import { BankInterface } from "./Ibank";
import {UserInterface} from "./Iuser";

export interface PaymentInterface {
    ID?:            number;
    PaymentDate:    Date;
    TotalPrice?:    number;
    Note?:          string;
    MoneySlip?:     string;
    //fk
    UserID?: number;
    User?: UserInterface;
   
    PaymentStatusID?: number;
    PaymentStatus?: PaymentStatusInterface;
    
    BankID?: number;
    Bank?: BankInterface;
}
