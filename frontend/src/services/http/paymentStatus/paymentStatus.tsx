
const apiUrl = "https://api.syncify.life"
//const apiUrl = "https://api.syncify.life";

async function GetAllpaymentStatus() {
  const requestOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  };

  let res = await fetch(`${apiUrl}/paymentStatus`, requestOptions)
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

export{ GetAllpaymentStatus,}