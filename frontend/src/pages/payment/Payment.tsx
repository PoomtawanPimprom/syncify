import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./payment.css";
//interface
import { TierInterface } from "../../interfaces/Itier";
import { UserInterface } from "../../interfaces/Iuser";
import { PaymentInterface } from "../../interfaces/Ipayment";
import { BankInterface } from "../../interfaces/Ibank";
//methods
import { GetUserById } from "../../services/http/user/user";
import { GetTier } from "../../services/http/tier/tier";
import { GetBank } from "../../services/http/bank/bank";
import { CreatePayment } from "../../services/http/payment/payment";
import { GetAllpaymentStatus } from "../../services/http/paymentStatus/paymentStatus";
import { PaymentStatusInterface } from "../../interfaces/IpaymentStatus";

//ant
import { Card, Form, Layout, message } from "antd";
import Modal from "antd/es/modal/Modal";

//image
import QRcode from "../../etc/image/QR_code.jpg";

//component
import ConditionalNavbar from "../../etc/Navbar/ConditionalNavbar";
import GoBackForwardBtn from "../../etc/goBackForwardBtn/goBackForwardBtn";
import {MinusOutlined} from '@ant-design/icons';

function Payment() {
  const navigate = useNavigate();
  const [moneySlip, setMoneySlip] = useState("");
  const [tier, setTier] = useState<TierInterface[]>([]);
  const [user, setUser] = useState<UserInterface>();

  const [messageApi, contextHolder] = message.useMessage();
  const [Bank, setBank] = useState<BankInterface[]>([]);
  const [PaymentStatus, setPaymentStatus] = useState<PaymentStatusInterface[]>(
    []
  );

  const [userSelectTier, setUserSelectTier] = useState<TierInterface[]>([]);
  const [userSelectPaymentType, setUserSelectPaymentType] = useState<
    BankInterface[]
  >([]);
  //modal
  const [openModal, setOpenModal] = useState(false);
  //input
  const [input, setInput] = useState({
    PaymentDate: "",
    TotalPrice: 0,
    Note: "",
    MoneySlip: "",
    //fk
    UserID: 0,
    PaymentStatusID: 0,
    BankID: 0,
  });

  //get ค่า
  const getTier = async () => {
    let res = await GetTier();
    if (res) {
      console.log(res)
      setTier(res);
    }
  };
  const getBank = async () => {
    let res = await GetBank();
    if (res) {
      setBank(res);
    }
  };
  const getPaymentStatus = async () => {
    let res = await GetAllpaymentStatus();
    if (res) {
      setPaymentStatus(res);
    }
  };

  const getUserById = async (id: number) => {
    let res = await GetUserById(id);
    if (res) {
      setUser(res);
    }
  };

  //handle
  const handleClickSelectTier = (selectedTier: TierInterface) => {
    setUserSelectTier([selectedTier]);
    console.log(userSelectTier);
    setOpenModal(true);
  };

  const handleClickSelectPaymentType = (selectedPaymentType: BankInterface) => {
    setUserSelectPaymentType([selectedPaymentType]);
    console.log(userSelectPaymentType);
    setOpenModal(true);
  };

  const handleInput = (e: any) => {
    const { name, value } = e.target;
    if (name === "BankID") {
      setInput({
        ...input,
        [name]: parseInt(value, 10),
        //แปลงเป็นจำนวนเต็ม กำหนดเชขฐาน
      });
    } else {
      setInput({
        ...input,
        [name]: value,
      });
    }
    //   //setInput({ ...input, [e.target.name]: value });
  };

  const handleSubmit = async (values: PaymentInterface) => {
    console.log("input:", input);
    const userID = localStorage.getItem("userId");
    values.PaymentDate = new Date(input.PaymentDate);
    values.TotalPrice = Number(userSelectTier[0].Price);
    values.Note = input.Note;
    values.MoneySlip = moneySlip;
    //fk
    values.UserID = user?.ID;
    values.PaymentStatusID = Object(PaymentStatus[0]).ID;
    values.BankID = input.BankID;
    console.log("values:", values);
    let res = await CreatePayment(values);
    if (res.status) {
      messageApi.open({
        type: "success",
        content: "บันทึกข้อมูลสำเร็จ",
      });
      setTimeout(function () {
        navigate("/paymentHistory");
      }, 1000);
    } else {
      messageApi.open({
        type: "error",
        content: res.message,
      });
    }
  };

  //modal
  const handleCancel = () => {
    setUserSelectTier([]);
    setUserSelectPaymentType([]);
    setInput({
      PaymentDate: "",
      TotalPrice: 0,
      Note: "",
      MoneySlip: "",
      //fk
      UserID: 0,
      PaymentStatusID: 0,
      BankID: 0,
    });
    setMoneySlip("");
    setOpenModal(false);
  };

  //image
  const uploadImage = async (e: any) => {
    const file = e.target.files[0];
    const base64 = await convertBase64(file);
    setMoneySlip(base64);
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

  useEffect(() => {
    const userID = localStorage.getItem("userId");
    getUserById(Number(userID));
    getTier();
    getBank();
    getPaymentStatus();
  }, []);

  return (
    <>
      {contextHolder}

      <div style={{ height: "60px", width: "100%" }}>
        <ConditionalNavbar />
      </div>
      <div
        style={{
          display: "flex",
          padding: "10px 10px 10px 10px",
          height: "100vh",
          width: "100%",
          backgroundColor: "",
          justifyContent: "center",
          position: "relative",
          background: "#1d2125",
        }}
      >
        
        <div className="flex w-full relative justify-center items-center ">
          <div className="flex w-full h-11/12 relative justify-center item-center">
            <div className="content_payment drop-shadow-xl border-2 border-black animate-fade-up animate-ease-in animate-alternate animate-fill-forwards">
              <div className="Header-in_content_payment">
                <div className="Header-Text-in_content_payment">
                  <h1 className="text-4xl font-[800] text-slate-900">
                    DO YOU WANT TO BE PRO?
                  </h1>
                </div>
              </div>

              <div className="content-in_content_payment space-x-8 ">
                {tier.map((item) => (
                  <div
                    className="Card-info drop-shadow-lg p-4"
                    key={item.ID}
                    style={{ minWidth: "196px" }}
                  >
                    <div className="Card-info_tier_name ">
                      <h1 className="text-3xl font-bold uppercase text-white">
                        {item.TierName}
                      </h1>
                    </div>
                    
                    <div className="Card-info_price text-white">
                      <h2 className="text-xl font-bold">{item.Price} ฿</h2>
                      <p className="text-base">/Year for one person</p>
                    </div>
                    <div className="Card-info_ability text-base text-white">
                     
                      {item.Description&&item.Description.split(',').map((description,index)=>(
                        <div className=" mb-2">
                          <MinusOutlined /> {description}
                        </div>
                      ))
                       
            }
                    </div>
                    <div className="Card-info_button_Space text-base ">
                      <button
                        className={
                                  user?.TierID === item.ID
                                    ? "text-white bg-gradient-to-r from-cyan-500 to-blue-500 font-medium rounded-lg text-sm px-5 py-2.5 text-center me-2 mb-2 "
                                    : "text-white bg-gradient-to-r from-cyan-500 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-cyan-300 dark:focus:ring-cyan-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center me-2 mb-2 "
                                }
                        disabled={user?.TierID === item.ID}
                        onClick={() => handleClickSelectTier(item)}
                      >
                        {user?.TierID === item.ID
                          ? "คุณอยู่ในสถานะนี้อยู่แล้ว"
                          : "click here"}
                      </button>
                    </div>
                  </div>
                ))}

                <Modal
                  title="ชำระเงิน"
                  className="Modal-Payment"
                  centered
                  open={openModal}
                  onCancel={handleCancel}
                  width={1200}
                  style={{ padding: "10px" }}
                  footer={(_, { OkBtn, CancelBtn }) => <></>}
                >
                  <hr></hr>
                  <div className="ant-modal-body-area">
                    <Form
                      className="Modal-Payment-FomrInput"
                      onFinish={handleSubmit}
                    >
                      <div className="ant-modal-content-area">
                        <div className="Modal-Payment-Content">
                          {/* ------------------------------------------------- */}
                          <div className="Modal-Payment-selectPaymentType mr-2">
                            <p className="text-lg font-bold my-1">
                              สแกนคิวอาร์โค้ด
                            </p>
                            <img
                              src={QRcode}
                              className=" rounded-lg border-1 border-[#1d2125]"
                            />
                          </div>
                          <div className="border-l-2 rounded-lg"></div>
                          {/* ----------------------------------------------- */}
                          <div className="Modal-Payment-InputForm mx-2">
                            <p className="Modal-Payment-InputForm-label_PaymentType text-lg font-bold my-1">
                              ชำระด้วยธนาคาร
                            </p>
                            <div className="Modal-Payment-selectPaymentType-Button">
                              <select
                                className="select select-info w-full max-w-xs"
                                name="BankID"
                                value={input.BankID}
                                onChange={handleInput}
                              >
                                <option disabled selected>
                                  Select Bank..
                                </option>
                                {Bank.map((item) => (
                                  <>
                                    <option value={item.ID} key={item.BankName}>
                                      {item.BankName}
                                    </option>
                                  </>
                                ))}
                              </select>
                            </div>
                            <p className="Modal-Payment-InputForm-label_Date text-lg font-bold py-1">
                              date
                            </p>
                            <input
                              className="input input-bordered input-info input-md w-full max-w-xs"
                              type="date"
                              name="PaymentDate"
                              onChange={handleInput}
                            ></input>
                            <p className="Modal-Payment-InputForm-label_note text-xl font-bold py-1">
                              note
                            </p>
                            <input
                              className="input input-bordered input-info input-md w-full max-w-xs"
                              name="Note"
                              onChange={handleInput}
                            ></input>
                            <p className="Modal-Payment-InputForm-label_uploadImage">
                              image
                            </p>
                            <input
                              className="file-input  file-input-bordered file-input-info file-input-sm w-full max-w-xs mb-3"
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              name="MoneySlip"
                              onChange={(e) => {
                                uploadImage(e);
                              }}
                              id="file"
                              data-multiple-caption="{count} files selected"
                              multiple
                            />
                            <div className="Modal-Payment-InputForm-ImageArea">
                              <img
                                className="Modal-Payment-InputForm-Image rounded-md"
                                src={moneySlip}
                                style={{ width: 150 }}
                              ></img>
                            </div>
                          </div>
                          <div className="vl border-l-2 rounded-lg"></div>
                          {/* ----------------------------------------------- */}
                          <div className="Modal-Payment-total  ml-4 border-solid border-2 border-cyan-600 rounded-xl shadow-xl">
                            <div className="Modal-Payment-total-Top">
                              <p className="Modal-Payment-total-Top-labelTopic text-lg font-bold my-1">
                                ยอดการชำระ
                              </p>
                            </div>
                            <hr></hr>
                            <div className="Modal-Payment-total-Middle">
                              {userSelectTier.map((userSelectTier) => (
                                <>
                                  <div className="flex w-1/3 justify-start text-lg font-bold">
                                    {userSelectTier.TierName}
                                  </div>
                                  <div className="flex w-2/3 justify-end text-lg font-bold">
                                    ฿{userSelectTier.Price}
                                  </div>
                                </>
                              ))}
                            </div>
                            <hr></hr>
                            <div className="Modal-Payment-total-2rdMiddle space-x-4 w-full">
                              <div className="Modal-Payment-total-2rdMiddle-textTotal w-1/3">
                                <p className=" text-lg font-bold flex justify-start">
                                  Total
                                </p>
                              </div>
                              <div className="Modal-Payment-total-2rdMiddle-textTotalPrice flex w-2/3 justify-end">
                                {userSelectTier.map((userSelectTier) => (
                                  <>
                                    <div className="font-bold text-xl">
                                      ฿{userSelectTier.Price}
                                    </div>
                                  </>
                                ))}
                              </div>
                            </div>
                            <hr></hr>
                            <div className="Modal-Payment-total-bottom space-x-4">
                              <button
                                className="btn btn-outline btn-sm  hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:border-transparent "
                                onClick={handleCancel}
                                type="button"
                              >
                                Cancel
                              </button>
                              <button
                                className="btn btn-active btn-sm text-white bg-cyan-500 hover:bg-gradient-to-r from-cyan-500 to-blue-500  "
                                type="submit"
                              >
                                submit
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Form>
                  </div>
                </Modal>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
export default Payment;
