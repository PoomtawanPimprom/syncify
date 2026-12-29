import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, Button, ConfigProvider, Dropdown, Menu } from "antd";
import {
  DownOutlined,
  CaretRightOutlined,
  MenuOutlined,
} from "@ant-design/icons";

import "./navbar_common.css";
import { UserInterface } from "../../../interfaces/Iuser";
import { GetUserById } from "../../../services/http/user/user";
import { ProjectCreateModal } from "../../../pages/project/dashboard/ProjectCreateModal";
import { ListUserWorkspaces } from "../../../services/http/workspace/workspace";
import { WorkspaceInterface } from "../../../interfaces/Iworkspace";
import { ProjectInterface } from "../../../interfaces/IProject";
import { ListRecentProjectByUserID } from "../../../services/http/projectHistory/projectHistory";



export default function NavbarVCommon() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<UserInterface>({});
  const [showProjectCreateModal, setShowProjectCreateModal] = useState(false);
  const handleOnClose = () => setShowProjectCreateModal(false);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInterface[]>([])
  const [recentProjectData, setRecentProjectData] = useState<ProjectInterface[]>([]);

  const HandleListRecentProject = async (userID: number) => {
    let res = await ListRecentProjectByUserID(userID);

    if (res) {
      console.log("Listed recent projects");
      console.log(res);
      setRecentProjectData(res);
    } else {
      console.log("cannot list recent project");
      console.log(res);
    }
  };

  const ListWorkspace = async (userId: number) => {
    let res = await ListUserWorkspaces({userID: userId, statusID: 1});

    if (res) {
      console.log(res);
      console.log("got workspace nav");
      setWorkspaceData(res);

    }
    else {
      console.log(res);
      console.log("get no workspace");
    }
  }

  const getUserById = async (id: number) => {
    let res = await GetUserById(id);
    if (res) {
      setUser(res);
    }
  };
  useEffect(() => {
    const userID = localStorage.getItem("userId");
    getUserById(Number(userID));
    HandleListRecentProject(Number(userID));
    if (userID) ListWorkspace(Number(userID));
  }, []);

  const handleButtonUpgrade = async () => {
    navigate(`/payment`);
  };

  const createMenuItem = (key: string, label: string) => (
    <Menu.Item key={key}>
      <Link to={key}>
        <CaretRightOutlined /> {label}
      </Link>
    </Menu.Item>
  );

  const createProjectItem = (key: string, label: string) => (
    <Menu.Item key={key}>
      <div onClick={() => setShowProjectCreateModal(true)}>
        <CaretRightOutlined /> {label}
      </div>
    </Menu.Item>
  );

  const historyItem = () => recentProjectData.map((item) => (
      <Menu.Item key={item.ID}>
      <div className=" flex gap-2 justify-start" onClick={() => navigate(`/projectPage`, {state: {projectID:item.ID},})} >
        <div className=" h-5 w-5 bg-gradient-to-tl to-[#0064BA] from-[#00FFE8] rounded-sm"></div>
        <h1>{item.ProjectName}</h1>
      </div>
    </Menu.Item>
    ));
  
    const logoutItem = (key: string, label: string) => (
      <Menu.Item key={key}>
        <div onClick={logout}>
          <CaretRightOutlined /> {label}
        </div>
      </Menu.Item>
    );

    const logout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
      localStorage.removeItem('projectId');
      navigate('/login');
    };


  const Profile = (
    <Menu className="SubmenuItem">
      {createMenuItem("/profile", "Edit Profile")}
      {createMenuItem("/paymentHistory", "History Payment")}
      {logoutItem("logout", "Log out")}
    </Menu>
  );

  const Workspace = (
    <Menu className="SubmenuItem">
      {createMenuItem("/workspace", "workspace")}
    </Menu>
  );

  const History = (
    <Menu className="SubmenuItem">{historyItem()}</Menu>
  );

  const CreateProjectAndWorkSpace = (
    <Menu className="SubmenuItem">
      {createProjectItem("createProject", "Create Project")}
      {createMenuItem("/workspace", "Create Workspace")}
    </Menu>
  );

  const fullName_split = user.FullName?.split(" ");
  const firstName = fullName_split?.at(0);
  const lastName = fullName_split?.at(1);
  return (
    <nav className="Headers">
      <ul className="open-start space-x-4 ml-3">
        <Link to="/dashboard">
          <Button
            type="link"
            className="menuItem"
            style={{ padding: "0px 0px 0px 0px" }}
          >
            <div className=" text-3xl">Syncify</div>
          </Button>
        </Link>
        <ConfigProvider
        theme={{
          token: {
            colorBgElevated: "#22272b",
            colorText: "#ffffff",
            colorSplit: "#2f373d",
            controlItemBgHover: "#2f373d",
          },
        }}
        >

        
        <Dropdown overlay={Workspace} placement="bottomRight" overlayStyle={{background:"#22272b"}}>
          <Button
            type="link"
            className="menuItem"
            style={{ padding: "0px 0px 0px 0px",background:"#22272b"  }}
          >
            <div className=" text-sm">
              Workspace <DownOutlined />
            </div>
          </Button>
        </Dropdown>
        </ConfigProvider>
        <ConfigProvider
        theme={{
          token: {
            colorBgElevated: "#22272b",
            colorText: "#ffffff",
            colorSplit: "#2f373d",
            controlItemBgHover: "#2f373d",
          },
        }}
        >
        <Dropdown overlay={History} placement="bottomRight">
          <Button
            type="link"
            className="menuItem"
            style={{ padding: "0px 0px 0px 0px" }}
          >
            <div className=" text-sm">
              History <DownOutlined />
            </div>
          </Button>
        </Dropdown>
        </ConfigProvider>
        <ConfigProvider
        theme={{
          token: {
            colorBgElevated: "#22272b",
            colorText: "#ffffff",
            colorSplit: "#2f373d",
            controlItemBgHover: "#2f373d",
          },
        }}
        >
        <Dropdown overlay={CreateProjectAndWorkSpace} placement="bottomRight">
          <Button type="link" className="" style={{ padding: "0px 0px" }}>
            <div className="flex text-base  text-[#333] bg-white p-1 rounded-lg hover:text-white hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:duration-200">
              Create
            </div>
          </Button>
        </Dropdown>
        </ConfigProvider>
      </ul>

      <ul className="open-end">
        <button
          type="button"
          className="transition  flex items-center text-base text-[#bfcbdb] bg-[#384148] border-2 border-[#1d2125] p-2 rounded-xl hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:text-white hover:duration-300 hover:border-current"
          onClick={handleButtonUpgrade}
        >
          Upgrade
        </button>
        <ConfigProvider
        theme={{
          token: {
            colorBgElevated: "#22272b",
            colorText: "#ffffff",
            colorSplit: "#2f373d",
            controlItemBgHover: "#2f373d",
          },
        }}
        >
        <Dropdown
          className="avatar"
          overlay={Profile}
          placement="bottomRight"
          arrow
        >
          <div
            style={{ float: "right", marginRight: "20px", marginLeft: "20px" }}
          >
            <div className="avatar">
              <div className="flex w-12 rounded-full justify-center items-center">
                <label
                  htmlFor=""
                  className="profile-pic flex items-center text-center justify-center"
                  style={{
                    height:"100%",
                    width:"100%",
                    backgroundColor:
                      "#" +
                      firstName?.charCodeAt(0).toString(16).charAt(1) +
                      firstName?.charCodeAt(1).toString(16).charAt(1) +
                      firstName?.charCodeAt(2).toString(16).charAt(1) +
                      lastName?.charCodeAt(0).toString(16).charAt(1) +
                      lastName?.charCodeAt(1).toString(16).charAt(1) +
                      lastName?.charCodeAt(2).toString(16).charAt(1),
                  }}
                >
                  {user.ProfilePic === "" ? (
                    <div className="NAV-no-pic text-white">
                      {firstName!.charAt(0) + lastName!.charAt(0)}
                    </div>
                  ) : (
                    <img src={user.ProfilePic} className="user-profile" />
                  )}
                </label>
              </div>
            </div>
          </div>
        </Dropdown>
        </ConfigProvider>
      </ul>
      <ProjectCreateModal onClose={handleOnClose} visible={showProjectCreateModal} workspaceData={workspaceData}/>
    </nav>
  );
}
