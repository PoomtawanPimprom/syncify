import React, { useState } from "react";
// import DatePicker from "react-datepicker";
import { CreateDeadline } from "../../../services/http/deadline/deadline";
import { toInputValue } from "../../Calendar/days";
import Swal from "sweetalert2";

function CreateDeadlineForm() {
  const cardID = Number(localStorage.getItem("cardIDForMenu")); // Convert to number
  const initialFormData = {
    calendarID: 1,
    deadlineName: "",
    description: "",
    cardID: cardID,
    // Kept as the inputs' own local text, so a cleared or half-typed date is fine
    startDate: toInputValue(new Date()),
    endDate: toInputValue(new Date()),
  };

  const [formData, setFormData] = useState(initialFormData);

  const handleChange = (e:any) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e:any) => {
    e.preventDefault();
    console.log("Form Data:", formData);

    const formattedFormData = {
      ...formData,
      startDate: new Date(formData.startDate).toISOString(),
      endDate: new Date(formData.endDate).toISOString(),
    };

    const created = await CreateDeadline(formattedFormData);

    if (created) {
      console.log("Deadline created successfully:", created);
      Swal.fire({
        icon: "success",
        title: "Card Updated!",
        text: "The deadline has been created successfully.",
      }).then(() => {
        window.location.reload();
      });
    } else {
      console.error("Failed to create deadline");
      Swal.fire({
        icon: "error",
        title: "Error!",
        text: "Failed to create the deadline. Please try again.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <label className="text-white">
        Deadline Name:
        <input
          type="text"
          name="deadlineName"
          value={formData.deadlineName}
          onChange={handleChange}
          className="text-black mx-2 rounded-md my-2"
        />
      </label>
      <br />
      <label className="text-white">
        Description:
        <input
          type="text"
          name="description"
          value={formData.description}
          onChange={handleChange}
          className="text-black mx-2 rounded-md my-2"
        />
      </label>
      <br />
      <label className="text-white">
        Start Date:
        <input
          type="datetime-local"
          name="startDate"
          required
          value={formData.startDate}
          onChange={handleChange}
          className="text-black mx-2 rounded-md my-2"
        />
      </label>
      <br />
      <label className="text-white">
        End Date:
        <input
          type="datetime-local"
          name="endDate"
          required
          min={formData.startDate}
          value={formData.endDate}
          onChange={handleChange}
          className="text-black mx-2 rounded-md my-2"
        />
      </label>
      <br />
      <button className="text-white bg-orange-500 rounded-md p-2 mt-3" type="submit">Create Deadline</button>
    </form>
  );
}

export default CreateDeadlineForm;
