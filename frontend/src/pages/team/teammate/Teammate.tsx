import React, { useState, useEffect } from "react";
import { useNavigate, Link, useParams } from "react-router-dom"; // Use useNavigate instead of useHistory
import { Form, Input, Button, message, Divider } from "antd";
import "./Teammate.css";
import { UserInterface } from "../../../interfaces/Iuser";
import { TeamInterface } from "../../../interfaces/Iteam";
import { TeammateInterface } from "../../../interfaces/Iteammate";
import { TeamStatusInterface } from "../../../interfaces/Iteamstatus";

import {

  GetUsers,
} from "../../../services/http/user/user";
import {
  DeleteTeam,
  GetTeamByID,
  GetTeams,
  UpdateTeam,
  UpdateTeamName,
} from "../../../services/http/team/team";
import { GetTeamStatuses } from "../../../services/http/teamStatus/teamStatus";
import {
  CreateTeammate,
  DeleteAllTeammateByTeamID,
  DeleteSelectedTeammate,
  GetTeammates,
  GetUserFromTeamID,
} from "../../../services/http/teammate/teammate";
import NavbarVLogged from "../../../etc/Navbar/navbar_common/navbar_common";
import Modal from "antd/es/modal/Modal";
import GoBackForwardBtn from "../../../etc/goBackForwardBtn/goBackForwardBtn";
import ConditionalNavbar from "../../../etc/Navbar/ConditionalNavbar";

const TeammatePage = () => {
  const navigate = useNavigate();
  const [newData, setNewData] = React.useState<Partial<TeamInterface>>({});
  const [newTeammateData, setNewTeammateData] = useState<TeammateInterface[]>([]);
  const [team, setTeam] = useState<Partial<TeamInterface>>({});
  const [teamstatus, setTeamStatus] = useState<TeamStatusInterface[]>([]);
  const [users, setUsers] = useState<UserInterface[]>([]);
  const [teams, setTeams] = useState<TeamInterface[]>([]);
  const [teammates, setTeammates] = useState<TeammateInterface[]>([]);
  const [invitevalue, setInvitevalue] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [selectIndex, setSelectIndex] = useState(0);
  const [click, setClick] = useState(false);
  const [deleteTeamID, setDeleteTeamID] = useState<Number>();
  const [deleteTeammateID, setDeleteTeammateID] = useState<Number>();

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage
    ? parseInt(userIdFromLocalStorage, 10)
    : undefined;

  const teamIdFromLocalStorage = localStorage.getItem("TeamID");
  const teamID = teamIdFromLocalStorage
    ? parseInt(teamIdFromLocalStorage, 10)
    : undefined;
  // const filteredUser = users.find(
  //   (users) => users.ID === userID
  // );
  // const teamIdFromLocalStorage = localStorage.getItem("TeamID");
  // const teamID = teamIdFromLocalStorage
  // ? parseInt(teamIdFromLocalStorage, 10)
  // : undefined;
  const filteredTeam = teams.find((teams) => teams.ID === Number(teamID));

  const [fetch, setfetch] = useState(false);

  const fetchData = async () => {
    const teams = await GetTeams();
    const teammates = await GetTeammates();
    const teammate = await GetTeamByID(Number(teamID));
    const user = await GetUserFromTeamID(Number(teamID));
    const teamstatus = await GetTeamStatuses();
    const users = await GetUsers();

    setTeams(teams);
    setTeammates(teammates);
    setNewData(teammate);
    setNewTeammateData(user);
    setTeamStatus(teamstatus)
    setUsers(users)
  };

  const handleInputChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof TeammatePage;

    const { value } = event.target;

    setTeam({ ...team, [id]: value });
  };

  const handleTeamNameChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof TeammatePage;

    const { value } = event.target;

    setNewData({ ...newData, [id]: value });
  };


  // ------------------พักทีม----------------------
  async function inactive() {
    let data2 = {
      ID: Number(teamID),
      TeamStatusID: 2,
    };

    let res = await UpdateTeam(data2);
    if (res.status) {
      message.success("ทีมคุณเข้าสู่สถานะพัก");
      fetchData();
    } else {
      message.error(res.message);
    }
  }

  async function active() {
    let data3 = {
      ID: Number(teamID),
      TeamStatusID: 1,
    };

    let res = await UpdateTeam(data3);
    if (res.status) {
      message.success("ทีมคุณอยู่ในสถานะเปิดใช้งาน");
      fetchData();
    } else {
      message.error(res.message);
    }
  }
  //-------------------พักทีม------------------------
  async function invitebyvalue(value: string) {
    const selectedUser = users.find(
      (user) => user.Email === value || user.UserName === value
    );
    const existingTeammate = teammates.find(
      (t) => t.UserID === selectedUser?.ID && t.TeamID === Number(teamID)
    );

    if (existingTeammate) {
      message.error("ผู้ใช้ " + selectedUser?.UserName + " อยู่ในทีมอยู่แล้ว");
      return;
    }

    if (selectedUser) {
      let teammateData = {
        UserID: selectedUser?.ID,
        TeamID: Number(teamID),
        RoleID: 2,
      };

      let res = await CreateTeammate(teammateData);
      if (res.status) {
        message.success("เชิญ " + selectedUser?.UserName + " สำเร็จ");
        await fetchData();
      } else {
        message.error(res.message);
      }
    } else {
      message.error("ไม่พบอีเมลหรือชื่อบัญชี" + value);
    }
  }

  const handleDeleteTeam = async () => {
    let res = await DeleteTeam(teamID);
    console.log(res);
    if (res.status === true) {
        message.success("ลบทีมสำเร็จ");
        navigate(`/dashboard`);
        await DeleteAllTeammateByTeamID(teamID);
    } else {
      message.error("ลบทีมไม่สำเร็จ");
    }
  };

  const handleDeleteTeammate = async () => {
    const filteredTeammate = newTeammateData.find((t) => t.ID === deleteTeammateID);
    const filteredTeam = teams.find((t) => t.ID === teamID);
    let res = await DeleteSelectedTeammate(deleteTeammateID);
    console.log(res);
    if (res.status) {
      message.success("ลบสมาชิก " + filteredTeammate!.User!.UserName + " สำเร็จ");
      fetchData();
    } else {
      message.error("ลบไม่สำเร็จ");
    }
  };

  //-------------------เชิญเพื่อนร่วมทีม------------------------
  async function invite() {
    if (names.length === 0) {
      invitebyvalue(invitevalue);
    }
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      invitebyvalue(name);
      setNames([]);
    }
    fetchData();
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

  async function save() {
    let data = {
      ID: teamID,
      TeamName: newData.TeamName ?? "",
    };

    let res = await UpdateTeamName(data);

    if (res.status) {
      message.success("บันทึกข้อมูลสำเร็จ");
      fetchData();
      setClick(!click);
    } else {
      message.error(res.message);
    }
  }

  useEffect(() => {
    setfetch(false);
    fetchData();
    setSelectIndex(0);
  }, [invitevalue, fetch]);

  const currentRole = newTeammateData.find((tm) => tm.UserID === userID)?.Role
    ?.RoleName;

  return (
    <div className="team">
      <style>
        @import
        url('https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@500&family=PT+Sans&display=swap');
      </style>
      <ConditionalNavbar />
      <div className="teammate-main-item">
        <GoBackForwardBtn/>
        <div className="teammate-item">
          <div className="team-header">
            {!click && (
              <div className="teamname-box">
                <h1>{filteredTeam?.TeamName}</h1>
              </div>
            )}
            {click && (
              <input
                id="TeamName"
                className="teamname-input"
                value={newData?.TeamName}
                onChange={handleTeamNameChange}
                maxLength={15}
              />
            )}
            <div className="edit-teamname-button">
              {!click && <button disabled={currentRole=="Member"} onClick={() => setClick(!click)}>edit</button>}
              {click && (
                <>
                  <button onClick={() => save()}>confirm</button>
                  <button onClick={() => setClick(!click)}>cancel</button>
                </>
              )}
            </div>
          </div>
          <div className="member-text">
            <h1>Members</h1>
          </div>

          <div className="all-member">
            <div className="member-menu">
              <sub>Member of your Team</sub>
              <div className="choice">
                <h4 className="teammembers">Team members</h4>
                <h4>Team status</h4>
                {
                  <select
                    id="TeamStatusID"
                    className="dropdown-teamstatus"
                    value={newData.TeamStatusID}
                    onChange={(e) => {
                      handleInputChange(e);
                      if (e.target.value === "1") {
                        active(); // เรียกใช้ฟังก์ชัน active เมื่อ TeamStatusID เป็น 1
                      } else if (e.target.value === "2") {
                        inactive(); // เรียกใช้ฟังก์ชัน inactive เมื่อ TeamStatusID เป็น 2
                      }
                    }}
                    disabled={currentRole === "Member"}
                  >
                    {teamstatus.map((item: TeamStatusInterface) => (
                      <option key={item.ID} value={item.ID}>
                        {item.TeamStatus}
                      </option>
                    ))}
                  </select>
                }
                <button className="teammate-delete-team" disabled={currentRole==="Member"} onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_DeleteTeam"
                              ) as HTMLFormElement
                            ).showModal();
                            setDeleteTeamID(teamID);
                          }
                        }}>Delete This Team</button>
              </div>
            </div>

            <div className="member-main">
              <div className="membercount">
                <h1>Team members({newData.NumberOfTeammate})</h1>
                <p>
                  Team members can view and join all Workspace visible board and
                  create new boards in Workspace.
                </p>
              </div>

              <div className="invitemember">
                <h1>Invite members to join you</h1>
                <p>Pro Tip! Add teammate by email, or username.</p>

                <div className="inputandbutton">
                  <div className="input-table-box">
                    <div
                      className="teammate-inputbar3"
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
                        className="inputmail2"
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
                    <div className="inputandtable2">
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
                                <div className="maybe-thisguy2">
                                  <div className="listuser2">
                                    <p
                                      style={{
                                        color: "#9aa8b6",
                                        fontSize: "16px",
                                        margin: "0px",
                                      }}
                                      onClick={() => addName(u.UserName!)}
                                    >
                                      {u.UserName} / {u.Email}
                                    </p>
                                  </div>
                                </div>
                              );
                            }
                            return (
                              <div
                                className="listuser2"
                                style={{ color: "#9aa8b6" }}
                                onClick={() => addName(u.UserName!)}
                              >
                                {u.UserName} / {u.Email}
                              </div>
                            );
                          })}
                      </table>
                    </div>
                  </div>
                  <div className="invite-button2">
                    <button className="create-button2" onClick={invite}>
                      Invite
                    </button>
                  </div>
                </div>
              </div>

              <div className="list-member">
                {newTeammateData.map((teammate, index) => {
                  // if (teammate.User?.ID === userID) {
                  //   if (teammate.Role?.RoleName === "Admin")

                  const fullName_split = teammate.User?.FullName?.split(" ");
                  const firstName = fullName_split?.at(0);
                  const lastName = fullName_split?.at(1);

                  const currentTeammate = teammate.UserID;
                  console.log(currentRole);
                  return (
                    <div className="user-box" key={index}>
                      <div className="teammate-profile-info-box ">
                        <label
                          className="teammate-profile-pic"
                          style={{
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
                          {teammate.User?.ProfilePic === "" ? (
                            <div className="teammate-no-pic ">
                              {firstName!.charAt(0) + lastName!.charAt(0)}
                            </div>
                          ) : (
                            <img
                              src={teammate.User?.ProfilePic}
                              className="teammate-user-profile"
                            />
                          )}
                        </label>
                        <div className="teammate-profile-name">
                          <h2>{teammate.User?.FullName}</h2>
                          <p>@{teammate.User?.UserName}</p>
                        </div>
                      </div>
                      <div className="button-box">
                        <p>{teammate.Role?.RoleName}</p>
                        <button
                          disabled={
                            currentRole === "Admin"
                              ? currentTeammate === userID
                              : currentTeammate !== userID
                          }
                          onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_DeleteTeammate"
                              ) as HTMLFormElement
                            ).showModal();
                            setDeleteTeammateID(teammate.ID!);
                          }
                        }}
                        >
                          {currentTeammate === userID ? "X Leave" : "X Remove"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      <dialog id="my_modal_DeleteTeammate" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            ลบสมาชิกทีม
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการลบสมาชิกคนนี้ใช่หรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={handleDeleteTeammate}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
      {/* <Modal
        title="Delete"
        centered
        open={openModal}
        onOk={handleDeleteTeammate}
        onCancel={handleCancel}
        confirmLoading={confirmLoading}
        footer={(_, { OkBtn, CancelBtn }) => (
          <>
            <CancelBtn />
            <OkBtn />
          </>
        )}
      >
        {modalText}
      </Modal> */}
      <dialog id="my_modal_DeleteTeam" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            ลบทีม
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการลบทีมนี้ใช่หรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={handleDeleteTeam}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
      {/* <Modal
        title="Delete"
        centered
        open={openTeamModal}
        onOk={handleDeleteTeam}
        onCancel={handleCancel}
        confirmLoading={confirmLoading}
        footer={(_, { OkBtn, CancelBtn }) => (
          <>
            <CancelBtn />
            <OkBtn />
          </>
        )}
      >
        {modalText}
      </Modal> */}
      {/*------------------------------------------------------------------------------------------------- */}
    </div>
  );
};

export default TeammatePage;
