import * as React from "react";
import { useState, useEffect } from "react";
import { ProjectInterface } from "../../../interfaces/IProject";
import { ListProjectByWorkspaceID} from "../../../services/http/project/project";
import { Button, message } from "antd";
import "./dashboard.css";
import "./CardSlider.css";
import CardSlider from "./CardSlider";
import { ListRecentProjectByUserID } from "../../../services/http/projectHistory/projectHistory";
import { useNavigate } from "react-router-dom";
import { WorkspaceInterface } from "../../../interfaces/Iworkspace";
import { ListWorkspaceByTeamID,} from "../../../services/http/workspace/workspace";
import { TeammateInterface } from "../../../interfaces/Iteammate";
import { GetAllTeamFromUserID, GetTeammates, } from "../../../services/http/teammate/teammate";
import { GetTeams } from "../../../services/http/team/team";
import { TeamInterface } from "../../../interfaces/Iteam";
import CreateTeamPage from "../../team/createteam/CreateTeam";
import Db_sideBar from "../../../etc/dashboard_sideBar/db_sideBar";
import GoBackForwardBtn from "../../../etc/goBackForwardBtn/goBackForwardBtn";
import ConditionalNavbar from "../../../etc/Navbar/ConditionalNavbar";

const Dashboard = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const [projectData, setProjectData] = useState<ProjectInterface[]>([]);
  
  const [recentProjectData, setRecentProjectData] = useState<ProjectInterface[]>([]);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInterface[]>([]);
  const [selectedWorkspaceID, setSelectedWorkspaceID] = useState<number | undefined>();
  const [teamuser, setTeamuser] = useState<TeammateInterface[]>([]);
  const [teammate, setTeammate] = useState<Partial<TeammateInterface>>({});
  const [teamselected, setTeamSelected] = useState<number>();
  const [teams, setTeams] = useState<TeamInterface[]>([]);
  const [popupTeam, setPopupTeam] = useState(false);
  const handleClosepop = () => setPopupTeam(false);
  const navigate = useNavigate();

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10): undefined;

  const teamIdFromLocalStorage = localStorage.getItem("TeamID");
  const teamID = teamIdFromLocalStorage? parseInt(teamIdFromLocalStorage, 10) : undefined;

  const ListWorkspace = async (teamID: number) => {
    let res = await ListWorkspaceByTeamID(teamID);

    if (res) {
      console.log(res);
      console.log("got workspace");
      setWorkspaceData(res);
    } else {
      console.log(res);
      console.log("get no workspace");
    }
  };

  const HandleProjectListing = async (workspaceID: number) => {
    let res = await ListProjectByWorkspaceID(workspaceID);
    if (res) {
      console.log(res);
      setProjectData(res);
    } else {
      messageApi.open({
        type: "error",
        content: "Fetch Failed",
      });
      console.log("List Failed");
      console.log(res);
    }
  };

  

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

  const handleTeamSelectChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>) => {
    const id = event.target.id as keyof typeof Dashboard;
    const { value } = event.target;

    setWorkspaceInSelect(value);
  };

  const handleSelectChange = (value: number | undefined) => {
    console.log("Selected Workspace ID:", value);
    if (value) HandleProjectListing(value);
  };

  const teamToLocal = (id: Number) => {
    console.log(id);
    localStorage.setItem("TeamID", id.toString());
    navigate(`/team`);
  };

  const setWorkspaceInSelect = async (value: number | undefined) => {
    const workspaceByTeam = await ListWorkspaceByTeamID(Number(value));
    setWorkspaceData(workspaceByTeam);
  };

  const fetchData = async () => {
    const allTeammates = await GetTeammates();
    const allTeambyuser = await GetAllTeamFromUserID(Number(userID));
    const allTeam = await GetTeams();

    setTeammate(allTeammates);
    setTeamuser(allTeambyuser);
    setTeams(allTeam);
  };

  useEffect(() => {
    if (userID) HandleListRecentProject(userID);
    fetchData();
  }, []);

  useEffect(() => {
    if (workspaceData[0]) {
      setSelectedWorkspaceID(workspaceData[0].ID);
    }
  }, [workspaceData]);

  useEffect(() => {
    if (teamuser[0]) {
        setWorkspaceInSelect(teamuser[0].TeamID);
    }
  }, [teamuser]);

  useEffect(() => {handleSelectChange(selectedWorkspaceID);}, [selectedWorkspaceID]);

  const open = true; // Replace with the actual condition or value
  if (!open) return null;
  return (
    <div className="bg-[#2f373d] h-full">
      <ConditionalNavbar />
      <div className="flex flex-row h-full">
        <Db_sideBar />
        <div className="ml-12 md:max-w-[1230px] md:flex-row md:items-center">
          {contextHolder}
          <CreateTeamPage open={popupTeam} onClose={handleClosepop} />
          <div className=" mt-5">
            <GoBackForwardBtn/>
            <h1 className="text-xl font-bold text-white">Recent</h1>
            <CardSlider
              projectData={recentProjectData}
              isRecent={true}
              workspaceData={workspaceData}
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Your projects</h1>
            <div className="w-full pt-5 flex flex-row gap-5">
              <div>
                <span className="text-white">Your teams</span>
                <select
                  id="TeamID"
                  className="select w-full max-w-xs bg-transparent text-white border-slate-200 text-base"
                  value={teammate.TeamID}
                  onChange={handleTeamSelectChange}
                >
                  {teamuser.map((item: TeammateInterface) => (
                    <option
                      className="text-[#9aa8b6]"
                      key={item.TeamID}
                      value={item.TeamID}
                    >
                      {item.Team?.TeamName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-white">Your workspaces</span>
                <select
                  onChange={(e) => {
                    const newValue = e.target.value;
                    setSelectedWorkspaceID(Number(newValue));
                    handleSelectChange(Number(newValue));
                  }}
                  value={selectedWorkspaceID}
                  className="select w-full max-w-xs bg-transparent text-white border-slate-200 text-base"
                >
                  {workspaceData.map((item) => (
                    <option
                      key={item.ID}
                      value={item.ID}
                      style={{ backgroundColor: "#2D2D2D" }}
                    >
                      {item.WorkspaceName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <CardSlider
              projectData={projectData}
              isRecent={false}
              workspaceData={workspaceData}
            />
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
