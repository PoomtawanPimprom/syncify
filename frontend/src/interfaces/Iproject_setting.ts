import { BackgroundInterface } from './Ibackground'; 
import {FontInterface} from './Ifont'

export interface ProjectSettingInterface {
    ID?: number;
    BackgroundID?: number;
    ColorCode?: BackgroundInterface;
    BackgroundUpload?: BackgroundInterface;
    FontID?: number;
    Font?: FontInterface;
}
