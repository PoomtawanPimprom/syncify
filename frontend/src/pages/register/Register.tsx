import React, { useState, ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { UserInterface } from "../../interfaces/Iuser";
import { CreateUser } from "../../services/http/user/user";
import patternpad from "./patternpad (2).svg";
import styles from "./Register.module.css"; // Import CSS module

function Register() {
  const [inputs, setInputs] = useState<UserInterface>({});
  const navigate = useNavigate();
  const MySwal = withReactContent(Swal);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setInputs((values) => ({ ...values, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    console.log(inputs);

    try {
      const result = await CreateUser({
        UserName: inputs.UserName,
        Password: inputs.Password,
        FullName: inputs.FullName,
        Email: inputs.Email,
        Bio: inputs.Bio,
        ProfilePic: inputs.ProfilePic,
        PhoneNumber: inputs.PhoneNumber,
      });

      if (result && result.status === "ok") {
        MySwal.fire({
          html: <i>{result.message}</i>,
          icon: "success",
        }).then((value) => {
          navigate("/login");
        });
      } else {
        const message =
          result && result.message ? result.message : "No result message";
        MySwal.fire({
          html: <i>{message}</i>,
          icon: "error",
        });
      }
    } catch (error) {
      MySwal.fire({
        html: <i>{String(error)}</i>,
        icon: "error",
      });
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={`${styles.registerBox} motion-rise`}>
        <div className={styles.pictewregist}></div>

        <form onSubmit={handleSubmit} className="w-full h-full pl-10">
          <header className=" text-white text-4xl font-bold mb-7">
            Register
          </header>
          <label className="">
            <div className="text-white">Username:</div>
            <input
              type="text"
              name="UserName"
              value={inputs.UserName || ""}
              onChange={handleChange}
              className="w-80 rounded-md pl-2"
            />
          </label>
          <label>
            <div className="text-white">Password:</div>
            <input
              type="Password"
              name="Password"
              value={inputs.Password || ""}
              onChange={handleChange}
              className="w-80 rounded-md pl-2"
            />
          </label>
          <label>
            <div className="text-white">FullName:</div>
            <input
              type="text"
              name="FullName"
              value={inputs.FullName || ""}
              onChange={handleChange}
              className="w-80 rounded-md pl-2"
            />
          </label>
          <label>
            <div className="text-white">Email:</div>
            <input
              type="text"
              name="Email"
              value={inputs.Email || ""}
              onChange={handleChange}
              className="w-80 rounded-md pl-2"
            />
          </label>
          <label>
            <div className="text-white">PhoneNumber:</div>
            <input
              type="text"
              name="PhoneNumber"
              value={inputs.PhoneNumber || ""}
              onChange={handleChange}
              required // Add the 'required' attribute
              className="rounded-md pl-2"
            />
          </label>
          <label>
            <div className="text-white">Bio:</div>
            <input
              type=""
              name="Bio"
              value={inputs.Bio || ""}
              onChange={handleChange}
              className="w-80 rounded-md pl-2"
            />
          </label>
          <div className=" flex items-center w-full justify-center">
            <input
              className=" bg-white w-9/12 mt-10 rounded-md hover:bg-sky-900"
              type="submit"
              value="Submit"
            />
          </div>
          <div className="pt-4 flex items-center w-full justify-center">
            <div className=" text-white">Already have account?
            <a href="/login" className="ml-3">  Login  </a>
            </div>
            
          </div>
        </form>
      </div>
    </div>
  );
}

export default Register;
