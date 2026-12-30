import React, { useEffect, useState } from "react";
import { TeammateInterface } from "../../interfaces/Iteammate";
import { useNavigate } from "react-router-dom";
import {
  GetAllTeamFromUserID,
  GetTeammates,
} from "../../services/http/teammate/teammate";
import { GetTeams } from "../../services/http/team/team";
import { TeamInterface } from "../../interfaces/Iteam";
import CreateTeamPage from "../../pages/team/createteam/CreateTeam";
import "./db_sideBar.css";

export default function Db_sideBar() {
  const navigate = useNavigate();

  const [popupTeam, setPopupTeam] = useState(false);
  const handleClosepop = () => setPopupTeam(false);

  const [teamuser, setTeamuser] = useState<TeammateInterface[]>([]);
  // const [teammate, setTeammate] = useState<Partial<TeammateInterface>>({});
  // const [teams, setTeams] = useState<TeamInterface[]>([]);

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage
    ? parseInt(userIdFromLocalStorage, 10)
    : undefined;

  const teamToLocal = (id: Number) => {
    console.log(id);
    localStorage.setItem("TeamID", id.toString());
    navigate(`/team`);
  };

  const fetchData = async () => {
    const allTeammates = await GetTeammates();
    const allTeambyuser = await GetAllTeamFromUserID(Number(userID));
    const allTeam = await GetTeams();

    // setTeammate(allTeammates);
    setTeamuser(allTeambyuser);
    // setTeams(allTeam);
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="listteam-bar">
      <CreateTeamPage open={popupTeam} onClose={handleClosepop} />
      <div className="listteam-container">
        <CreateTeamPage open={popupTeam} onClose={handleClosepop} />
        <div className="sidebar-button">
          <button lang="th" onClick={() => navigate("/week")}>
            สัปดาห์นี้
          </button>
          <button
            onClick={() => {
              navigate(`/dashboard`);
            }}
          >
            Dashboard
          </button>
          <button
            onClick={() => {
              navigate(`/myproject`);
            }}
          >
            Project
          </button>
        </div>
        <div className="listteam-header">
          <h1>Your Team</h1>
          <button onClick={() => setPopupTeam(true)}>+ create</button>
        </div>
        {teamuser.map((team, index) => (
          <div
            className="user-team-box"
            key={index}
            onClick={() => teamToLocal(team.Team?.ID!)}
          >
            {team.Team?.TeamName}
          </div>
        ))}
        <div className="calendar-contain-sidebar mt-8">
          <h1 className="mb-5">Your Calendar</h1>
          
          <a href="/calendar" className="user-team-box">Calendar</a>
        </div>
      </div>
    </div>
  );
}
