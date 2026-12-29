import React, { useState } from 'react'

import './CardSlider.css'


import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
 

import { ProjectInterface } from '../../../interfaces/IProject';
import { ProjectCreateModal } from './ProjectCreateModal';
import { useNavigate } from 'react-router-dom';
import { WorkspaceInterface } from '../../../interfaces/Iworkspace';
import { stagger } from '../../../motion';

const CardSlider = ({projectData, isRecent, workspaceData}: {projectData:ProjectInterface[], isRecent: boolean, workspaceData:WorkspaceInterface[]}) => {

  const [showProjectCreateModal, setShowProjectCreateModal] = useState(false);
  const handleOnClose = () => setShowProjectCreateModal(false);
  const navigate = useNavigate()

  const OpenProject = (project:ProjectInterface) => {
    console.log("project")
    console.log(project)
    localStorage.setItem("projectId",String(project.ID))
    if (localStorage.getItem('projectId') == undefined) {
      console.log('undefined projectId')
    }else{
      navigate(`/projectPage`, {state: {projectID:project.ID},});
    }
    
  }

  return (
    <>
    <div className='flex flex-wrap pt-[63px] pb-20 gap-5 mx-auto '>
      {/* <Slider {...settings}> */}
        {!isRecent? <div onClick={() => setShowProjectCreateModal(true)} className='motion-lift bg-[#384148] hover:bg-gradient-to-tl to-[#384148] from-[#455058] w-[230px] h-[130px] rounded-lg cursor-pointer border  border-[#5b6572] '>
          <div className='flex justify-center items-center gap-4 mt-[25%] text-white '>
            <p>Create</p>
          </div>
        </div> : null}

        {projectData.map((item, index) => (
          <div onClick={() => OpenProject(item)} style={stagger(index)} className='project-button motion-rise motion-lift w-[230px] h-[130px]   rounded-lg cursor-pointer' key={item.ID}>
            <div className='p-4 text-xl text-white font-medium  '>
              <h1 className='font-semibold overflow-hidden'>{item.ProjectName}</h1>
            </div>
          </div>
        ))}
      
    </div>
    <ProjectCreateModal onClose={handleOnClose} visible={showProjectCreateModal} workspaceData={workspaceData}/>
    </>

  )
}

export default CardSlider;