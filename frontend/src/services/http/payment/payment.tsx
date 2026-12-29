import { PaymentInterface } from "../../../interfaces/Ipayment";
const apiUrl = "https://api.syncify.life"
//const apiUrl = "https://api.syncify.life";

async function GetPaymentByUserID(UserID: number) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/payment/${UserID}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return res.data;
      } else {
        return false;
      }
    });

  return res;
}

async function GetPaymentByPaymentID(PaymentID: number) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
  };

  let res = await fetch(`${apiUrl}/users/payment/edit/${PaymentID}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return res.data;
      } else {
        return false;
      }
    });

  return res;
}

async function CreatePayment(data: PaymentInterface) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify(data),
  };
  let res = await fetch(`${apiUrl}/users/payment`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return { status: true, message: res.data };
      } else {
        return { status: false, message: res.error };
      }
    });

  return res;
}
async function DeletePaymentByID(id: Number | undefined) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    headers: { Authorization: `Bearer ${userToken}` },
    method: "DELETE",
  };

  let res = await fetch(`${apiUrl}/users/payment/${id}`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.message) {
        return res.message;
      } else {
        return false;
      }
    });

  return res;
}

async function UpdatePayment(data: PaymentInterface) {
  const userToken = localStorage.getItem("token");
  const requestOptions = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify(data),
  };

  let res = await fetch(`${apiUrl}/users/payment`, requestOptions)
    .then((response) => response.json())
    .then((res) => {
      if (res.data) {
        return { status: true, message: res.data };
      } else {
        return { status: false, message: res.error };
      }
    });

  return res;
}

export {
  GetPaymentByUserID,
  GetPaymentByPaymentID,
  CreatePayment,
  DeletePaymentByID,
  UpdatePayment,
};
