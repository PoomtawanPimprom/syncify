import React, { useState , useEffect } from 'react';
import './ProjectSetting.css';
import { Button, Select, message, Form, Upload } from 'antd';
import { CloseOutlined, UploadOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  ListBackground,
  ListFont,
  UploadBackground,
  DeleteBackgroundUpload,
  GetBackgroundBySettingID,
  GetFontBySettingID
} from '../../services/http/projectsetting/setting';
import { GetProjectById } from '../../services/http/project/project';
import { apiFetch, apiUrl } from '../../services/http/client';
import { BackgroundInterface } from '../../interfaces/Ibackground';
import { FontInterface } from '../../interfaces/Ifont';
import { RcFile } from 'antd/lib/upload/interface';
import { ProjectSettingInterface } from "../../interfaces/Iproject_setting";

function ProjectSetting({ projectId, showModal, onClose }: { projectId: number, showModal: boolean, onClose: any }){
  const [showSetting, setShowSetting] = useState(true);
  const [backgrounds, setBackgrounds] = useState<BackgroundInterface[]>([]);
  const [fonts, setFonts] = useState<FontInterface[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [selectedBackgroundID, setSelectedBackgroundID] = useState<number | undefined>(undefined);
  const [selectedFontID, setSelectedFontID] = useState<number | undefined>(undefined);
  const [hasCreatedSetting, setHasCreatedSetting] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  


  const toggleSetting = () => {
    setShowSetting(!showSetting);
  };

  const closeSetting = () => {
    onClose();
  };

  const beforeUpload = async (file: RcFile) => {
    setFile(file);
    const reader = new FileReader();
    
    const onloadendPromise = new Promise<void>((resolve) => {
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
      setImageUrl(reader.result as string);
      resolve();
      };
    });
    
    reader.readAsDataURL(file);
    
    await onloadendPromise;
    
    return true; 
  };
    
  const onFinishBackgroundUpload = async (values: BackgroundInterface) => {

    values.BackgroundUpload = imageUrl || undefined;

    console.log('Received JSON:', values);
    let res = await UploadBackground(values);
    if (res.status) {
      message.success("Upload Background Successfully");
      const updatedBackgroundList = await ListBackground();
      setBackgrounds(updatedBackgroundList);
    } else {
      message.error(res.message);
    }
  };

  useEffect(() => {
    if (imageUrl) {
      onFinishBackgroundUpload(form.getFieldsValue());
    }
  }, [imageUrl]);

    
  const handleBackgroundClick = async (backgroundId: number) => {
    const selectedBackground = backgrounds.find(bg => bg.ID === backgroundId);
    const contentElement = document.querySelector('.content') as HTMLElement;

    if (contentElement && selectedBackground) {
      if (selectedBackground.BackgroundUpload) {
        contentElement.style.width = '100%';
        contentElement.style.height = '86.6%';
        contentElement.style.backgroundImage = `url(${selectedBackground?.BackgroundUpload})`;
        contentElement.style.backgroundSize = 'cover';
        contentElement.style.backgroundPosition = 'center';
        contentElement.style.backgroundColor = 'transparent';

      } else {
        contentElement.style.backgroundImage = 'none';
        contentElement.style.backgroundImage = `linear-gradient(10deg, ${selectedBackground.ColorCode?.[0] || ''} 0%, ${selectedBackground.ColorCode?.[1] || ''} 100%)`;
        
      }

      setSelectedBackgroundID(backgroundId);
    }
  };
  
    useEffect(() => {
    const headerElement = document.querySelector('.m-3') as HTMLElement;
  
    if (headerElement && selectedFontID !== undefined) {
      headerElement.style.fontFamily = fonts.find(font => font.ID === selectedFontID)?.Font || '';
      
    }
  }, [selectedFontID, fonts]);
  

    const onFinishCreateSetting = async (data: ProjectSettingInterface) => {
      

    data.FontID = selectedFontID;
    data.BackgroundID = selectedBackgroundID;

    try {
      const response = await apiFetch(`${apiUrl}/createSettings?projectId=${projectId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
    
      const res = await response.json();
    
      if (response.ok) {
        messageApi.open({
          type: 'success',
          content: 'Create setting successful',
        });
        setHasCreatedSetting(true);
      } else {
        messageApi.open({
          type: 'error',
          content: res.message || res.error || 'Unknown error',
        });
      }
    } catch (error) {
      console.error('Error while creating setting:', error);
      messageApi.open({
        type: 'error',
        content: 'Error while creating setting',
      });
    }
}

const onFinishUpdateSetting = async (data: ProjectSettingInterface) => {
  const projectId = localStorage.getItem("projectId");
  if (!projectId) {
    console.error("projectId not found");
    return;
  }

  data.FontID = selectedFontID;
  data.BackgroundID = selectedBackgroundID;

  try {
    const response = await apiFetch(`${apiUrl}/updateSetting?projectId=${projectId}`, {
      method: "PATCH",  
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const res = await response.json();
    console.log('API Result:', res); 
    if (response.ok) {
      messageApi.open({
        type: 'success',
        content: 'Update setting successful',
      });
      setHasCreatedSetting(true);
    } else {
      messageApi.open({
        type: 'error',
        content: res.message || res.error || 'Unknown error',
      });
    }
  } catch (error) {
    console.error('Error while updating setting:', error);
    messageApi.open({
      type: 'error',
      content: 'Error while updating setting',
    });
  }
}

useEffect(() => {
  async function fetchBackgrounds() {
    const backgroundList = await ListBackground();
    setBackgrounds(backgroundList);
  }

  async function fetchFonts() {
    try {
      const fontList = await ListFont();
      setFonts(fontList);
    } catch (error) {
      console.error('Error while fetching font data:', error);
    }
  }

  // Load what is currently saved, so that changing only the font (or only the
  // background) still submits both. Opening the page must never write anything.
  const fetchProjectSetting = async () => {
    const project = await GetProjectById(projectId);
    const settingID = project?.ProjectSettingID;
    if (!settingID) return;

    // Setting 1 is the default row shared by every new project.
    setHasCreatedSetting(settingID !== 1);
    const [background, font] = await Promise.all([
      GetBackgroundBySettingID(settingID),
      GetFontBySettingID(settingID),
    ]);
    setSelectedBackgroundID(background?.ID);
    setSelectedFontID(font?.ID);
  };

  fetchProjectSetting();
  fetchBackgrounds();
  fetchFonts();
}, []);

const onFinishCreateOrUpdateSetting = async (data: ProjectSettingInterface) => {
  if (hasCreatedSetting) {
    onFinishUpdateSetting(data);
  } else {
    onFinishCreateSetting(data);
  }
}
const handleDeleteBackground = async (e: React.MouseEvent<HTMLButtonElement>, backgroundID: number) => {
  e.stopPropagation(); 

  try {
    const deleteResult = await DeleteBackgroundUpload(backgroundID);
    if (deleteResult.status) {
      message.success(deleteResult.message);
      const updatedBackgroundList = await ListBackground();
      setBackgrounds(updatedBackgroundList);
    } else {
      message.error(deleteResult.message);
    }
  } catch (error) {
    console.error("Error deleting background:", error);
    message.error("An error occurred while deleting background");
  }
};

  if (!showModal) return null;

  return (
    
    <div >
      <div className={`setting-project ${showSetting ? 'show' : 'hidden'}`}>
        <div className='setting-content'>
          <h2>Settings</h2>
          <CloseOutlined onClick={closeSetting} className="close-Setting" />
          <p>Project background</p>
        </div>
        <div className="card-color_container ">
          {backgrounds.slice(0, 9).map((background) => (
            <button
              key={background.ID}
              className="card-color"
              style={{ backgroundColor: background.ColorCode?.[0] }}
               onClick={() => background.ID && handleBackgroundClick(background.ID)}
            ></button>
          ))}
        </div>
        <div className='line'></div>
        <div className="images-container">
          <Upload name="backgroundUpload" showUploadList={false} beforeUpload={beforeUpload}>
            <button className='upload-background'>+</button>
          </Upload>
          {backgrounds.slice(10).map((background) => (
            <Button
              key={background.ID}
              className="image-background"
              style={{ backgroundImage: `url(${background.BackgroundUpload})` }}
              onClick={() => background.ID && handleBackgroundClick(background.ID)}
            >
              <button className='button-DeleteBackground' onClick={(e) => background.ID !== undefined && handleDeleteBackground(e, background.ID)}>
                  ลบ<DeleteOutlined />
              </button>
            </Button>
            ))}
        </div>
        <div className='font-container '>
          <p>Font</p>
          <select className="setting-project-select" value={selectedFontID} onChange={(e) => setSelectedFontID(parseInt(e.target.value))}>
            {fonts.map((font) => (
              <option key={font.ID} value={font.ID}>
                {font.Font}
              </option>
            ))}
          </select>
        </div>
        <button className='button-save' onClick={() => onFinishCreateOrUpdateSetting(form.getFieldsValue())}>
          <span className='save-text'>Save change</span>
        </button>
      </div>
    </div>
  );
}

export default ProjectSetting;

