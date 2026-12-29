import React, { useState, useEffect } from "react";
import { useNavigate, Link, useParams } from "react-router-dom"; // Use useNavigate instead of useHistory
import { Form, Input, Button, message, Divider } from "antd";
import "./Profile.css";
import { UserInterface } from "../../interfaces/Iuser";

import { GetUserByHash, GetUserById, GetUsers, UpdateUser, UpdateProfile, DeleteUserByID, } from "../../services/http/user/user";
import ConditionalNavbar from "../../etc/Navbar/ConditionalNavbar"
import Modal from "antd/es/modal/Modal";
import { GetTier } from "../../services/http/tier/tier";
import { TierInterface } from "../../interfaces/Itier";
import GoBackForwardBtn from "../../etc/goBackForwardBtn/goBackForwardBtn";
import { DeleteAllTeammateByTeamID, DeleteAllTeammateByUserID, DeleteSelectedTeammate } from "../../services/http/teammate/teammate";

const ProfilePage = () => {
  const navigate = useNavigate();
  const [tiers, setTiers] = useState<TierInterface[]>([]);
  const [users, setUsers] = useState<UserInterface[]>([]);
  const [newData, setNewData] = React.useState<Partial<UserInterface>>({});
  const [profilePic, setProfilePic] = React.useState<Partial<UserInterface>>({});
  const [picture, setPicture] = useState("");

  const [fetch, setfetch] = useState(false);

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage
  ? parseInt(userIdFromLocalStorage, 10)
  : undefined;

  const filteredUser = users.find(
    (users) => users.ID === Number(userID) //อาจเปลี่ยนเป็น userID จาก Local
  );

  const fetchData = async () => {
    const data = await GetUsers();
    const data2 = await GetUserById(Number(userID));
    const data3 = await GetTier();
    setUsers(data);
    setNewData(data2);
    setTiers(data3);
  };

  const handleCancel = async () => {
    const data = await GetUsers();
    const data2 = await GetUserById(Number(userID));
    setUsers(data);
    setNewData(data2);
    setPicture("");
  };

  const getUser = async () => {
    let res = await GetUsers();
    if (res) {
      setUsers(res);
    }
  };

  const getUserByID = async () => {
    let res = await GetUserById(Number(userID));
    if (res) {
      setProfilePic(res);
      console.log(res)
    }
  };

  useEffect(() => {
    setfetch(false)
    fetchData();
    getUserByID();

  }, [fetch]);

  const uploadImage = async (e: any) => {
    const file = e.target.files[0];
    const base64 = await convertBase64(file);
    setPicture(base64);
    // console.log("Base64" + base64)
    
  };

  const convertBase64 = (file: File) => {
    return new Promise<string>((resolve, reject) => {
      const fileReader = new FileReader();
      fileReader.readAsDataURL(file);

      fileReader.onload = () => {
        resolve(fileReader.result as string);
      };

      fileReader.onerror = (error) => {
        reject(error);
      };
    });
  };

  async function save() {
    let data = {
      ID: Number(userID),
      ProfilePic: picture,
      FullName: newData.FullName,
      UserName: newData.UserName,
      Bio: newData.Bio,
      Email: newData.Email,
      PhoneNumber: newData.PhoneNumber,
    };

    let res = await UpdateProfile(data);

    if (res.status) {
      message.success("บันทึกข้อมูลสำเร็จ");
      fetchData();
      setPicture(res.message.ProfilePic)
    } else {
      message.error(res.message);
      fetchData();
    }
  }

  async function deleteuser() {
    const id = userID
    let res = await DeleteUserByID(userID);
    if (res.status) {
      message.success("ลบบัญชีสำเร็จ");
      console.log(res.status)
      let res2 = await DeleteAllTeammateByUserID(id);
      if (res2.status) {
        navigate(`/register`)
      }
      fetchData();
    } else {
      message.error(res.message);
      fetchData();
    }
  }

  const handleInputChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof ProfilePage;

    const { value } = event.target;

    setNewData({ ...newData, [id]: value });
  };

  const fullName_split = profilePic.FullName?.split(" ")
  const firstName = fullName_split?.at(0)
  const lastName = fullName_split?.at(1)

  return (
    <div className="profile">
      <style>
        @import
        url('https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@500&family=PT+Sans&display=swap');
      </style>
      <ConditionalNavbar />
      <GoBackForwardBtn/>
      <div className="profile-header-container">
        <div className="personal-info">
          <h1>Personal Information</h1>
        </div>
        <div className="profile-info-box ">
          <label
            htmlFor="file"
            className="profile-pic"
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
            {newData.ProfilePic === "" ? (
              <div className="no-pic ">
                {firstName!.charAt(0) + lastName!.charAt(0)}
              </div>
            ) : (
              <img src={newData.ProfilePic} className="user-profile" />
            )}
          </label>
          <div className="profile-name">
            <h2>{filteredUser?.FullName}</h2>
            <p>@{filteredUser?.UserName}</p>
          </div>
          <div className="profile-tier">
            <h2 onClick={() => {navigate(`/payment`);}} style={newData.Tier?.TierName == "Pro" ? {boxShadow:"0px 0px 10px 1px #c78f", fontWeight: "bolder", backgroundImage: "linear-gradient(to bottom, gold ,#c78f)", color:"white"}:{backgroundColor:"#384148"}}>{newData.Tier?.TierName}</h2>
          </div>
        </div>
        <div className="upload-input ">
          <input
            id="file"
            type="file"
            name="ProfilePic"
            onChange={(e) => {
              uploadImage(e);
            }}
            hidden
          />
        </div>
      </div>

      <div className="manage-box">
        <div className="main-box">
          <div className="about-box">
            <h2>About</h2>
            <div className="about-detail">
              <h4>Full Name</h4>
              <input
                id="FullName"
                className="username-input"
                value={newData?.FullName}
                onChange={handleInputChange}
              />
              <h4>Username</h4>
              <input
                id="UserName"
                className="username-input"
                value={newData?.UserName}
                onChange={handleInputChange}
              />
              <h4>Bio</h4>
              <textarea
                id="Bio"
                className="bio-input"
                value={newData?.Bio}
                onChange={handleInputChange}
              />
            </div>
          </div>
          <div className="contact-box">
            <h2>Contact</h2>
            <div className="contact-detail">
              <h4>Email</h4>
              <input
                id="Email"
                className="username-input"
                value={newData?.Email}
                onChange={handleInputChange}
              />
              <h4>Contact Number</h4>
              <input
                id="PhoneNumber"
                className="username-input"
                value={newData?.PhoneNumber}
                onChange={handleInputChange}
              />
            </div>
          </div>
          <div className="profile-button-container">
            <button className="profile-save-button" onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_Save"
                              ) as HTMLFormElement
                            ).showModal();
                          }
                        }}>
              Save
            </button>
            <button className="profile-cancel-button" onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_Cancel"
                              ) as HTMLFormElement
                            ).showModal();
                          }
                        }}>
              Cancel
            </button>
          </div>
        </div>
      </div>
      <div className="profile-delete-user">
        <p className="profile-delete-user-text" onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_DeleteUser"
                              ) as HTMLFormElement
                            ).showModal();
                          }
                        }}>Delete Account</p>
      </div>
      {/* <Modal
        title="Confirm ?"
        centered
        open={openModal}
        onOk={save}
        onCancel={handleModalCancel}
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
      <dialog id="my_modal_Save" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            ยืนยันการเปลี่ยนแปลง
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการยืนยันการเปลี่ยนแปลงหรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={save}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
      <dialog id="my_modal_Cancel" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            ยกเลิกการเปลี่ยนแปลง
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการยกเลิกการเปลี่ยนแปลงหรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={handleCancel}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
      <dialog id="my_modal_DeleteUser" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            คุณต้องการลบข้อมูลหรือไม่ ?
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการลบบัญชีหรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={deleteuser}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
};

export default ProfilePage;
