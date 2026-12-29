import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, Button, Dropdown, Menu } from "antd";
import {
  DownOutlined,
  CaretRightOutlined,
  MenuOutlined,
} from "@ant-design/icons";

import "./navbar_UnLogIn.css";
import { UserPreferences } from "typescript";

export default function NavbarV_UnLogIn() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<UserPreferences>({});

  useEffect(() => {}, []);

  const handleButtonLogIn = async () => {
    navigate(`/login`);
  };
  const handleButtonRegister = async () => {
    navigate(`/register`);
  };

  const createMenuItem = (key: string, label: string) => (
    <Menu.Item key={key}>
      <Link to={key}>
        <CaretRightOutlined /> {label}
      </Link>
    </Menu.Item>
  );



  return (
    <nav className="Headers">
      <ul className="open-start">
        <Link to="">
          <Button type="link" className="menuItem ml-3" style={{padding:"0px 0px 0px 0px"}}>
            <div className=" text-3xl">Syncify</div>
          </Button>
        </Link>
      </ul>

      <ul className="open-end mr-3">
      <button
          type="button"
          className="transition mr-2 flex font-bold items-center text-cyan-500 p-2 rounded-xl hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:text-white hover:duration-200"
          onClick={handleButtonLogIn}
        >
          Log in
        </button>
        <button
          type="button"
          className="transition  flex items-center text-base text-[22272b] bg-cyan-500 border-2 border-[#1d2125] p-2 rounded-xl hover:bg-gradient-to-r from-cyan-500 to-blue-500 hover:text-white hover:duration-300 hover:border-current"
          onClick={handleButtonRegister}
        >
          Sign up
        </button>
        
      </ul>
    </nav>
  );
}
