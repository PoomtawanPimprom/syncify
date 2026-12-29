import React from "react";
import { BrowserRouter } from "react-router-dom";
import { Route, Routes } from "react-router-dom";

import Router from "./pages/router/Router";
import Register from "./pages/register/Register";
import Login from "./pages/login/Login";
import Home from "./pages/Home/Home";
//B6412128 B6412128 นายภูมิตะวัน พิมพ์พรหม
import Payment from "./pages/payment/Payment";
import PaymentHistory from "./pages/paymentHistory/paymentHistory";
import EditPaymentHistory from "./pages/paymentHistory/editPaymentHistory/editPaymentHistory";

import MyCalendar from './pages/Calendar/MyCalendar';

import TeammatePage from "./pages/team/teammate/Teammate";
import ProfilePage from "./pages/profile/Profile";
import CreateButtonPage from "./pages/team/justbutton/CreateButton";

import Dashboard from "./pages/project/dashboard/dashboard";

import ProjectPage from "./pages/project/ProjectPage/ProjectPage";

import MyProject from "./pages/project/myProject/myProject";

import Workspace from "./pages/workspace/Workspace";



import ProjectSetting from './pages/setting/ProjectSetting';

function App() {
  return (
    <BrowserRouter>
      <div className="router ">
        <Routes>
          {/* Router */}
          <Route path="/router" element={<Router />} />

          {/* Team */}
          <Route path="/createteam" element={<CreateButtonPage />} />
          <Route path="/team" element={<TeammatePage />} />
          {/* Edit_Profile */}
          <Route path="/profile" element={<ProfilePage />} />

          {/* Payment */}
          <Route path="/payment" element={<Payment />} />
          <Route path="/paymentHistory" element={<PaymentHistory />} />
          <Route
            path="/paymentHistory/edit/:id"
            element={<EditPaymentHistory />}
          />
          {/* Comment */}


          {/* Project */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/projectPage" element={<ProjectPage />} />
          <Route path="/myProject" element={<MyProject />} />

          {/* Workspace */}
          <Route path="/workspace" element={<Workspace />} />
          {/* ProjectWorkspace*/}


          {/* register */}
          <Route path="/register" element={<Register />} />
          {/* Login */}
          <Route path="/login" element={<Login />} />
          {/* Home */}
          <Route path="/" element={<Home />} />

          <Route path='/calendar' element={<MyCalendar />} />

          {/* <Route path='/projectSetting' element={<ProjectSetting />} /> */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
