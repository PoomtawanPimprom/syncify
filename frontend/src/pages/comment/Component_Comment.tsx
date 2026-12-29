import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

//interface
import { UserInterface } from "../../interfaces/Iuser";
import { CommentInterface } from "../../interfaces/Icomment";
import { CardInterface } from "../../interfaces/Icard";

//methods
import { GetUserById } from "../../services/http/user/user";
import {
  CreateComment,
  DeleteCommentByCommentID,
  GetCommentByCardID,
  UpdateComment,
} from "../../services/http/comment/comment";
//antd
import { Card, Form, Layout, message } from "antd";

export default function Comment_Component() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInterface>();
  const [messageApi, contextHolder] = message.useMessage();
  const [comment, setComment] = useState<CommentInterface[]>([]);
  //modal
  const [openModal, setOpenModal] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [modalText, setModalText] = useState<String>();
  //userSelect
  const [deleteCommentID, setDeleteCommentID] = useState<CommentInterface>();
  const [EditCommentID, setEditCommentID] = useState<CommentInterface>();

  const [newData, setNewData] = React.useState<Partial<CommentInterface>>({});
  //input
  const [input, setInput] = useState({
    CommentText: "",
    EditDatetime: "",
    //fk
    UserID: 0,
    CardID: 0,
  });
  //modal
  const showModal = (val: Number | undefined) => {
    setModalText(`คุณต้องการลบข้อมูลหรือไม่ ?`);

    console.log(deleteCommentID);
    setOpenModal(true);
  };

  //get ค่า
  const getCommentByCardID = async (cardID: number) => {
    let res = await GetCommentByCardID(cardID);
    if (res) {
      setComment(res);
    }
  };
  const getUserById = async (id: number) => {
    let res = await GetUserById(id);
    if (res) {
      setUser(res);
    }
  };

  //handle
  const handleInput = (e: any) => {
    const { name, value } = e.target;
    setInput({ ...input, [e.target.name]: value });
  };
  const handleSubmit = async (values: CommentInterface) => {
    console.log("input:", input);
    const CardID = localStorage.getItem("cardIDForMenu");
    const UserID = localStorage.getItem("userId");
    values.EditDatetime = new Date(input.EditDatetime);
    values.CommentText = input.CommentText;
    //fk
    values.UserID = Number(UserID);
    values.CardID = Number(CardID);
    console.log("values:", values);
    let res = await CreateComment(values);
    if (res.status) {
      messageApi.open({
        type: "success",
        content: "บันทึกข้อมูลสำเร็จ",
      });
      window.location.reload();
      setTimeout(function () {}, 2000);
    } else {
      messageApi.open({
        type: "error",
        content: res.message,
      });
    }
  };
  const handleDelete = async () => {
    let res = await DeleteCommentByCommentID(deleteCommentID?.ID);
    console.log(res);
    if (!res.status) {
      setOpenModal(false);
      messageApi.open({
        type: "success",
        content: "ลบข้อมูลสำเร็จ",
      });
      window.location.reload();
      setTimeout(function () {}, 2000);
    } else {
      setOpenModal(false);
      messageApi.open({
        type: "error",
        content: "เกิดข้อผิดพลาด !",
      });
    }
    setConfirmLoading(false);
  };

  async function EditComment() {
    let data = {
      ID: EditCommentID?.ID,
      CommentText: newData.CommentText ?? "",
      EditDatetime: new Date(),
      //fk
      UserID: EditCommentID?.UserID,
      CardID: EditCommentID?.CardID,
    };

    let res = await UpdateComment(data);
    if (res.status) {
      messageApi.open({
        type: "success",
        content: "แก้ไขข้อมูลสำเร็จ",
      });
      window.location.reload();
      setTimeout(function () {}, 2000);
    } else {
      messageApi.open({
        type: "error",
        content: res.message,
      });
    }
  }
  const handleInputChange = (
    event: React.ChangeEvent<{ id?: string; value: any }>
  ) => {
    const id = event.target.id as keyof typeof Comment;
    const { value } = event.target;
    setNewData((prevData) => ({ ...prevData, [id]: value }));
  };

  //useEffect
  useEffect(() => {
    const userID = localStorage.getItem("userId");
    const cardID = localStorage.getItem("cardIDForMenu");
    getUserById(Number(userID));
    getCommentByCardID(Number(cardID));
  }, []);

  const fullName_split = user?.FullName?.split(" ");
  const firstName = fullName_split?.at(0);
  const lastName = fullName_split?.at(1);
  return (
    <>
      {contextHolder}
      <div className="Comment-content flex flex-col max-h-96 h-full w-full justify-center items-center p-4">
        {/* input Comment */}
        <div className="flex flex-col  h-full w-full border-2 border-[#384148] bg-[#1d2125] rounded-md justify-center overflow-hidden">
          <div className="inputForm-Comment flex flex-col w-full h-2/3  p-3 rounded-t-md ">
            <div className="InputArea-Comment flex flex-col w-full h-full bg-[#22272b]  border-2 border-[#384148] p-2 justify-center rounded-lg">
              <Form className="" onFinish={handleSubmit}>
                <div className="formInput-Comment flex flex-col p-2  ">
                  <div className="flex flex-col ">
                    <h2 className="card-title font-bold text-white mb-1">
                      เขียนแสดงความคิดเห็น
                    </h2>
                    <div className="flex mb-2 space-x-2 justify-start items-center">
                      <div className="flex w-12 rounded-full justify-center items-center">
                        <label
                          htmlFor=""
                          className="flex rounded-full comment-profile-pic w-10 h-10 justify-center items-center text-center"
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
                          {user?.ProfilePic === "" ? (
                            <div className="comment-no-pic text-white">
                              {firstName!.charAt(0) + lastName!.charAt(0)}
                            </div>
                          ) : (
                            <img
                              src={user?.ProfilePic}
                              className="user-profile"
                            />
                          )}
                        </label>
                      </div>

                      <input
                        className="p-2 text-white border-2 border-[#384148]  bg-[#22272b] rounded-lg w-4/5"
                        name="CommentText"
                        placeholder="แสดงความคิดเห็น..."
                        onChange={handleInput}
                      ></input>
                    </div>
                    <div className="card-actions justify-end">
                      <button
                        className="btn btn-sm hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:border-transparent hover:text-white"
                        type="submit"
                      >
                        บันทึก
                      </button>
                    </div>
                  </div>
                </div>
              </Form>
            </div>
          </div>
          {/* show comment*/}
          <div className="ShowComment-Comment relative flex flex-col w-full h-2/3  p-3 rounded-b-md overflow-scroll">
            <div className="ShowArea-Comment flex flex-col w-full h-full p-2 " >
              {comment.map((Comment) => {
                  const fullName_split = Comment.User?.FullName?.split(" ");
                  const firstName = fullName_split?.at(0);
                  const lastName = fullName_split?.at(1);
                return(
                <>
                  <div className="Comment-Box flex flex-col w-full">
                    <div className="flex flex-row text-[#bfcbdb] border-2 border-[#384148] bg-[#22272b] rounded-lg  p-2 mb-1">
                      <div className="flex flex-row w-4/6">
                        <div className="flex w-2/12">
                          <div className="flex w-full rounded-full justify-center items-center">
                            <label
                              htmlFor=""
                              className="flex rounded-full comment-profile-pic w-10 h-10 justify-center items-center text-center"
                              style={{
                                backgroundColor:
                                  "#" +
                                  firstName
                                    ?.charCodeAt(0)
                                    .toString(16)
                                    .charAt(1) +
                                  firstName
                                    ?.charCodeAt(1)
                                    .toString(16)
                                    .charAt(1) +
                                  firstName  
                                    ?.charCodeAt(2)
                                    .toString(16)
                                    .charAt(1) +
                                  lastName
                                    ?.charCodeAt(0)
                                    .toString(16)
                                    .charAt(1) +
                                  lastName
                                    ?.charCodeAt(1)
                                    .toString(16)
                                    .charAt(1) +
                                  lastName
                                    ?.charCodeAt(2)
                                    .toString(16)
                                    .charAt(1),
                              }}
                            >
                              {Comment?.User?.ProfilePic === "" ? (
                                <div className="comment-no-pic text-white text-sm">
                                  {firstName!.charAt(0) + lastName!.charAt(0)}
                                </div>
                              ) : (
                                <img
                                  src={Comment.User?.ProfilePic}
                                  className="user-profile"
                                />
                              )}
                            </label>
                          </div>
                        </div>
                        <div className="w-8/12 ">
                          <p className="text-xl font-bold">
                            {Comment.User?.UserName}
                          </p>
                          <div className="contect-test text-base">
                            {Comment.CommentText}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-1 w-2/6 justify-start item-center items-center mb-2">
                      <button
                        className={`underline inline-block rounded px-1 text-xs font-medium uppercase leading-normal ${
                          Comment.User?.ID !== user?.ID
                            ? "text-transparent "
                            : "text-slate-500 hover:text-primary-600"
                        } focus:text-primary-600 focus:outline-none focus:ring-0 active:text-primary-700`}
                        onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_EditComment"
                              ) as HTMLFormElement
                            ).showModal();
                            setEditCommentID(Comment);
                          }
                        }}
                        disabled={Comment.User?.ID !== user?.ID}
                      >
                        Edit
                      </button>
                      <button
                        className={`underline inline-block rounded px-1 text-xs font-medium uppercase leading-normal ${
                          Comment.User?.ID !== user?.ID
                            ? "text-transparent "
                            : "text-red-500 hover:text-primary-600"
                        } focus:text-primary-600 focus:outline-none focus:ring-0 active:text-primary-700`}
                        onClick={() => {
                          if (document) {
                            (
                              document.getElementById(
                                "my_modal_DeleteComment"
                              ) as HTMLFormElement
                            ).showModal();
                            setDeleteCommentID(Comment);
                          }
                        }}
                        disabled={Comment.User?.ID !== user?.ID}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </>
              )})}
            </div>
          </div>
        </div>
      </div>
      {/* modal */}
      {/* Edit-Comment modal */}
      <dialog id="my_modal_EditComment" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">แก้ไข Comment</h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <form method="dialog" className="flex w-full flex-col">
                <div className="flex w-full">
                  <textarea
                    id="CommentText"
                    className="textarea textarea-bordered textarea-xs w-full max-w-xs p-2 text-black text-base"
                    rows={5}
                    cols={40}
                    defaultValue={EditCommentID?.CommentText}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="flex justify-end mt-3">
                  <form method="dialog" className="flex space-x-3">
                    <button className="btn btn-sm">Close</button>
                    <button className="btn btn-sm" onClick={EditComment}>
                      OK
                    </button>
                  </form>
                </div>
              </form>
            </div>
          </div>
        </div>
      </dialog>
      {/* Delete-Comment modal */}
      <dialog id="my_modal_DeleteComment" className="modal">
        <div className="modal-box ">
          <h3 className="font-bold text-lg text-black">
            คุณต้องการลบข้อมูลหรือไม่ ?
          </h3>
          <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex text-black">
                <div>
                  คุณต้องการลบข้อความ "{deleteCommentID?.CommentText}" หรือไม่
                </div>
              </div>
              <div className="flex justify-end">
                <form method="dialog" className="flex space-x-3">
                  <button className="btn btn-sm">Close</button>
                  <button className="btn btn-sm" onClick={handleDelete}>
                    OK
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
