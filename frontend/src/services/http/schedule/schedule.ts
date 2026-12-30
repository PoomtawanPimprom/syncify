import { apiFetch, apiUrl } from "../client";

// A card with one of its deadlines, or without any
export interface ScheduledCard {
  DeadlineID: number | null;
  DeadlineName: string;
  StartDate: string | null;
  EndDate: string | null;
  CardID: number;
  CardName: string;
  ListName: string;
  Done: boolean;
  ProjectID: number;
  ProjectName: string;
}

export interface Schedule {
  Deadlines: ScheduledCard[];
  Overdue: ScheduledCard[];
  OverdueTotal: number;
  Undated: ScheduledCard[];
  UndatedTotal: number;
}

// Deadlines of all the user's projects that touch the period, "to" not included.
export async function GetSchedule(from: Date, to: Date): Promise<Schedule> {
  const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  const response = await apiFetch(`${apiUrl}/users/schedule?${query}`);
  if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  return (await response.json()).data;
}
