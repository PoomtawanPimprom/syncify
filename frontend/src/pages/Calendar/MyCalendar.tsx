import React, { useState, useEffect } from "react";
import { Calendar } from "antd";
import { Dayjs } from "dayjs";
// import ProjectSidebar from "../Project/ProjectSidebar";
import { DeadlineInterface } from "../../interfaces/Ideadline";
import { GetCalendarByProjectId } from "../../services/http/deadline/deadline";
import { coversDay } from "./days";
import CalendarMenu from "./CalendarMenu"; // Import your CalendarMenu component

interface MyCalendarProps {
  // Add any additional props if needed
}

function MyCalendar(props: MyCalendarProps) {
  const [deadlines, setDeadlines] = useState<DeadlineInterface[]>([]);
  const [selectedDeadlineID, setSelectedDeadlineID] = useState<number | null>(
    null
  );
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);

  useEffect(() => {
    // Fetch calendar data from the API using the provided function
    const fetchCalendarData = async () => {
      try {
        const calendarId = Number(localStorage.getItem("projectId"));
        const result = await GetCalendarByProjectId(calendarId);

        if (result && result.deadlines) {
          setDeadlines(result.deadlines);
        } else {
          console.error("API returned unexpected data:", result);
        }
      } catch (error) {
        console.error("Error fetching calendar data:", error);
      }
    };

    fetchCalendarData();
  }, []);

  // ...
  const handleDateSelect = (date: Dayjs) => {
    const deadlinesOnSelectedDate = deadlines.filter(
      (deadline) => coversDay(deadline, date)
    );

    // You can add additional logic here to determine which deadline to prioritize
    const selectedDeadline = deadlinesOnSelectedDate[0];

    if (selectedDeadline && selectedDeadline.ID !== undefined) {
      setSelectedDeadlineID(selectedDeadline.ID);
      setIsModalVisible(true);
      setSelectedDate(date);
    }
  };
  // ...

  const dateCellRender = (date: Dayjs) => {
    const deadlinesOnDate = deadlines.filter(
      (deadline) => coversDay(deadline, date)
    );

    return (
      <div>
        <ul className="">
          {deadlinesOnDate.map((deadline) => (
            <li
              className={`rounded my-1 ${
                deadline.DeliveredAt
                  ? "text-gray-700 bg-gray-200 hover:bg-gray-300"
                  : "text-white bg-gradient-to-b from-amber-700 to-amber-500 hover:from-amber-800 hover:to-amber-800"
              }`}
              key={deadline.ID}
            >
              {String(deadline.DeadlineName)}
              {deadline.DeliveredAt && <span lang="th" className="block text-xs font-bold">ส่งแล้ว</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="flex">
      {/* <ProjectSidebar /> */}
      <div className="flex h-full w-11/12 flex-col">
        <div className="">
          
        </div>
        <Calendar
          onSelect={(date, { source }) => {
            if (source === "date") {
              handleDateSelect(date as Dayjs);
            }
          }}
          dateCellRender={dateCellRender}
        />
        {/* Render CalendarMenu modal */}
        {isModalVisible && (
          <CalendarMenu
            isVisible={isModalVisible}
            deadlineID={selectedDeadlineID}
            onClose={() => {
              setIsModalVisible(false);
              setSelectedDate(null); // Reset selected date when closing the modal
            }}
            deadlines={deadlines.filter(
              (deadline) => selectedDate && coversDay(deadline, selectedDate)
            )}
          />
        )}
      </div>
    </div>
  );
}

export default MyCalendar;
