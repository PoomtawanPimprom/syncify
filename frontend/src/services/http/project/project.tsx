import { ProjectInterface } from "../../../interfaces/IProject";
import { apiFetch, apiUrl } from "../client";

async function CreateProject(data: ProjectInterface) {
  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/users/createProjects`, requestOptions)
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

async function GetProjectById(id: Number | undefined) {
  const requestOptions = {
    method: "GET",
  };

  let res = await apiFetch(`${apiUrl}/users/getProject/${id}`, requestOptions)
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

async function ListProjectByWorkspaceID(id: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(`${apiUrl}/users/listProjects/${id}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return res.data;
      } else {
        // The pages show an error message for false, and an empty list for []
        return false;
      }
    });

  return res;
}

async function ListArchivedProject(userId: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(
    `${apiUrl}/users/archivedProjects/${userId}`,
    requestOptions
  )
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return res.data;
      } else {
        return [];
      }
    });

  return res;
}

async function UpdateProject(data: ProjectInterface) {
  const requestOptions = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/users/updateProject`, requestOptions)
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
  CreateProject,
  GetProjectById,
  ListProjectByWorkspaceID,
  ListArchivedProject,
  UpdateProject,
};
