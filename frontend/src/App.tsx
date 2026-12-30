import React from "react";
import { BrowserRouter, Navigate, Outlet, useLocation } from "react-router-dom";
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

import Week from "./pages/week/Week";


// Pages for signed-in users. The server checks every request; this only avoids
// showing a page that cannot load anything.
function RequireLogin() {
  return localStorage.getItem("token") ? <Outlet /> : <Navigate to="/login" replace />;
}

// The project comes from the navigation state, which is missing when the URL is
// opened directly. The board reads the ID from localStorage, so set it for every
// way of getting here, and start with a fresh page for each project.
function OpenProject() {
  const projectID = (useLocation().state as { projectID?: number } | null)?.projectID;
  if (!projectID) return <Navigate to="/dashboard" replace />;
  localStorage.setItem("projectId", String(projectID));
  return <ProjectPage key={projectID} />;
}

function App() {
  return (
    <BrowserRouter>
      <div className="router ">
        <Routes>
          {/* Router */}
          <Route path="/router" element={<Router />} />
          {/* register */}
          <Route path="/register" element={<Register />} />
          {/* Login */}
          <Route path="/login" element={<Login />} />
          {/* Home */}
          <Route path="/" element={<Home />} />

          <Route element={<RequireLogin />}>

          <Route path="/week" element={<Week />} />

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
          <Route path="/projectPage" element={<OpenProject />} />
          <Route path="/myProject" element={<MyProject />} />

          {/* Workspace */}
          <Route path="/workspace" element={<Workspace />} />
          {/* ProjectWorkspace*/}

          <Route path='/calendar' element={<MyCalendar />} />

          </Route>
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
