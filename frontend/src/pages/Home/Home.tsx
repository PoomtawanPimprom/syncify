import React from "react";
import { useNavigate, Link } from "react-router-dom";
import NavbarV_UnLogIn from "../../etc/Navbar/navbar_UnLogIn/navbar_UnLogIn";
import './Home.css';
import { stagger } from "../../motion";

function Home() {
  const navigate = useNavigate();

  const handleSignUpClick = () => {
    navigate("/register");
  };

  return (
    <>
      <div style={{ height: "60px", width: "100%" }}>
        <NavbarV_UnLogIn />
      </div>
      <div className="bg bg-zinc-800 min-h-[91.5vh] max-h-[91.5vh] flex flex-col">
        <div>
          <div className="container">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="cube">
                {[...Array(3)].map((__, innerIndex) => (
                  <div
                    key={innerIndex}
                    style={{ "--x": innerIndex - 1, "--y": 0 } as any}
                  >
                    {[...Array(3)].map((___, spanIndex) => (
                      <span
                        key={spanIndex}
                        style={
                          {
                            "--i": 3 - spanIndex,
                          } as React.CSSProperties
                        } // Explicitly cast to React.CSSProperties
                      ></span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="topHeader flex flex-col mt-5 items-center">
          <div className="flex flex-col items-center">
            <h1 className="font-semibold text-[#06b6d4] mb-20 text-4xl motion-rise drop-shadow-2xl outline-2">
              Empower your team with Syncify
            </h1>
            <h4 className="motion-rise text-white mt-[22rem] mb-15" style={stagger(2)}>
              Unlock Your Team's Potential - Where Ideas Take Flight and
              Projects Soar!
            </h4>
            <div className="motion-rise flex w-fit mt-3" style={stagger(4)}>
              <button
                className="motion-press bg-gradient-to-r from-cyan-500 to-blue-500 rounded p-4 font-semibold"
                onClick={handleSignUpClick}
              >
                Sign up for free
              </button>
              <Link to="/login" className="m-5 text-white text-center">
                login
              </Link>
            </div>
          </div>
        </div>
        <div className="bodyPart"></div>
      </div>
    </>
  );
}

export default Home;
