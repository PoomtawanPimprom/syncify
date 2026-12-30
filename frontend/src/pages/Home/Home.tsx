import React from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { stagger } from "../../motion";
import WeekBoard from "../week/WeekBoard";
import { mondayOf } from "../week/weekDays";
import { exampleWeek } from "./exampleWeek";
import "./Home.css";

function Home() {
  const today = dayjs();
  return (
    <div className="week-page home-page" lang="th">
      <header className="home-header">
        <Link to="/" className="home-brand">Syncify</Link>
        <Link to="/login" className="home-login">เข้าสู่ระบบ</Link>
        <Link to="/register" className="week-button is-dark motion-press">สมัครใช้ฟรี</Link>
      </header>
      <main>
        <section className="home-hero">
          <h1 className="motion-rise">เห็นงานที่ทั้งทีมต้องส่งในสัปดาห์นี้</h1>
          <div className="home-offer motion-rise" style={stagger(1)}>
            <p>ใส่กำหนดส่งให้การ์ด แล้วงานของทุก<span className="home-word">โปรเจกต์</span>จะขึ้นบนสัปดาห์เดียวกัน</p>
            <Link to="/register" className="week-button is-dark is-large motion-press">สมัครใช้ฟรี</Link>
          </div>
        </section>
        <section aria-label="ตัวอย่างหน้าสัปดาห์นี้">
          <WeekBoard cards={exampleWeek(today)} monday={mondayOf(today)} today={today} isExample />
          <p className="week-muted home-note">ตัวอย่างงานของทีมหนึ่งในสัปดาห์นี้</p>
        </section>
      </main>
    </div>
  );
}

export default Home;
