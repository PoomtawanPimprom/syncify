import { WorkspaceInterface } from "../../../interfaces/Iworkspace";
import {WorkspaceStatusInterface} from "../../../interfaces/Iworkspacestatus"
const apiUrl = "https://api.syncify.life"
//const apiUrl = "https://api.syncify.life";
const userToken = localStorage.getItem("token");

async function ListUserWorkspaces(options: { userID: number, statusID: number }) {
  try {
    const response = await fetch(`${apiUrl}/users/user/workspaces/${options.userID}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const workspaces = data.data;

      const workspacesWithStatus = await Promise.all(
        workspaces.map(async (workspace: WorkspaceInterface) => {
          const status = await GetWorkspaceStatusById(workspace.WorkspaceStatusID || 0);
          return { ...workspace, WorkspaceStatus: status };
        })
      );

      // กรอง userWorkspaces โดยให้แสดงเฉพาะที่มี statusID ตรงกับที่ระบุ
      const filteredWorkspaces = workspacesWithStatus.filter(workspace => workspace.WorkspaceStatus?.ID === options.statusID);

      return filteredWorkspaces;
    } else {
      console.error("Failed to fetch user workspaces");
      return [];
    }
  } catch (error) {
    console.error("Error while fetching data:", error);
    throw error;
  }
}


async function GetWorkspaceById(id: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  const response = await fetch(`${apiUrl}/users/workspace/${id}`, requestOptions);
  const data = await response.json();

  if (response.ok) {
    return data.data as WorkspaceInterface;
  } else {
    return null;
  }
}


async function CreateWorkspace(data: WorkspaceInterface) {
  const requestOptions = {
    method: "POST",
    headers: { "Content-Type": "application/json",
    Authorization: `Bearer ${userToken}`, },
    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/workspaces`, requestOptions)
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


async function UpdateWorkspace(data: WorkspaceInterface) {
  const requestOptions = {
    method: "PATCH",
    headers: { "Content-Type": "application/json",
    Authorization: `Bearer ${userToken}`, },
    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/workspaces/${data.ID}`, requestOptions)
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


async function DeleteWorkspaceByID(id: Number | undefined) {
  const requestOptions = {
    method: "DELETE",
    header:{
      Authorization: `Bearer ${userToken}`,
    }
  };

  let res = await fetch(`${apiUrl}/users/workspaces/${id}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.message) {
        return res.message;
      } else {
        return false;
      }
    });

  return res;
}


async function GetWorkspaceStatusById(id: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  const response = await fetch(`${apiUrl}/users/workspace_statuses/${id}`, requestOptions);
  const data = await response.json();

  if (response.ok) {
    return data.data as WorkspaceStatusInterface;
  } else {
    return null;
  }
}


async function ListWorkspaceByTeamID(id: Number | undefined) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/getWorkspaceTeamID/${id}`, requestOptions)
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

async function RemoveWorkspaceImage(id: Number | undefined) {
  const requestOptions = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/workspaces/${id}/remove-image`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.message) {
        return res.message;
      } else {
        return false;
      }
    });

  return res;
}

export {
  GetWorkspaceById,
  CreateWorkspace,
  UpdateWorkspace,
  DeleteWorkspaceByID,
  GetWorkspaceStatusById,
  ListWorkspaceByTeamID,
  RemoveWorkspaceImage,
  ListUserWorkspaces,
};


