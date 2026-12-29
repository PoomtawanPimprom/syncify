import { useEffect, useState } from "react"
import { useLocation } from 'react-router-dom';
import { ProjectInterface } from "../../../interfaces/IProject";
import { Button, message } from "antd";
import { useNavigate } from "react-router-dom";
import { TeamInterface } from "../../../interfaces/Iteam";
import { TeammateInterface } from "../../../interfaces/Iteammate";
import { WorkspaceInterface } from "../../../interfaces/Iworkspace";
import CardSlider from "../dashboard/CardSlider";
import { ListProjectByWorkspaceID } from "../../../services/http/project/project";
import { ListWorkspaceByTeamID } from "../../../services/http/workspace/workspace";
import { GetAllTeamFromUserID, GetTeammates } from "../../../services/http/teammate/teammate";
import { GetTeams } from "../../../services/http/team/team";

import Db_sideBar from "../../../etc/dashboard_sideBar/db_sideBar";
import { ArchiveModal } from "./archiveModal";
import { ReloadOutlined } from '@ant-design/icons';
import GoBackForwardBtn from "../../../etc/goBackForwardBtn/goBackForwardBtn";
import ConditionalNavbar from "../../../etc/Navbar/ConditionalNavbar";


const MyProject = () => {
    const [messageApi, contextHolder] = message.useMessage();
  const [projectData, setProjectData] = useState<ProjectInterface[]>([]);
  const [archivedProjectData, setArchivedProjectData] = useState<ProjectInterface[]>([]);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInterface[]>([]);
  const [selectedWorkspaceID, setSelectedWorkspaceID] = useState<number | undefined>();
  const [selectedTeamID, setSelectedTeamID] = useState<number | undefined>();
  const [selectedWorkspace, setSelectedWorkspace] = useState<number | undefined>();
  const [teamuser, setTeamuser] = useState<TeammateInterface[]>([]);
  const [teammate, setTeammate] = useState<Partial<TeammateInterface>>({});
  const [teamselected, setTeamSelected] = useState<number>();
  const [teams, setTeams] = useState<TeamInterface[]>([]);
  const [popupTeam, setPopupTeam] = useState(false);
  const handleClosepop = () => setPopupTeam(false);
  const navigate = useNavigate();
  
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const workspaceID = params.get('workspaceID');
  const teamsID = params.get('teamsID');



  const [showArchive, setShowArchive] = useState(false);

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10): undefined;

  const teamIdFromLocalStorage = localStorage.getItem("TeamID");
  const teamID = teamIdFromLocalStorage? parseInt(teamIdFromLocalStorage, 10) : undefined;

  const onCloseArchiveModal = () => setShowArchive(false);

    const handleTeamSelectChange = (
        event: React.ChangeEvent<{ id?: string; value: any }>) => {
        const id = event.target.id as keyof typeof MyProject;
        const { value } = event.target;
    
        setWorkspaceInSelect(value);
      };

      const handleSelectChange = (value: number | undefined) => {
        console.log("Selected Workspace ID:", value);
        if (value) HandleProjectListing(value);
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
        if (workspaceData[0]) {
          setSelectedWorkspaceID(workspaceData[0].ID);
        }
        if (workspaceID) {
          setSelectedWorkspaceID(parseInt(workspaceID));
        }
      }, [workspaceData,workspaceID]);
     

      useEffect(() => {
        if (teamuser[0]) {
          setWorkspaceInSelect(teamuser[0].TeamID);
        }  
        if (teamsID) {
          setWorkspaceInSelect(parseInt(teamsID));
        }
      }, [teamuser,teamsID]);


      useEffect(() => {handleSelectChange(selectedWorkspaceID);}, [selectedWorkspaceID]);
      useEffect(() => {fetchData();}, []);

    return (
        <div className="bg-[#2f373d] h-screen">
            {contextHolder}

 
            <ConditionalNavbar />
            

            <div className="flex flex-row">
            <Db_sideBar/>
            <div className="ml-12 md:max-w-[1230px] md:flex-row md:items-center mt-5">
              <GoBackForwardBtn/>
            <h1 className=" text-3xl font-bold text-white pb-10">Your projects</h1>
            <div className="w-full pt-5 flex flex-row gap-5">
              <div >
                <span className="text-white mr-5">Your teams</span>
                <select
                  id="TeamID"
                  className="select w-full max-w-xs bg-transparent text-white border-slate-200 text-base"
                  value={teammate.TeamID !== undefined ? teammate.TeamID : teamsID || ''}
                  onChange={handleTeamSelectChange}
                >
                  {teamuser.map((item: TeammateInterface) => (
                    <option
                      className="text-black"
                      key={item.TeamID}
                      value={item.TeamID}
                    >
                      {item.Team?.TeamName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-white mr-5">Your workspaces</span>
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
              <Button onClick={() => window.location.reload()} icon={<ReloadOutlined style={{color:"white"}}/>}></Button>
              <Button onClick={() => setShowArchive(true)} style={{color: 'white'}}>Archive</Button>
            </div>
            <CardSlider
              projectData={projectData}
              isRecent={false}
              workspaceData={workspaceData}
            />
            <ArchiveModal onClose={onCloseArchiveModal} visible={showArchive}/>
          </div>
          </div>
        </div>
    )
}

export default MyProject;