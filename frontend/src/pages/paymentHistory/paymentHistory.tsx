import React, { ChangeEvent, createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

//interface
import { UserInterface } from "../../interfaces/Iuser";
import { PaymentInterface } from "../../interfaces/Ipayment";
import { BankInterface } from "../../interfaces/Ibank";
//methods
import {
  DeletePaymentByID,
  GetPaymentByUserID,
} from "../../services/http/payment/payment";

//components
import ConditionalNavbar from "../../etc/Navbar/ConditionalNavbar";

//ant
import { Layout, message } from "antd";
import Modal from "antd/es/modal/Modal";
import { GetUserById } from "../../services/http/user/user";

import dayjs from "dayjs";
import GoBackForwardBtn from "../../etc/goBackForwardBtn/goBackForwardBtn";
import { stagger } from "../../motion";

const { Content } = Layout;

function PaymentHistory() {
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const [user, setUser] = useState<UserInterface>();
  const [Payment, setPayment] = useState<PaymentInterface[]>([]);
  //modal
  const [openModal, setOpenModal] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [modalText, setModalText] = useState<String>();

  //userSelect
  const [deletePaymentID, setDeletePaymentID] = useState<PaymentInterface>();

  //modal

  //handle
  const handleDelete = async () => {
    let res = await DeletePaymentByID(deletePaymentID?.ID);
    console.log(res);
    if (res.status) {
      setOpenModal(false);
      messageApi.open({
        type: "success",
        content: "ลบข้อมูลสำเร็จ",
      });
      setTimeout(function () {
        window.location.reload();
      }, 2000);
    } else {
      setOpenModal(false);
      messageApi.open({
        type: "error",
        content: "เกิดข้อผิดพลาด !",
      });
    }
    setConfirmLoading(false);
  };

  const handleEdit = async (id: number | undefined) => {
    navigate(`/paymentHistory/edit/${id}`);
  };

  //get ค่า
  const getPaymentByUserID = async (userID: number) => {
    let res = await GetPaymentByUserID(userID);
    if (res) {
      setPayment(res);
      console.log(res);
    }
  };
  const getUserById = async (id: number) => {
    let res = await GetUserById(id);
    if (res) {
      setUser(res);
    }
  };
  useEffect(() => {
    const userID = localStorage.getItem("userId");
    getUserById(Number(userID));
    getPaymentByUserID(Number(userID));
  }, []);

  return (
    <>
      {contextHolder}
      <Layout style={{ height: "100%", width: "100%" }}>
        <div style={{ height: "60px", width: "100%" }}>
          <ConditionalNavbar />
        </div>

        <Content
          style={{
            padding: "0px 0px 0px 0px",
            height: "100vh",
            width: "100%",
            position: "relative",
            justifyContent: "center",
            backgroundColor: "#1d2125",
          }}
        >
          <div className="content_paymentHistory  w-full h-full">
            <div className="content-in_content_paymentHistory h-full flex justify-center items-center p-5">
              <div className="flex w-full h-full mt-2 rounded-md items-top justify-center    bg-[#fff]">
                <div className="w-full">
                  {/* table */}
                  <table
                    cellSpacing={0}
                    className="table flex rounded-md  bg-[#fff]"
                  >
                    <thead>
                      <tr>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          ลำดับ
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          PaymentDate
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          TotalPrice
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          Note
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          MoneySlip
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          ชำระด้วยธนาคาร
                        </th>
                        <th className="text-center text-lg text-slate-900 font-bold">
                          จัดการ
                        </th>
                      </tr>
                    </thead>
                    <hr></hr>
                    <tbody className="">
                      {Payment.map((data, index) => (
                        <tr key={index} style={stagger(index)} className="motion-rise hover:bg-[#9aa8b6]">
                          <td className="text-center">{index + 1}</td>
                          <td className="text-center">
                            {dayjs(data.PaymentDate).format(
                              "dddd, MMMM D, YYYY h:mm A"
                            )}
                          </td>
                          <td className="text-center">{data.TotalPrice}</td>
                          <td className="text-center">{data.Note}</td>
                          <td className="flex justify-center ">
                            <img
                              className="w-24 h-24 rounded-lg"
                              src={data.MoneySlip}
                              alt=""
                            />
                          </td>
                          <td className="text-center">{data.Bank?.BankName}</td>

                          <td className="">
                            <div className="flex space-x-1 justify-center">
                              <button
                                className="btn btn-outline btn-warning btn-sm"
                                onClick={() => handleEdit(data.ID)}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-outline btn-error btn-sm"
                                onClick={() => {
                                  if (document) {
                                    (
                                      document.getElementById(
                                        "my_modal_DeletePayment"
                                      ) as HTMLFormElement
                                    ).showModal();
                                    setDeletePaymentID(data);
                                  }
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          {/* modal */}
          {/* Edit-PaymentHis modal */}
          <dialog id="my_modal_DeletePayment" className="modal">
            <div className="modal-box ">
              <h3 className="font-bold text-lg">
                คุณต้องการลบข้อความนี้หรือไม่
              </h3>
              <div className="modal-action flex flex-col mt-3">
            <div className="flex flex-col w-full ">
              <div className="flex ">
                <div >คุณต้องการลบข้อความหรือไม่</div>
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

         
        </Content>
      </Layout>
    </>
  );
}
export default PaymentHistory;
