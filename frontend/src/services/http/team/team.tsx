import { TeamInterface } from "../../../interfaces/Iteam";
import { UserInterface } from "../../../interfaces/Iuser";
const apiUrl = "https://api.syncify.life"
//const apiUrl = "https://api.syncify.life";

async function CreateTeam(data: TeamInterface) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },

    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/teams`, requestOptions)
    .then((response) => response.json())

    .then((res) => {
      if (res.data) {
        return { status: true, message: res.data };
      } else {
        return { status: false, message: res.error };
      }
    });

  return res;
}

async function GetTeams() {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/teams`, requestOptions)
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

async function UpdateTeam(data: TeamInterface) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "PATCH",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },

    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/teams`, requestOptions)
    .then((response) => response.json())

    .then((res) => {
      if (res.data) {
        return { status: true, message: res.data };
      } else {
        return { status: false, message: res.error };
      }
    });

  return res;
}

async function UpdateTeamName(data: TeamInterface) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "PATCH",

    headers: { "Content-Type": "application/json",
    Authorization: `Bearer ${userToken}`, },

    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/teamname`, requestOptions)
    .then((response) => response.json())

    .then((res) => {
      if (res.data) {
        return { status: true, message: res.data };
      } else {
        return { status: false, message: res.error };
      }
    });

  return res;
}

async function GetTeamByID(id: Number | undefined) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/team/${id}`, requestOptions)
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

async function DeleteTeam(id: Number | undefined) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/team/${id}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return { status: true };
      } else {
        return { status: false };
      }
    });

  return res;
}

export {
  CreateTeam,
  UpdateTeam,
  GetTeams,
  GetTeamByID,
  UpdateTeamName,
  DeleteTeam,
};
