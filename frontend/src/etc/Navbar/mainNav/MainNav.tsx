import React, { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { GetUserById } from "../../../services/http/user/user";
import { initials } from "../../avatar";
import "./mainNav.css";

// The menu of the redesigned pages. The older pages still use ConditionalNavbar.
export default function MainNav() {
  const [name, setName] = useState("");

  useEffect(() => {
    let current = true;
    GetUserById(Number(localStorage.getItem("userId")))
      .then((user) => {
        if (current && user) setName(user.FullName || user.UserName || "");
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  return (
    <nav className="main-nav" aria-label="เมนูหลัก">
      <Link to="/week" className="main-nav-brand">Syncify</Link>
      <NavLink to="/week">สัปดาห์นี้</NavLink>
      <NavLink to="/dashboard">โปรเจกต์</NavLink>
      <Link to="/profile" className="main-nav-profile" aria-label={name ? `โปรไฟล์ของ ${name}` : "โปรไฟล์"}>
        <span aria-hidden="true">{initials(name)}</span>
      </Link>
    </nav>
  );
}
