import { TeamStatusInterface } from "./Iteamstatus";

export interface TeamInterface {
  ID?: number;
  TeamName?: string;
  TeamCreateDate?: Date | null;
  Description?: string;
  NumberOfTeammate?: number;
  TeamStatusID?: number;
  TeamStatus?: TeamStatusInterface;
}
