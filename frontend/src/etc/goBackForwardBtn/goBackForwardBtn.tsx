import { Button } from 'antd';
import {ArrowLeftOutlined, ArrowRightOutlined} from '@ant-design/icons';
import React from 'react'
import { useNavigate } from 'react-router-dom';

function GoBackForwardBtn() {
  const navigate = useNavigate();
  return (
    <div className=' flex flex-row'>
    <Button onClick={() => navigate(-1)} style={{color: "white", margin: "10px"}} type="text" icon={<ArrowLeftOutlined />}></Button>
    <Button onClick={() => navigate(+1)} style={{color: "white", margin: "10px"}} type="text" icon={<ArrowRightOutlined />}></Button>
    </div>
  )
}

export default GoBackForwardBtn;