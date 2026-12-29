
import {ProjectSettingInterface} from "../../../interfaces/Iproject_setting"
import {BackgroundInterface} from "../../../interfaces/Ibackground"
import {FontInterface} from "../../../interfaces/Ifont"

const apiUrl = "https://api.syncify.life"
//const apiUrl = "https://api.syncify.life";


  async function UploadBackground(data: BackgroundInterface) {
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    };
  
    let res = await fetch(`${apiUrl}/backgrounds`, requestOptions)
      .then((response) => response.json())
      .then((res) => {
        console.log(res); // ตรวจสอบค่าที่ได้รับจาก API
        if (res.data) {
          return { status: true, message: res.data };
        } else {
          return { status: false, message: res.error };
        }
      });
  
    return res;
  }

  async function ListBackground(): Promise<BackgroundInterface[]> {
    try {
      const response = await fetch(`${apiUrl}/backgrounds`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
  
      if (!response.ok) {
        throw new Error(`Failed to fetch background data. Status: ${response.status}`);
      }
  
      const data = await response.json();
      const backgrounds = data.data;
  
      return backgrounds as BackgroundInterface[];
    } catch (error) {
      console.error("Error while fetching background data:", error);
      throw error;
    }
  }

  
  async function ListFont(): Promise<FontInterface[]> {
    try {
      const response = await fetch(`${apiUrl}/fonts`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
  
      if (!response.ok) {
        throw new Error(`Failed to fetch font data. Status: ${response.status}`);
      }
  
      const data = await response.json();
      const fonts = data.data;
  
      return fonts as FontInterface[];
    } catch (error) {
      console.error("Error while fetching font data:", error);
      throw error;
    }
  }
  
 
 
  async function GetBackgroundBySettingID(settingID: number): Promise<BackgroundInterface | null> {
    try {
      const requestOptions = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      };
    
      const response = await fetch(`${apiUrl}/background/bySettingID/${settingID}`, requestOptions);
    
      if (!response.ok) {
        throw new Error(`Failed to fetch background data. Status: ${response.status}`);
      }
    
      const data = await response.json();
      return data.data as BackgroundInterface;
    } catch (error) {
      console.error("Error fetching background data:", error);
      return null;
    }
  }
  
  async function GetFontBySettingID(settingID: number): Promise<FontInterface | null> {
    try {
      const requestOptions = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      };
    
      const response = await fetch(`${apiUrl}/font/bySettingID/${settingID}`, requestOptions);
    
      if (!response.ok) {
        throw new Error(`Failed to fetch font data. Status: ${response.status}`);
      }
    
      const data = await response.json();
      return data.data as FontInterface;
    } catch (error) {
      console.error("Error fetching font data:", error);
      return null;
    }
  }
  
  async function DeleteBackgroundUpload(backgroundID: number): Promise<{ status: boolean; message: string }> {
    try {
      const requestOptions = {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      };
  
      const response = await fetch(`${apiUrl}/backgrounds/${backgroundID}`, requestOptions);
      const data = await response.json();
  
      if (response.ok) {
        return { status: true, message: "BackgroundUpload deleted successfully" };
      } else {
        return { status: false, message: data.error || "Failed to delete BackgroundUpload" };
      }
    } catch (error) {
      console.error("Error deleting BackgroundUpload:", error);
      return { status: false, message: "An error occurred while deleting BackgroundUpload" };
    }
  }

  export {
    ListBackground,
    UploadBackground,
    ListFont,
    GetBackgroundBySettingID,
    GetFontBySettingID,
    DeleteBackgroundUpload
  };