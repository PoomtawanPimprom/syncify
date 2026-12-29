import { Button, ConfigProvider, Form, Input, Select, message } from 'antd';
import React, { useEffect, useState } from 'react'

import { ProjectInterface } from '../../../interfaces/IProject';
import { CreateProject } from '../../../services/http/project/project';
import { useNavigate } from 'react-router-dom';

import { WorkspaceInterface } from '../../../interfaces/Iworkspace';
import { ProjectHistoryInterface } from '../../../interfaces/IProjectHistory';
import { CreateProjectHistory } from '../../../services/http/projectHistory/projectHistory';


const { DateTime } = require("luxon");

export const ProjectCreateModal = ({ visible, onClose, workspaceData }: { visible: boolean, onClose: any, workspaceData:WorkspaceInterface[] }) => {
  const [messageApi, contextHolder] = message.useMessage();
  const [projectData, setProjectData] = useState<ProjectInterface>();

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10): undefined;

  const navigate = useNavigate();

  const [form] = Form.useForm();



  const handleOnclose = (e: any) => {
    if (e.target.id === "dashboard")
      onClose();
  };

  const HandleProjectHistoryCreate = async (projectID: number, userID: number | undefined) => {
    console.log("projectDataaaaa");
    console.log(projectData);
    let history: ProjectHistoryInterface = {
      RecentlyUse: DateTime.now(),
      ProjectID: projectID,
      UserID: userID,
    }

    let res = await CreateProjectHistory(history);

    if (res.status) {
      console.log("Created history");
      console.log(res);
      setTimeout(() => {
        if (projectData) navigate(`/projectPage`, { state: { projectID: projectData.ID }, });
      }, 1000)
    }
    else {
      console.log("cannot create history");
      console.log(res);
    }
  }


  const HandleProjectCreation = async (value: ProjectInterface) => {
    value.ProjectCreatedDate = DateTime.now();
    
    console.log(value);
    let res = await CreateProject(value)
    if (res.status) {
      messageApi.open({
        type: "success",
        content: "Create successful"
      })
      setProjectData(res.message);
      setTimeout(() => {
        form.resetFields();
        onClose();
      }, 1000)

    }
    else {
      messageApi.open({
        type: "error",
        content: "Something's wrong!"
      })
      console.log("Create Failed");
      console.log(res);
    }
  }

  useEffect(() => {
    console.log('userID');
    console.log(userID);
    if (projectData?.ID !== undefined) { HandleProjectHistoryCreate(projectData?.ID, userID); }
  }, [projectData])

  if (!visible) return null;
  return (
    <div id='dashboard'
      onClick={handleOnclose}
      className='fixed inset-0 mt-20 mr-5 bg-opacity-30 flex items-start justify-end z-50' >
      {contextHolder}
      <div className="flex flex-col bg-[#1d2125] p-2 rounded w-[400px] shadow-md text-white animate-fade-down animate-once animate-duration-300">
        <h1 className='place-self-center mt-4'>Create project</h1>
        <ConfigProvider
          theme={{
            components: {
              Form: {
                labelColor: '#ffff',
              },
            },
          }}
        >
          <Form form={form} layout='vertical' onFinish={HandleProjectCreation} className=' m-4'>
            <Form.Item name="ProjectName" label='Project name'
              rules={[{ required: true, message: 'Project name is required!' },
              { min: 3, max: 50, message: 'Project name must be 3-50 characters!' },
              {
                pattern: /^[a-zA-Z0-9_][a-zA-Z0-9_ ]*$/,
                message: 'Project name must not contain special characters!',
              },]}>
              <Input className='project-input' placeholder='3-50 characters, not contains special characters' />
            </Form.Item>
            <Form.Item name="ProjectDetail" label='Detail'
              rules={[{ max: 100, message: 'Project detail must not be more than 100 characters!' },]}>
              <Input className='project-input' placeholder='max 100 charaters' />
            </Form.Item>
            <Form.Item name="WorkspaceID" label='Workspace' rules={[{ required: true, message: 'Please select workspace!' }]}>
              <Select>
                {workspaceData.map((item) => (
                  <Select.Option key={item.ID} value={item.ID}>{item.WorkspaceName}</Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item>
                <Button type="primary" htmlType="submit" className='project-create-button' block>Create</Button>
            </Form.Item>
          </Form>
        </ConfigProvider>
      </div>
    </div>
  )
}
