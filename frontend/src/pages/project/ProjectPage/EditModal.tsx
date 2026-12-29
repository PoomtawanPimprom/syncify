import { Button, ConfigProvider, Form, Input, Select, message } from 'antd';
import React, { useEffect, useState } from 'react'

import { ProjectInterface } from '../../../interfaces/IProject';
import { CreateProject, UpdateProject } from '../../../services/http/project/project';
import { useNavigate } from 'react-router-dom';
import { ListUserWorkspaces, ListWorkspaceByTeamID } from '../../../services/http/workspace/workspace';
import { WorkspaceInterface } from '../../../interfaces/Iworkspace';

const { DateTime } = require("luxon");

export const ProjectEditModal = ({ visible, onClose, project }: { visible: boolean, onClose: any, project: ProjectInterface }) => {
  const [messageApi, contextHolder] = message.useMessage();
  const [projectData, setProjectData] = useState<ProjectInterface>();
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInterface[]>([])

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10): undefined;

  const navigate = useNavigate();

  const [form] = Form.useForm();

  const handleOnclose = (e: any) => {
    if (e.target.id === "dashboard")
      onClose();
  };

  const HandleProjectUpddate = async (value: ProjectInterface) => {
    value.ID = project?.ID;
    value.ProjectCreatedDate =DateTime.now();
    value.ProjectSettingID = project.ProjectSettingID;
    value.ProjectStatusID = project.ProjectStatusID;

    console.log(value);

    let res = await UpdateProject(value)

    if (res.status) {
      messageApi.open({
        type: "success",
        content: "Update successful"
      })
      console.log(projectData);
      console.log(res);
      setTimeout(() => {
        onClose();
      }, 1000)
    }
    else {
      messageApi.open({
        type: "error",
        content: "Something's wrong!"
      })
      console.log("Update Failed");
      console.log(res);
    }
  }

  const ListWorkspace = async (userId: number) => {
    let res = await ListUserWorkspaces({userID: userId, statusID: 1});

    if (res) {
      console.log(res);
      console.log("got workspace");
      setWorkspaceData(res);

      form.setFieldsValue({
        ProjectName: project.ProjectName,
        ProjectDetail: project.ProjectDetail,
        WorkspaceID: project.WorkspaceID,
      });

    }
    else {
      console.log(res);
      console.log("get no workspace");
    }
  }

  useEffect(() => {
    if (userID) ListWorkspace(userID);
  }, [])

  
  if (!visible) return null;
  return (
    <div id='dashboard'
      onClick={handleOnclose}
      className='fixed inset-0 mt-20 mr-5 bg-opacity-30 flex items-start justify-end z-50' >
      {contextHolder}
      <div className="flex flex-col bg-[#1d2125] p-2 rounded w-[400px] shadow-md text-white animate-fade-down animate-once animate-duration-300">
        <h1 className='place-self-center'>Edit project</h1>
        <ConfigProvider
          theme={{
            components: {
              Form: {
                labelColor: '#ffff',
              },
            },
          }}
        >
          <Form form={form} layout='vertical' onFinish={HandleProjectUpddate}>
            <Form.Item name="ProjectName" label='Project name'
              rules={[{ required: true, message: 'Project name is required!' },
              { min: 3, max: 50, message: 'Project name must be 3-50 characters!' },
              {
                pattern: /^[a-zA-Z0-9_][a-zA-Z0-9_ ]*$/,
                message: 'Project name must not contain special characters!',
              },]}>
              <Input placeholder='3-50 characters, not contains special characters' />
            </Form.Item>
            <Form.Item name="ProjectDetail" label='Detail'
              rules={[{ max: 100, message: 'Project name must not be more than 100 characters!' },]}>
              <Input placeholder='max 100 charaters' />
            </Form.Item>
            <Form.Item name="WorkspaceID" label='Workspace' rules={[{ required: true, message: 'Please select workspace!' }]}>
              <Select>
                {workspaceData.map((item) => (
                  <Select.Option value={item.ID}>{item.WorkspaceName}</Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item>
              <ConfigProvider
                theme={{
                  components: {
                    Form: {
                      labelColor: '#ffff',
                    },
                  },
                }}
              >
                <Button type="primary" htmlType="submit" className='project-create-button' block>Save</Button>
              </ConfigProvider>

            </Form.Item>
          </Form>
        </ConfigProvider>
      </div>
    </div>
  )
}
