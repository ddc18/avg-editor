import { CursorData, MenuSetData, PreferenceData, TextStyleData } from './modalType';

interface ClickData {
  id: string;
  name: string;
  url: string;
  size: number;
  time: number;
  width: number;
  height: number;
}

interface SoundData {
  id: string;
  name: string;
  url: string;
  size: number;
  time: number;
}

interface OptionDefaultData {
  id: string;
  name: string;
  url: string;
  size: number;
  time: number;
  width: number;
  height: number;
}

interface OptionData {
  default: OptionDefaultData;
  click: ClickData;
  hover: ClickData;
  lineHeight: number;
  number: number;
  isSound: boolean;
  sound: SoundData;
  volume: number;
}

interface BtnData {
  default: OptionDefaultData;
  click: ClickData;
  hover: ClickData;
  volume: number;
  isSound: boolean;
  sound: SoundData;
}

interface Data {
  option: OptionData;
  btn: BtnData;
  confirmBtn: BtnData;
}

interface ConfigState {
  dialogTextData: TextStyleData;
  textBoxTextData: TextStyleData;
  optionTextData: TextStyleData;
  data: Data;
  menuSetData: MenuSetData;
  videoSetData: VideoSetData;
  preferenceData: PreferenceData;
  cursorData: CursorData;
}

type VideoChildrenData = {
  show: boolean;
  default: ClickData;
  click: ClickData;
  hover: ClickData;
  position: {
    x: number;
    y: number;
  };
  seconds?: number;
}
interface VideoSetData {
  playButton: VideoChildrenData;
  pauseButton: VideoChildrenData;
  skipButton: VideoChildrenData;
  forwardButton: VideoChildrenData;
  backwardButton: VideoChildrenData;
  progressBar: {
    show: boolean;
    bg: {
      default: ClickData;
    };
    fg: {
      default: ClickData;
    };
    handler: {
      default: ClickData;
      click: ClickData;
    };
    position: {
      x: number;
      y: number;
    }
  }
}

type VideoCommonData = {
  effectType: string;
  duration: number;
  autoHideSeconds: number;
}

export type  {
  ClickData,
  ConfigState,
  VideoChildrenData,
  VideoSetData,
  VideoCommonData
}