import React from 'react'
import { CarlendarInterface } from "../../../interfaces/Icalendar";

import { apiFetch, apiUrl } from "../client";

export async function GetCalendarByProjectId(calendarId: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };
  try {
    const response = await apiFetch(
      `${apiUrl}/users/projectGetDeadlineFromID/${calendarId}`,
      requestOptions
    );

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (data.deadlines) {
      return data;
    } else {
      return [];
    }
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    return [];
  }
}

// yourApiFunctions.js

export async function CreateDeadline(formData:any) {
   // Update with your API URL

  const requestOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(formData),
  };

  try {
    const response = await apiFetch(
      `${apiUrl}/users/createDeadlineFromCalendarID`,
      requestOptions
    );

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating deadline:', error);
    return false;
  }
}


export interface DeadlineChanges {
  startDate?: string;
  endDate?: string;
  delivered?: boolean;
  // Only with delivered: true, to give an earlier time back
  deliveredAt?: string;
}

// Changes only the fields that are given.
export async function UpdateDeadline(id: number, changes: DeadlineChanges): Promise<boolean> {
  try {
    const response = await apiFetch(`${apiUrl}/users/updateDeadline/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    return response.ok;
  } catch (error) {
    console.error("Error updating deadline:", error);
    return false;
  }
}

export async function DeleteDeadlineByID(DeadlineId: Number | undefined) {
  const requestOptions = {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(
    `${apiUrl}/users/deleteDeadlineFromID/${DeadlineId}`,
    requestOptions
  )
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return res.data;
      } else {
        return false;
      }
    });

  return res;
}

