import React from "react";
import { Link } from "react-router-dom";
import "./Router.css";

const Router = () => {
  return (
    <div className="allss">
      {/* Home */}
      <Link id="login" to="/" className="Link">
        <button className="btn btn-outline">Home</button>
      </Link>
      {/* register */}
      <Link id="login" to="/register" className="Link">
        <button className="btn btn-outline">register</button>
      </Link>
      {/* Login */}
      <Link id="login" to="/login" className="Link">
        <button className="btn btn-outline">login</button>
      </Link>

      {/* Team */}
      <Link id="login" to="/createteam" className="Link">
        <button className="btn btn-outline">Create</button>
      </Link>
      <Link id="login" to="/team" className="Link">
        <button className="btn btn-outline">Team</button>
      </Link>
      {/* EditProfile */}
      <Link id="login" to="/profile" className="Link">
        <button className="btn btn-outline">Profile</button>
      </Link>

      {/* Payment */}
      <Link id="login" to="/payment" className="Link">
        <button className="btn btn-outline">payment</button>
      </Link>
      <Link id="login" to="/paymentHistory" className="Link">
        <button className="btn btn-outline">paymentHistory</button>
      </Link>
      {/* Comment */}
      <Link id="login" to="/comment" className="Link">
        <button className="btn btn-outline">Comment</button>
      </Link>
      {/* project */}
      <Link id="dashboard" to="/dashboard" className="Link">
        <button className="btn btn-outline">Dashboard</button>
      </Link>
      <Link id="projectPage" to="/projectPage" className="Link">
        <button className="btn btn-outline">projectPage</button>
      </Link>
      {/* Workspace */}
      <Link id="login" to="/workspace" className="Link">
        <button className="btn btn-outline">Workspace</button>
      </Link>
      <Link id="ProjectWorkspace" to="/ProjectWorkspace" className="Link">
        <button className="btn btn-outline">ProjectWorkspace</button>
      </Link>
    </div>
  );
};

export default Router;
