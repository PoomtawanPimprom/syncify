import React, { useState, useEffect } from "react";
import { useNavigate, Link, useParams } from "react-router-dom"; // Use useNavigate instead of useHistory
import { Form, Input, Button, message, Divider } from "antd";
import "./CreateTeam.css";
import { UserInterface } from "../../../interfaces/Iuser";
import { TeamInterface } from "../../../interfaces/Iteam";
import { TeammateInterface } from "../../../interfaces/Iteammate";
import { TeamStatusInterface } from "../../../interfaces/Iteamstatus";

import {

  GetUserById,
  GetUsers,
} from "../../../services/http/user/user";
import {
  CreateTeam,
} from "../../../services/http/team/team";
import { GetTeamStatuses } from "../../../services/http/teamStatus/teamStatus";
import {
  CreateLeader,
  CreateTeammate,
  GetTeammates,
} from "../../../services/http/teammate/teammate";


const CreateTeamPage = ({
  open,
  onClose,
}: {
  open: React.ReactNode;
  onClose: React.MouseEventHandler<HTMLAnchorElement>;
}) => {
  const { id } = useParams(); //UserID
  const navigate = useNavigate();
  const [team, setTeam] = useState<Partial<TeamInterface>>({});
  // const [teams, setTeams] = useState<TeamInterface[]>([]);
  const [forteamid, setForteamid] = useState<number>();
  const [user, setUser] = useState<Partial<UserInterface>>({});
  const [users, setUsers] = useState<UserInterface[]>([]);
  const [teammates, setTeammates] = useState<TeammateInterface[]>([]);
  const [invitevalue, setInvitevalue] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [selectIndex, setSelectIndex] = useState(0);
  const [page, setPage] = useState<"first" | "second">("first");
  const [teamstatus, setTeamStatus] = React.useState<TeamStatusInterface[]>([]);


  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage
    ? parseInt(userIdFromLocalStorage, 10)
    : undefined;

  const handleInputChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof CreateTeamPage;

    const { value } = event.target;

    setTeam({ ...team, [id]: value });

    console.log(team);
  };

  const [fetch, setfetch] = useState(false);

  const fetchData = async () => {
    const users = await GetUsers();
    // const teams = await GetTeams();
    const teammates = await GetTeammates();
    const user = await GetUserById(Number(userID));
    const teamstatuses = await GetTeamStatuses();
    setUsers(users);
    // setTeams(teams);
    setTeammates(teammates);
    setUser(user);
    setTeamStatus(teamstatuses)
  };

  useEffect(() => {
    setfetch(false);
    fetchData();
  }, [fetch]);

  async function createteam() {
    const filteredTeammate = teammates.filter((t) => t.UserID === userID && t.RoleID === 1 && t.User!.TierID === 1);
    if (filteredTeammate.length >= 3) {
      message.error("Tier Common สร้างได้เพียง 3 ทีม");
      return
    }

    let teamData = {
      TeamName: team.TeamName,
      Description: team.Description,
      TeamStatusID: Number(team.TeamStatusID),
    };

    let res = await CreateTeam(teamData);
    if (res.status) {
      message.success("สร้างทีมสำเร็จ");
      setForteamid(res.message.ID)
      localStorage.setItem("TeamID", res.message.ID.toString())
      const teamid = localStorage.getItem("TeamID")
      let leaderdata = {
        UserID: userID,
        TeamID: Number(teamid),
        RoleID: 1,
      };
      let res2 = await CreateLeader(leaderdata);
      if (res2.status) {
        await fetchData();
        setPage("second");
      }
    } else {
      message.error(res.message);
    }
  }

  async function invitebyvalue(value: string) {
    const selectedUser = users.find(
      (user) => user.Email === value || user.UserName === value
    );
    const existingTeammate = teammates.find(
      (t) => t.UserID === selectedUser?.ID && t.TeamID === forteamid
    );

    if (existingTeammate) {
      message.error("ผู้ใช้ " + selectedUser?.UserName + " อยู่ในทีมอยู่แล้ว");
      return;
    }

    if (selectedUser) {
      let teammateData = {
        UserID: selectedUser?.ID,
        TeamID: forteamid,
        RoleID: 2,
      };

      let res = await CreateTeammate(teammateData);
      if (res.status) {
        message.success("เชิญ " + selectedUser.UserName + " สำเร็จ");
        // let updatedTeamData = {
        //   ID: forteamid,
        //   NumberOfTeammate: (team?.NumberOfTeammate || 0) + 1,
        // };
        // await IncreaseNumberOfTeammate(updatedTeamData);
        await fetchData();
      } else {
        message.error(res.message);
      }
    } else {
      message.error("ไม่พบอีเมลหรือชื่อบัญชี  " + value);
    }
  }
  //-------------------เชิญเพื่อนร่วมทีม------------------------
  async function invite() {
    if (names.length < 0) {
      invitebyvalue(invitevalue);
    }
    else if (names.length === 0) {
      invitebyvalue(invitevalue);
    }
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      invitebyvalue(name);
      setNames([]);
    }
    navigate(`/team`)
  }

  const addName = (name: string) => {
    if (names.includes(name)) {
      return;
    }
    setNames([...names, name]);
    setInvitevalue("");
  };

  function handlePress(e: React.KeyboardEvent<HTMLInputElement>) {
    console.log(e.code);
    const filter_user = users
      .filter((u) =>
        u.UserName?.toLowerCase().includes(invitevalue.toLowerCase())
      )
      .slice(0, 6);

    if (e.code === "Enter") {
      const newName =
        filter_user.find((_, index) => index === selectIndex)?.UserName ||
        e.currentTarget.value;
      addName(newName);
    }
    const lastIndex = filter_user.length - 1;
    if (e.code === "ArrowDown") {
      setSelectIndex(selectIndex === lastIndex ? 0 : selectIndex + 1);
    }
    if (e.code === "ArrowUp") {
      setSelectIndex(selectIndex === 0 ? lastIndex : selectIndex - 1);
    }
    if (e.code === "Backspace") {
      if (!invitevalue) {
        setNames(names.slice(0, names.length - 1));
      }
    }
  }

  useEffect(() => {
    setSelectIndex(0);
  }, [invitevalue]);

  if (!open) return null;
  return (
    <div className="create-team">
      <style>
        @import
        url('https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@500&family=PT+Sans&display=swap');
      </style>

      {page === "first" ? (
        <>
          <div className="createteam-item">
              <div className="team-item">
                <div className="x text-white"><a onClick={onClose}>x</a></div>
                <div className="team-in-item">
                  <h1>Let's create your own Team</h1>
                  <p>
                    {/* Great things in the world of business don't come from one person.
                    They happen from teamwork. */}
                  </p>
                  <div className="teamname-container">
                    <h2 className="teamname">Team name</h2>
                    <input
                      id="TeamName"
                      className="teamname-inputbar1"
                      placeholder="Lasagna's Co."
                      value={team.TeamName}
                      onChange={handleInputChange}
                    />
                    <sub>This is the name of your team or organization.</sub>
                  </div>

                  <div className="teamdescription-container">
                    <h2>Team Description</h2>
                    <textarea
                      id="Description"
                      className="description-input"
                      placeholder="For Description"
                      value={team.Description}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="teamstatus-container">
                    <h2>Team Status</h2>
                    <select
                      id="TeamStatusID"
                      className="dropdown-teamstatus"
                      value={team.TeamStatusID}
                      onChange={handleInputChange}
                    >
                      <option value="">Choose Team Status</option>
                      {teamstatus.map((item: TeamStatusInterface) => (
                        <option key={item.ID} value={item.ID}>
                          {item.TeamStatus}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="continue-button"
                    onClick={() => {
                      createteam();
                    }}
                  >
                    Continue
                  </button>
                </div>
              </div>
          </div>
        </>
      ) : (
        <>
          <div className="inviteteam-item motion-rise">

              <div className="invite-item">
                <div className="x text-white"><a href="/team">x</a></div>
                <div className="invite-in-item">
                  <h1>Invite your Team</h1>
                  <p>
                    Team members can view and join all Workspace visible board and
                    create new boards in Workspace.
                  </p>

                  <h2>Team members</h2>

                  <div
                    className="teammate-inputbar2"
                    style={{ display: "flex", flexWrap: "wrap", gap: "0px" }}
                  >
                    {names.map((name, index) => (
                      <div key={index}>
                        <p>{name}</p>
                        <button
                          onClick={() => {
                            setNames(
                              names.filter(
                                (name_in_filter) => name_in_filter !== name
                              )
                            );
                          }}
                        >
                          X
                        </button>
                      </div>
                    ))}
                    <input
                      id="EmailOrUserName"
                      className="inputusername"
                      placeholder={
                        names.length > 0 ? "" : "e.g. garfield@gmail.com"
                      }
                      value={invitevalue}
                      onChange={(e) => {
                        setInvitevalue(e.target.value);
                      }}
                      onKeyDown={handlePress}
                    />
                  </div>

                  <div className="inputandtable">
                    <table>
                      {users
                        .filter((u) =>
                          u.UserName?.toLowerCase().includes(
                            invitevalue.toLowerCase()
                          )
                        )
                        .slice(0, 6)
                        .map((u, index) => {
                          if (invitevalue == "") {
                            return;
                          }
                          if (index === selectIndex) {
                            return (
                              <div className="maybe-thisguy">
                                <div className="listuser">
                                  <p onClick={() => addName(u.UserName!)}>
                                    {u.UserName} / {u.Email}
                                  </p>
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div
                              className="listuser"
                              style={{ color: "#9aa8b6" }}
                              onClick={() => addName(u.UserName!)}
                            >
                              {u.UserName} / {u.Email}
                            </div>
                          );
                        })}
                    </table>
                  </div>

                  <div className="sub-container">
                    <sub className="pro-tip">Pro Tip!</sub>

                    <sub className="pro-main">
                      Add teammate by email, or username
                    </sub>
                  </div>

                  {/* <li ><a className="invite-butt" onClick={invite} href="">เชิญเพื่อนร่วมงาน</a></li> */}
                  <button className="create-button" onClick={invite}>
                    Invite to Team
                  </button>

                  <div className="mid-text">
                    <a href="/team">
                      <u className="later-text">I'll do this later</u>
                    </a>
                  </div>
                </div>
              </div>
          </div>
        </>
      )}

      {/*------------------------------------------------------------------------------------------------- */}
    </div>
  );
};

export default CreateTeamPage;
