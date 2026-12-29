import { TierInterface } from "./Itier";

export interface UserInterface {
  ID?: number;
  UserName?: string;
  Password?: string;
  FullName?: string;
  Email?: string;
  PhoneNumber?: string | number;
  Bio?: string;
  ProfilePic?: string;

  TierID?: number;
  Tier?: TierInterface;
}