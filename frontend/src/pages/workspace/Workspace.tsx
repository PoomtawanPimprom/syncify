import React, { useState, useEffect  } from 'react';
import { useNavigate,   } from 'react-router-dom';

import { Layout, Input, Form, message, Upload,Modal,List, } from 'antd';
import './Workspace.css';
import {
  CreateWorkspace,
  GetWorkspaceStatusById,
  GetWorkspaceById,
  UpdateWorkspace,
  DeleteWorkspaceByID,
  RemoveWorkspaceImage,
  ListUserWorkspaces
} from '../../services/http/workspace/workspace';
import { GetAllTeamFromUserID,GetTeammates } from "../../services/http/teammate/teammate";
import { GetTeams } from "../../services/http/team/team";
import { TeammateInterface } from "../../interfaces/Iteammate";
import { TeamInterface } from "../../interfaces/Iteam";
import { WorkspaceInterface } from '../../interfaces/Iworkspace';
import { ImageUpload } from '../../interfaces/Iworkspace_upload';
import { PlusOutlined,ExclamationCircleFilled,EllipsisOutlined,DeleteFilled,EditFilled,CloseCircleFilled,CalendarOutlined } from "@ant-design/icons";
import NavbarVLogged from "../../etc/Navbar/navbar_common/navbar_common";
import ConditionalNavbar from '../../etc/Navbar/ConditionalNavbar';
import { stagger } from '../../motion';

const { Content } = Layout;
const { TextArea } = Input;
const { confirm } = Modal;

const Workspace = () => {
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceInterface[]>([]);
  const [image, setImage] = useState<ImageUpload | undefined>();
  const [editingWorkspace, setEditingWorkspace] = useState<WorkspaceInterface | null>(null);
  const [messageApi, contextHolder] = message.useMessage();
  const [showClosedWorkspaces, setShowClosedWorkspaces] = useState(false);
  const [closedWorkspaces, setClosedWorkspaces] = useState<WorkspaceInterface[]>([]);
  const [teams, setTeams] = useState<[]>([]);
  const [allteam, setAllTeam] = useState<TeamInterface[]>([]);
  const [teammate, setTeammate] = useState<Partial<TeammateInterface>>({});
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedTeamID, setSelectedTeamID] = useState<number | undefined>(undefined);
  const navigate = useNavigate();
  // const history = useHistory();

  const userIdFromLocalStorage = localStorage.getItem("userId");
  const userID = userIdFromLocalStorage ? parseInt(userIdFromLocalStorage, 10): undefined;

  const handleClickToMyProject = (teamsID: number, workspaceID: number) => {
    navigate(`/myproject?teamsID=${teamsID}&workspaceID=${workspaceID}`);
  };
  

  useEffect(() => {
    // ตรวจสอบ editingWorkspace ว่ามีค่าหรือไม่
    if (editingWorkspace) {
      form.setFieldsValue({
        WorkspaceName: editingWorkspace.WorkspaceName,
        Description: editingWorkspace.Description,
      });
    } else {
      //รีเซ็ตค่าของฟอร์มทั้งหมดใหม่
      form.resetFields();
    }
  }, [editingWorkspace, form]);

  //เปิด Modal สร้าง Workspace
  const showModal = () => {
    setOpen(true);
  };
  //สร้าง Workspace
  const onFinishWorkspace = async (values: WorkspaceInterface) => {
    values.Image = image?.thumbUrl;
    values.TeamID = selectedTeamID;
    console.log("Received JSON:", values);
    const workspaceStatus = await GetWorkspaceStatusById(1);

    if (workspaceStatus) {
      values.WorkspaceStatusID = workspaceStatus.ID;
      console.log("Received JSON:", values);
      const res = await CreateWorkspace(values);
      
      if (res.status) {
        setWorkspaces((prevWorkspaces) => [...prevWorkspaces, res.message]);
        message.success("Workspace created successfully");
        setOpen(false);
      } else {
        message.error(res.message);
        setOpen(true);
        
      }
    } else {
      console.error("Failed to fetch WorkspaceStatus");
    }

    form.resetFields();
  };
  // ปิด Modal สร้าง Workspace
  const handleCancel = () => {
    console.log('Clicked cancel button');
    setOpen(false);
    
  };
  // fileList image
  const normFile = (e: any) => {
    if (Array.isArray(e)) {
      return e;
    }
    setImage(e?.fileList[0])
    return e?.fileList;
  };
  
  
  //แสดง Date แบบกำหนด Format
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
  
    const dateObject = new Date(dateString);
    return dateObject.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  //เปิด Modal การแก้ไข
  const showEditModal = async (workspace: WorkspaceInterface) => {
    setEditingWorkspace(workspace);
    setEditModalOpen(true);
  
    try {
      if (workspace.ID !== undefined) {
        const fullWorkspace = await GetWorkspaceById(workspace.ID);
  
        if (fullWorkspace) {
         
          form.setFieldsValue({
            WorkspaceName: fullWorkspace.WorkspaceName,
            Description: fullWorkspace.Description,
            Image: [
              {
                uid: '-1',
                name: 'image.png',
                status: 'done',
                url: fullWorkspace.Image,
              },
            ],
          });
        } else {
          console.error("Failed to fetch full workspace data");
        }
      } else {
        console.error("Workspace ID is undefined");
      }
    } catch (error) {
      console.error("Error fetching full workspace data:", error);
    }
  };
  
  // ปิด
  const handleEditCancel = () => {
    setEditModalOpen(false);
    setEditingWorkspace(null);
    form.resetFields();
  };

  //แก้ไข Workspace
  const onEditFinish = async (values: WorkspaceInterface) => {
    values.Image = image?.thumbUrl;
  
    if (editingWorkspace && editingWorkspace.ID) {
      try {
        const [fullWorkspace, workspaceStatus] = await Promise.all([
          GetWorkspaceById(editingWorkspace.ID),
          editingWorkspace.WorkspaceStatusID
            ? GetWorkspaceStatusById(editingWorkspace.WorkspaceStatusID)
            : Promise.resolve(undefined), 
        ]);
  
        if (fullWorkspace && workspaceStatus) {
          // อัปเดตเฉพาะฟิลด์ที่ได้รับในแบบฟอร์ม
          fullWorkspace.WorkspaceName = values.WorkspaceName || fullWorkspace.WorkspaceName;
          fullWorkspace.Description = values.Description || fullWorkspace.Description;
          fullWorkspace.Image = values.Image || fullWorkspace.Image;
  
          fullWorkspace.WorkspaceStatus = workspaceStatus;
  
          const updateRes = await UpdateWorkspace(fullWorkspace);
  
          if (updateRes.status) {
            setWorkspaces((prevWorkspaces) =>
              prevWorkspaces.map((w) => (w.ID === editingWorkspace.ID ? fullWorkspace : w))
            );
  
            message.success("Workspace update successfully");
            setEditModalOpen(true);
            handleEditCancel();
          } else {
            message.error(updateRes.message);
            setEditModalOpen(false);
          }
        } else {
          console.error("Failed to fetch full workspace data or workspace status");
        }
      } catch (error) {
        console.error("Error fetching full workspace data or workspace status:", error);
      }
    }
  };
  
  // ลบ Workspace
  const handleDeleteWorkspace = (workspace: WorkspaceInterface | null) => {
    if (workspace) {

      updateWorkspaceStatus(workspace.ID, 3)
        .then(async () => {

          setWorkspaces((prevWorkspaces) =>
            prevWorkspaces.filter((w) => w.ID !== workspace.ID)
          );
  
          await DeleteWorkspaceByID(workspace.ID);

        })
        .catch((error) => {
          console.error("Error updating workspace status:", error);
          fetchData();
        });
    }
  };
  
 //ยืนยันการลบ Workspace
  const showConfirm = (workspace: WorkspaceInterface) => {
    confirm({
      title: 'Do you Want to delete this Workspace?',
      icon: <ExclamationCircleFilled />,
      okButtonProps: {
        className: 'custom-ok-button',        
      },
      onOk() {
        handleDeleteWorkspace(workspace);
      },
      onCancel() {
        console.log('Cancel');
      },
    });
  };

  //ยืนยันการปิดใช้งาน Workspace
  const showConfirmDisabled = async (workspace: WorkspaceInterface) => {
    try {
      const confirmResult = await new Promise((resolve) => {
        confirm({
          title: 'Do you Want to disable this Workspace?',
          icon: <ExclamationCircleFilled />,
          okButtonProps: {
            className: 'custom-ok-button',        
          },
          onOk() {
            resolve(true);
          },
          onCancel() {
            resolve(false);
          },
        });
      });

      if (confirmResult) {
        await updateWorkspaceStatus(workspace.ID, 2);
        
        // Manually update the UI by moving the closed workspace to the closedWorkspaces state
        setWorkspaces((prevWorkspaces) =>
          prevWorkspaces.filter((w) => w.ID !== workspace.ID)
        );

        // Add the closed workspace to closedWorkspaces state
        setClosedWorkspaces((prevClosedWorkspaces) => [...prevClosedWorkspaces, workspace]);
        await fetchData();
      }
    } catch (error) {
      console.error('Error confirming workspace disable:', error);
    }
  };

  //อัปเดต WorkspaceStatus
  const updateWorkspaceStatus = async (workspaceID: number | undefined, statusID: number) => {
    try {
      if (workspaceID === undefined) {
        console.error('Workspace ID is undefined');
        return;
      }

      // Fetch current workspace data
      const currentWorkspace = await GetWorkspaceById(workspaceID);

      if (currentWorkspace) {
        // Update WorkspaceStatusID to the new statusID
        currentWorkspace.WorkspaceStatusID = statusID;

        // Call the function to update the workspace
        await UpdateWorkspace(currentWorkspace);
        messageApi.open({
          type: 'success',
          content: 'Workspace has been disabled successfully.',
        });
      } else {
        console.error('Failed to fetch current workspace data');
      }
    } catch (error) {
      console.error('Error updating workspace status:', error);
    }
  };

  const fetchData = async () => {
    try {
      const allTeammates = await GetTeammates();
      setTeammate(allTeammates);
      // Fetch teams
      const listTeam = await GetAllTeamFromUserID(Number(userID));
      setTeams(listTeam);

      const Team = await GetTeams();
      setAllTeam(Team);
  
      // Fetch user's open workspaces
      const openWorkspaces = await ListUserWorkspaces({ userID: Number(userID), statusID: 1 });
      setWorkspaces(openWorkspaces);
  
      // Fetch user's closed workspaces
      const closedWorkspaces = await ListUserWorkspaces({ userID: Number(userID), statusID: 2 });
      setClosedWorkspaces(closedWorkspaces);
  
      
    } catch (error) {
      console.error("Error fetching workspace data:", error);
    }
  };
  
  useEffect(() => {
    fetchData();
  }, []);


  //เปิดใช้งาน Workspace
  const handleButtonClick = async (workspaceId: number | undefined) => {
    if (workspaceId !== undefined) {
      try {
        await updateWorkspaceStatus(workspaceId, 1);

        await fetchData();

        console.log(`Button clicked for workspace ID ${workspaceId}`);
      } catch (error) {
        console.error("Error updating workspace status:", error);
      }
    } else {
      console.error("Invalid workspace ID");
    }
  };


const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
  e.stopPropagation();

  const cardWorkspace = e.currentTarget.closest('.card-workspace');
  if (cardWorkspace) {
    const workspace = cardWorkspace as HTMLDivElement;
    if (workspace.classList.contains('expanded')) {
      workspace.style.transform = 'translateY(0)';
      workspace.classList.remove('expanded');
    } else {
      workspace.style.transform = 'translateY(-55px)';
      workspace.classList.add('expanded');
    }  
  }
};


  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content>
      <ConditionalNavbar/>
        <div style={{ padding: 24, minHeight: '100vh', background: "#1d2125" }}>
          <div className='cards-containerWs1'>
            <div className='card-syncify'>
              <span>Syncify Workspaces</span>
              <h1>Diverse Workspaces: Choose from a variety of workspaces tailored to different work styles.</h1>
              <h2>Aesthetic Customization: Customize your workspace to create an inspiring environment.</h2>
              <div className='box-1'></div>
              <div className='box-2'></div>
              <div className='box-3'></div>
            </div>
            <div className='card-syncifyimage'></div>
          </div>
          <div className='cards-containerWs2'>
            {workspaces.map((workspace: WorkspaceInterface, index) => (
              <div className='card-button motion-rise' style={stagger(index)} key={workspace.ID} >
                <div className='card-button-control'>
                  <button 
                    className='button-control disabled'
                    onClick={(e) => {
                      e.preventDefault();
                      showConfirmDisabled(workspace);
                    }}>
                    <CloseCircleFilled style={{marginRight:"5px"}}/>ปิดใช้งาน
                  </button>
                  <button 
                    className='button-control delete' 
                    onClick={(e) => {
                      e.preventDefault();
                      showConfirm(workspace);
                    }}>
                    <DeleteFilled style={{marginRight:"5px"}}/>ลบ
                    </button>
                  <button className='button-control edit' onClick={() => showEditModal(workspace)}>
                  <EditFilled style={{marginRight:"5px"}}/>แก้ไข
                  </button>
                  </div>
                  <div className={'card-workspace'} onClick={(e) => { e.stopPropagation(); workspace?.TeamID && workspace.ID && handleClickToMyProject(workspace?.TeamID,workspace.ID)}}>
                  <div className='container-workspace-image'>
                    {workspace.Image && (
                      <img src={workspace.Image} alt="Workspace Image" />
                    )}
                  </div>
                  <div className="workspace-info">
                    <h1>{workspace.WorkspaceName}</h1>
                    <h2>{workspace.Description}</h2>
                    <p><CalendarOutlined /> : {formatDate(workspace.WorkspaceCreatedDate)}</p>
                    <p>{workspace.WorkspaceStatus?.WorkspaceStatus || 'N/A'}</p>
                    <p>จำนวน Projects : {workspace.NumberOfProject}</p>
                  </div>
                  <EllipsisOutlined className='icon-setting' onClick={handleClick}/>
                </div>
              </div>
            ))}          
              <button className="card-Createworkspace" onClick={showModal}>
                <h1>+ Create New Workspace</h1>
              </button>
          </div>
          <div className='disbled-container'>
          {closedWorkspaces.length > 0 && (
                <button className="button-disbled" onClick={() => setShowClosedWorkspaces((prev) => !prev)}>
                  ดูพื้นที่ทำงานที่ถูกปิดทั้งหมด
                </button>
              )}
              {showClosedWorkspaces && closedWorkspaces.length > 0 && (
                <List
                  className='list-disbled'
                  header={<div className='header-workspace '>Workspaces</div>}
                  bordered
                  dataSource={closedWorkspaces}
                  renderItem={workspace => (
                    <List.Item key={workspace.ID}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h2 className='disbled-name'>{workspace.WorkspaceName}</h2>
                          <p className='disbled-status'>{workspace.WorkspaceStatus?.WorkspaceStatus}</p>
                        </div>
                        <button className='button-open' onClick={() => handleButtonClick(workspace.ID)}>
                          เปิดใหม่อีกครั้ง
                        </button>
                      </div>
                    </List.Item>
                  )}
                />
              )}
          </div>
        </div>
      </Content>

      {open && (
        <div className="custom-modal motion-fade">
          <div className="modal-content motion-rise">
            <h1>Create WorkSpace</h1>
            <Form
              form={form}
              name="basic"
              layout="vertical"
              onFinish={onFinishWorkspace}
              autoComplete="off"
              encType="multipart/form-data"
              style={{marginBottom:'20px'}}
            >
              <p className='label'>Name</p>
              <Form.Item
                name="WorkspaceName"
                initialValue={editingWorkspace?.WorkspaceName}              
              >
                <input className='input-Name'/>
              </Form.Item>
              <p className='label'>Description</p>
              <Form.Item  name="Description" initialValue={editingWorkspace?.Description} >
              <TextArea rows={4} style={{ width: '300px', border: '1px solid #9aa8b6', borderRadius: '3px', padding: '8px' ,backgroundColor: '#22272b',color:'#9aa8b6' ,marginBottom:'-10px'}} />
              </Form.Item>
              <p className='label'>Image</p>
              <Form.Item
                name="Image"
                valuePropName="fileList"
                getValueFromEvent={normFile}
              >
                <Upload maxCount={1} multiple={false} listType="picture-card">
                  <div>
                    <PlusOutlined style={{color:'#9aa8b6'}}/>
                    <div style={{ marginTop: 8 ,color:'#9aa8b6'}}>อัพโหลด</div>
                  </div>
                </Upload> 
              
              </Form.Item>
              <Form.Item
                name="TeamID"  
                rules={[{ required: true, message: 'Please select a team!' }]}
              >
                <select className='Workspace-select' value={teammate.TeamID} onChange={(e) => setSelectedTeamID(parseInt(e.target.value))}>
                <option value="" disabled selected>Select your team...</option>
                  {teams.map((team:TeammateInterface) => (
                    <option className='option' key={team.TeamID} value={team.TeamID} >
                      {team.Team?.TeamName}
                    </option>
                  ))}
                </select>
              </Form.Item>
            </Form>
            <button className='button-cancel' onClick={handleCancel}>Cancel</button>
            <button
              className="button-create"
              onClick={(event) => {
                event.preventDefault();
                form.validateFields()
                  .then(async (values: WorkspaceInterface) => {
                    await onFinishWorkspace(values);
                  })
                  .catch((errorInfo) => {
                    console.log("Validation failed:", errorInfo);
                  });
              }}
              style={{ marginLeft: 8, cursor: 'pointer' }}
            >
              {confirmLoading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {editModalOpen && (
        <div className="custom-modal motion-fade">
          <div className="modal-content motion-rise">
            <h1>Edit WorkSpace</h1>
            <Form
              form={form}
              name="editWorkspace"
              layout="vertical"
              onFinish={onEditFinish}
              autoComplete="off"
              encType="multipart/form-data"
              style={{marginBottom:'40px'}}
            >
              <p className='label'>Name</p>
              <Form.Item
                name="WorkspaceName"
                initialValue={editingWorkspace?.WorkspaceName}
                validateTrigger="onBlur"
              >
                <input className='input'/>
              </Form.Item>
              <p className='label'>Description</p>
              <Form.Item name="Description" initialValue={editingWorkspace?.Description}>
              <TextArea rows={4} style={{ width: '300px', border: '1px solid #9aa8b6', borderRadius: '3px', padding: '8px' ,backgroundColor: '#22272b',color:'#9aa8b6' ,marginBottom:'-10px'}} />
              </Form.Item>
              <p className='label'>Image</p>
              <Form.Item
                name="Image"
                valuePropName="fileList"
                getValueFromEvent={normFile}
              >
                <Upload 
                  maxCount={1} 
                  multiple={false} 
                  listType="picture-card"  
                  onRemove={async (file) => {
                    const result = await RemoveWorkspaceImage(editingWorkspace?.ID);

                    if (result) {
                      // message.success('File removed successfully');
                      return true; 
                    } else {
                      message.error('Failed to remove file');
                      return false; 
                    }
                  }}>
                  <div>
                  <PlusOutlined style={{color:'#9aa8b6'}}/>
                    <div style={{ marginTop: 8 ,color:'#9aa8b6'}}>อัพโหลด</div>
                  </div>
                </Upload> 
              </Form.Item>
              <button className="button-cancel" onClick={handleEditCancel} style={{marginLeft: '50px'}}>Cancel</button>
              <button
                className="button-update"
                onClick={(event) => {
                  event.preventDefault();
                  form.validateFields()
                  .then(async (values: WorkspaceInterface) => {
                  await onEditFinish(values);
                })
                  .catch((errorInfo) => {
                    console.log("Validation failed:", errorInfo);
                  });
                }}
                style={{ marginLeft: 8, cursor: 'pointer' }}
              >
                {confirmLoading ? 'Updating...' : 'Update'}
              </button>
            </Form>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Workspace;