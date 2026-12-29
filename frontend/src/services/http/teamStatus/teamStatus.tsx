import { TeamStatusInterface } from "../../../interfaces/Iteamstatus";

import { apiFetch, apiUrl } from "../client";


async function GetTeamStatuses() {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(`${apiUrl}/teamstatuses`, requestOptions)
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

async function GetTeamStatusById(id: Number | undefined) {
  const requestOptions = {
    method: "GET"
  };

  let res = await apiFetch(`${apiUrl}/teamstatus/${id}`, requestOptions)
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



export {

    GetTeamStatuses,
    GetTeamStatusById

  };




