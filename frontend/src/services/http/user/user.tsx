import { UserInterface } from "../../../interfaces/Iuser";

import { apiFetch, apiUrl } from "../client";


async function GetUsers() {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(`${apiUrl}/users`, requestOptions)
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



async function DeleteUserByID(id: Number | undefined) {
  const requestOptions = {
    method: "DELETE"
  };

  let res = await apiFetch(`${apiUrl}/users/${id}`, requestOptions)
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


async function GetUserById(id: Number | undefined) {
  const requestOptions = {
    method: "GET"
  };

  let res = await apiFetch(`${apiUrl}/user/${id}`, requestOptions)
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


async function GetUserByHash(hashed_password: string | undefined) {
  const requestOptions = {
    method: "GET"
  };

  let res = await apiFetch(`${apiUrl}/user/hash/${hashed_password}`, requestOptions)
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

async function CreateUser(data: UserInterface) {
  const requestOptions = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/register`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.status === "ok")  {
        return { status: "ok", message: res.message };
      } else {
        return { status: "error", message: res.error };
      }
    });

  return res;
}



async function UpdateUser(data: UserInterface) {
  const requestOptions = {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/users`, requestOptions)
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

async function UpdateProfile(data: UserInterface) {
  const requestOptions = {
    method: "PATCH",

    headers: { "Content-Type": "application/json" },

    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/user`, requestOptions)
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


export {
  GetUsers,
  CreateUser,
  DeleteUserByID,
  GetUserById,
  UpdateUser,
  GetUserByHash,
  UpdateProfile,
};




