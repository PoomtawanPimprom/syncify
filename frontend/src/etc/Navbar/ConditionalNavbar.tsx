import React, { useEffect, useState } from "react";
//interface
import { UserInterface } from "../../interfaces/Iuser";
//methods
import { GetUserById } from "../../services/http/user/user";
//nav
import NavbarVersionPro from "./navbar_Pro/navbar_Pro";
import NavbarVCommon from "./navbar_common/navbar_common";

export default function ConditionalNavbar() {

  const [user, setUser] = useState<UserInterface>({});
  const getUserById = async (id: number) => {
    let res = await GetUserById(id);
    if (res) {
      setUser(res);
    }
  };
  useEffect(() => {
    const userID = localStorage.getItem("userId");
    getUserById(Number(userID));
  }, []);


  return (
    <>
    {user.Tier?.TierName === "Pro" ? (
        <NavbarVersionPro />
      ) : (
        <NavbarVCommon/>
      )}
    </>
  );
}
