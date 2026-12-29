import { PaymentInterface } from "../../../interfaces/Ipayment";
import { apiFetch, apiUrl } from "../client";

async function GetPaymentByUserID(UserID: number) {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(`${apiUrl}/users/payment/${UserID}`, requestOptions)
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
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await apiFetch(`${apiUrl}/users/payment/edit/${PaymentID}`, requestOptions)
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
  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  };
  let res = await apiFetch(`${apiUrl}/users/payment`, requestOptions)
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
  const requestOptions = {
    method: "DELETE",
  };

  let res = await apiFetch(`${apiUrl}/users/payment/${id}`, requestOptions)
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

async function UpdatePayment(data: PaymentInterface) {
  const requestOptions = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  };

  let res = await apiFetch(`${apiUrl}/users/payment`, requestOptions)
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
