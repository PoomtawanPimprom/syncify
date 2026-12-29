import React, { useEffect, useState } from 'react'
import { ListArchivedProject, UpdateProject } from '../../../services/http/project/project';
import { ProjectInterface } from '../../../interfaces/IProject';
import { Button, Popconfirm } from 'antd';
import { DeleteOutlined, RollbackOutlined } from '@ant-design/icons';
const { DateTime } = require("luxon");

export const ArchiveModal = ({ visible, onClose, }: { visible: boolean, onClose: any }) => {

  const [archivedProjectData, setArchivedProjectData] = useState<ProjectInterface[]>([]);

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10) : undefined;

  const handleOnclose = (e: any) => {
    if (e.target.id === "archiveBg")
      onClose();
  };

  const HandleListArchivedProject = async () => {
    if (userID !== undefined) {
      let res = await ListArchivedProject(userID);

      if (res) {
        console.log("Listed archived projects");
        console.log(res);
        setArchivedProjectData(res);
      } else {
        console.log("Connot list archived project");
        console.log(res);
      }
    }
  };

  const handleOnRestore = async (value: ProjectInterface | undefined) => {
    if (value !== undefined) {

        value.ProjectStatusID = 1;
        value.ProjectCreatedDate = DateTime.now();

        let res = await UpdateProject(value);
        if (res.status) {
            console.log("the project has been restored");
            console.log(res);
            HandleListArchivedProject();
        }
        else {
            console.log("Cannot restore the project");
            console.log(res);
        }
    }
    else {
        console.log("the projectData is undefined");
    }
}

  const handleOnDelete = async (value: ProjectInterface | undefined) => {
    if (value !== undefined) {

        value.ProjectStatusID = 3;
        value.DeletedAt = DateTime.now();
        value.ProjectCreatedDate = DateTime.now();

        let res = await UpdateProject(value);
        if (res.status) {
            console.log("the project has been deleted");
            console.log(res);
            HandleListArchivedProject();
        }
        else {
            console.log("Cannot delete the project");
            console.log(res);
        }
    }
    else {
        console.log("the projectData is undefined");
    }
}

  const confirmDel = (value:ProjectInterface) => {
    console.log(value);
    if (value) handleOnDelete(value);
    else console.log("value is undefined");
  };


  useEffect(() => {
    HandleListArchivedProject();
  }, [])

  if (!visible) return null;

  return (
    <div onClick={handleOnclose} id='archiveBg' className=" mt-[60px] h-full bg-black bg-opacity-60 inset-0 z-50 fixed  flex justify-end">
      <div className=' h-full w-[500px] bg-[#1d2125] animate-fade-left animate-duration-300'>
        <div className='m-10'>
          <div className=' mb-10'>
            <span className=' text-white text-xl'>Your archived projects</span>
          </div>
          <div className=' flex flex-wrap gap-3'>
            {archivedProjectData.map((item) => (
              <div className=' h-[100px] w-[200px] bg-gradient-to-tl to-[#0064BA] from-[#00FFE8] rounded'>
                <p className=' m-5 text-white'>{item.ProjectName}</p>
                <div className=' flex justify-end m-1'>
                  <Button onClick={() => handleOnRestore(item)} type="primary" icon={<RollbackOutlined />} />

                  <Popconfirm
                    title="Delete this project"
                    description="Are you sure to delete this project?"
                    onConfirm={() => confirmDel(item)}
                    okText="Delete"
                    cancelText="No"
                    okType='danger'
                  >
                    <Button type="primary" icon={<DeleteOutlined />} danger />
                  </Popconfirm>
                  
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  )
}

