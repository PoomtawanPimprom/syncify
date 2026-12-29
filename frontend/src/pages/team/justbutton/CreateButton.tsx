import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom"; // Use useNavigate instead of useHistory
import { Form, Input, Button, message, Divider } from "antd";
import "./CreateButton.css";
import CreateTeamPage from "../createteam/CreateTeam";
import NavbarV_UnLogIn from "../../../etc/Navbar/navbar_UnLogIn/navbar_UnLogIn";
import NavbarVLogged from "../../../etc/Navbar/navbar_common/navbar_common";
import { TeammateInterface } from "../../../interfaces/Iteammate";
import { TeamInterface } from "../../../interfaces/Iteam";
import {
  GetAllTeamFromUserID,
  GetTeammates,
} from "../../../services/http/teammate/teammate";
import { GetTeams } from "../../../services/http/team/team";
import ConditionalNavbar from "../../../etc/Navbar/ConditionalNavbar";

const CreateButtonPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [showpoppost, setshowpoppost] = useState(false);
  const handleClosepost = () => setshowpoppost(false);
  const [teammate, setTeammate] = useState<Partial<TeammateInterface>>({});

  const [teamuser, setTeamuser] = useState<TeammateInterface[]>([]);
  const [teams, setTeams] = useState<TeamInterface[]>([]);

  const [fetch, setfetch] = useState(false);

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage
    ? parseInt(userIdFromLocalStorage, 10)
    : undefined;

  const fetchData = async () => {
    const data1 = await GetTeammates();
    const data2 = await GetAllTeamFromUserID(Number(userID));
    const data3 = await GetTeams();
    setTeammate(data1);
    setTeamuser(data2);
    setTeams(data3);
    console.log(teamuser);
  };

  const handleInputChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof CreateButtonPage;

    const { value } = event.target;

    setTeammate({ ...teammate, [id]: value });

    console.log(value);
  };

  const teamToLocal = (id: Number) => {
    console.log(id);
    localStorage.setItem("TeamID", id.toString());
    navigate(`/team`);
  };

  useEffect(() => {
    setfetch(false);
    fetchData();
  }, [fetch]);

  const open = true; // Replace with the actual condition or value

  if (!open) return null;
  return (
    <div className="create-button-page">
      <style>
        @import
        url('https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@500&family=PT+Sans&display=swap');
      </style>
      <ConditionalNavbar />
      <div className="create-all-con">
        <div className="create-button-main">
          <CreateTeamPage open={showpoppost} onClose={handleClosepost} />

          <div className="team-butt-drop">
            <button
              className="create-next-button"
              onClick={() => setshowpoppost(true)}
            >
              create
            </button>

            <select
              id="TeamID"
              className="dropdown-team"
              value={teammate.TeamID}
              onChange={handleInputChange}
            >
              {teamuser.map((item: TeammateInterface) => (
                <option key={item.ID} value={item.ID}>
                  {item.Team?.TeamName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CreateButtonPage;
