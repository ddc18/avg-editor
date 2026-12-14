import React, { CSSProperties, ReactNode } from 'react';

type TextAlign = "left" | "right" | "center" | "justify";

interface TabsMoudleProps {
  setIsEdit: any;
}

interface SelectOption<T> {
  value: T;
  label: string;
  index?: number;
}

interface TabsTreeProps {
  tabActiveKey: string;
  setTabActiveKey: any;
  editUITree: Function;
}

interface RichTextProps {
  myText: string;
  textStyleOptions: CssStyleData & SelectOption<string>[];
  flag: string;
  myStyle: any;
  customStyleMap: any;
  editorOnChange: any;
  editorOnBlur?: any;
  lineHeight?: number;
  setThatData?: any;
  myNameText?: string;
  myNameTextBlur?: any;
  add?: Function;
}

interface PreviewComponentProps {
  children: any;
  parentLayerOptions: any;
  textStyleOptions: SelectOption<string>[];
  previewList: EventItem[]; 
  // thatMyData?: RenderItem;
  thatMyKey?: string;
  focusEvent?: any;
}

type FontStyleMap = {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  fontStyle: string;
  color: string;
  textAlign: string;
  lineHeight: number;
  textShadow: string;
  WebkitTextStroke: string;
}

type CssStyleData = {
  name: string;
  color: string; 
  font: string; 
  fontSize: number; 
  italic: boolean; 
  shadowPos: { x: number; y: number; }; 
  shadowColor: string; 
  strokeWidth: number; 
  strokeColor: string; 
}

type ModalProps = Readonly<{
  open: boolean;
  onOk: (_value?: any) => void;
  onCancel: () => void;
  confirmLoading?: boolean;
  gamePublishRes?: any;
  link?: string;
}>

type ImgSelectProps = {
  id: string;
  name: string;
  url: string; 
  size: number;
  time: number;
  width: number; 
  height: number;
  spineId?:string;
}

type UploadModalProps = Readonly<{
  selectImg?: (_value: ImgSelectProps, _flag: number) => void;
  setFlag?: any;
  flag: number;
  groupNameList?: string[];
  groupSelectName?: string;
  open: boolean;
  onOk: (_value?: any, _value2?: any) => void;
  onCancel: () => void;
  selectSpine?: boolean;
}>

interface DefaultRes {
  data: any;
  message: number;
  success: boolean
}
interface GroupChildrenItem {
  id: string;
  size: number;
  time: number;
  url: string;
  name: string;
  spineId?: string;
}

interface GroupItem<T> {
  id?: string;
  label: string;
  children: T[];
}

interface TabData {
  key: string;
  title: string;
  children?: TabData[];
  /**背景图片url */
  bg?: string;
  /**是否为默认对话框 */
  isDefault?: boolean;
  /**是否为游戏封面UI */
  isCover?: boolean;
  /**是否为商城主页面 */
  isHostMall?:boolean;
}

interface VarTableDataType {
  catalogId: string;
  id: string;
  key: string;
  numberValue: number;
  randMax: number;
  randMin: number;
  stringValue: string;
  comment: string;
  valueType: number;
  flag: number;
}

interface ArrayTableDataType {
  catalogId: string;
  id: string;
  // key: string;
  numberValue: number;
  randMax: number;
  randMin: number;
  stringValue: string;
  comment: string;
  valueType: number;
  flag: number;
}

interface ArrayMoreData {
  valueType: number;
  maxCount: number;
}

interface CodemodeProps {
  // codeValue: string;
  // setCodeValue: any;
  selectNode: TabData;
  tabActiveKey: string;
  // isLoading: boolean
}

interface MyDraggableProps {
  setData?: any;
  data?: any;
  myStyle?: any;
  children?: React.ReactNode; 
  draggableFlag?: boolean;
  myClassName: string;
  myBoxStyle?: any;
  draggableStop?: any;
  focusEvent?: Function;
  scale?: number;
}
 
interface DraggableorResizeProps extends MyDraggableProps {
  isEqualResize?: boolean;
  focusEvent?: Function;
}

interface AddLayerData {
  key: string;
  myType: string;
  tab: {
    com_type: string;
    name: string
  }
  node: {
    active: boolean;
    index: number;
    activeDrags: number;
    position: {
      x: number; y: number
    };
    layer: string;
  }
  transform: {
    anchor: {
      x: number;
      y: number
    };
    size: {
      width: number;
      height: number;
    };
  }
  in_node_name: string;
  isBlockEvent: boolean;
}

/**层选项列表,data为层或滚动视窗node数据 */
export type ParentLayerOptions = (SelectOption<string> & {data?:AddLayerData | ScrollViewData})[]
export type ParentChatOptions = SelectOption<string>[];

interface ModulesProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
}

interface ScrollViewProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
  textStyleOptions: SelectOption<string>[];
  previewList: EventItem[];
}

interface AddLayerProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
  previewList: EventItem[];
  textStyleOptions: any[];
}

interface AddPicProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
  partVarOptions: any;
  previewList: EventItem[];
  textStyleOptions: any[];
  bodyArr: { label: string; value: string }[];
}

interface TextStyleData {
  key: string;
  myType: string;
  name: string;
  font: string;
  bold: boolean;
  italic: boolean;
  fontSize: number;
  color: string;
  speed: number;
  textAlignValue: string;
  lineHeight: number;
  strokeColor: string;
  strokeWidth: number;
  shadowColor: string;
  shadowPos: {
    x: number;
    y: number
  }
}

interface TextStyleProps<T> extends ModalProps {
  data: T;
  // setData: any;
}

interface FontControlProps {
  data: TextStyleData;
  setData: any;
  viewFlag?: boolean;
  noLineHeight?: boolean;
  noSpeed?: boolean;
  noTextAlign?: boolean;
}

interface ImageData {
  key: string;
  myType: string;
  in_node_name: string;
  tab: { 
    com_type: string; 
    name: string 
  };
  node: {
    active: boolean;
    position: { x: number; y: number };
    scale: { x: number; y: number };
    rotation: { z: number };
    layer: string;
    index: number;
    active_condition: { condition_func: string };
  };
  transform: {
    size: { width: number; height: number };
    anchor: { x: number; y: number }
  };
  sprite: {
    sizeMode: string;
    type: string;
    opacity: number;
    horizontalFlip: boolean;
    verticalFlip: boolean;
    res_id: string;
    name?: string;
    isBg: boolean;
    isLoop: boolean;
    rigidBody: string;
  };
  isBlockEvent: boolean;
}
interface TextBoxData {
  key: string;
  myType: string;
  in_node_name: string;
  tab: { com_type: string; name: string };
  node: {
    active: boolean;
    position: { x: number; y: number };
    rotation: { z: number };
    layer: string;
    index: number;
    active_condition: { condition_func: string };
  };
  transform: {
    size: { width: number; height: number };
    anchor: { x: number; y: number };
  };
  label: {
    string: string;
    horizontalAlign: string;
    verticalAlign: string;
    spacing: number;
  };
}
interface TextBoxProps<T> extends ModalProps {
  data: T;
  setData: any;
  parentLayerOptions: any;
  textStyleOptions: any;
  previewList: EventItem[];
  add: Function;
  partVarOptions: any;
}
interface ButtonData {
  key: string;
  myType: string;
  in_node_name: string;
  tab: { com_type: string; name: string };
  node: {
    active: boolean;
    scale: { x: number; y: number };
    position: { x: number; y: number };
    rotation: { z: number };
    layer: string;
    index: number;
    onClick: any;
    isSound: boolean;
    click_sound_resId: string;
    click_sound_volume: number;
    active_condition: { condition_func: string };
  };
  transform: {
    size: { width: number; height: number };
    anchor: { x: number; y: number };
  };
  button: {
    //普通状态下按钮所显示的 图片资源id
    nRes_id: string;
    nName?: string;
    pRes_id: string;
    pName?: string;
    hRes_id: string;
    hName?: string;
    //按钮文本内容
    content: string;
    //按钮文本样式名字
    contentStyle: string;
  };
  isAlphaHit: boolean;
}
interface AddButtonProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: any;
  textStyleOptions: any;
  functionOptions: any;
  previewList: EventItem[];
  addFunction: Function;
  add: Function;
  partVarOptions:any;
}

interface EditBoxItem {
  node: {
    position: {
      x: number; y: number
    };
  }
  transform: {
    size: {
      width: number;
      height: number;
    };
  }
  editBox: {
    inputStyle: string;
    placeholder: string;
    minLength: number;
    maxLength: number;
    var_valueOrArray: number;
    var_typeName: string;
    var_groupName: string;
    var_valueName: string;
    var_valueType: number;
    saveValueFunc: string;
  }
}

interface EditBoxButton {
  node: {
    position: {
      x: number; y: number
    };
    scale: { x: number; y: number; };
    onClick: string;
  }
  transform: {
    size: {
      width: number;
      height: number;
    };
  }
  button: {
    nRes_id: string;
    nName?: string;
    pRes_id: string;
    pName?: string;
    hRes_id: string;
    hName?: string;
  }
}
interface InputModuleData {
  key: string;
  myType: string;
  tab: {
    com_type: string;
    name: string
  }
  node: {
    active: boolean;
    index: number;
    position: {
      x: number; y: number
    };
    rotation: { z: number; };
    layer: string;
  }
  errorTipStyle: string;
  transform: {
    anchor: {
      x: number;
      y: number
    };
    size: {
      width: number;
      height: number;
    };
  }
  in_node_name: string;
  editBoxGroup: EditBoxItem[];
  confirmButton: EditBoxButton;
}

interface InputModuleProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: any;
  textStyleOptions: any;
  partVarOptions: any;
  previewList: EventItem[];
  functionOptions: any;
  addFunction: Function;
}

interface SelectVarProps extends ModalProps {
  selectVar: any;
  partVarOptions: any;
  /**指定显示变量类型 */
  designateVarType?:string;
  /**指定数值或字符变量 */
  valueType?:number;
  flag?: string;
}

interface SelectArrayProps extends ModalProps {
  selectArr: any;
}

interface SelectVarOrArrProps extends ModalProps {
  selectVar: any;
  selectArr: any;
}

interface AddPartVarData {
  key: string;
  myType: string;
  name: string;
  type: number;
  value: string | number;
}
interface AddPartVarProps<T> extends ModalProps {
  data: T;
}

export type VarOperationDataChildren = {
  type: number;             //1=变量 2=数组 3=固定值
  operation: string;
  typeGroup: string;        //分组名称 数组名称
  typeKey: number | string; //变量名称 数组索引或变量索引
  // valueType: number;        //值的类型 1=数值 2=字符
  varTypeName: string;      //1=普通 2=永久 3=系统
}

interface VarOperationData {
  key: string;
  myType: string,
  data: VarOperationDataChildren[]
}

interface VarOperationProps<T> extends ModalProps {
  data: T;
  partVarOptions: any;
}

type CountArr = {
  type: number;     // 1=变量 2=数组 3=固定值/字符
  typeGroup: string;        //分组名称 数组名称
  typeKey: number | string; //变量名称 数组索引或变量索引
  // valueType: number;        //值的类型 1=数值 2=字符
  varTypeName: string;      //1=普通 2=永久 3=系统
}

interface FunOperationData {
  myType: string;
  key: string;
  handleType: string;
  type: number;             // 1=变量 2=数组 3=固定值/字符
  typeGroup: string;        //分组名称 数组名称
  typeKey: number | string; //变量名称 数组索引或变量索引
  // valueType: number;        //值的类型 1=数值 2=字符
  varTypeName: string;      //1=普通 2=永久 3=系统
  minValue: number;
  maxValue: number;
  countArr: CountArr[],
}

interface GetValueData {
  key: string;
  myType: string;
  handleType: string;
  type: number;             // 1=变量 2=数组 3=固定值/字符
  typeGroup: string;        //分组名称 数组名称
  typeKey: number | string; //变量名称 数组索引或变量索引
  // valueType: number;        //值的类型 1=数值 2=字符
  varTypeName: string;       //1=普通 2=永久 3=系统
  valueType: string;        // 时间戳 年月日时分秒
  isReturnLocal: boolean;
}

type ConditionChildrenData = {
  leftType: number;                 // 1=变量 2=数组 3=固定值/字符
  leftTypeGroup: string;        //分组名称 数组名称
  leftTypeKey: number | string; //变量名称 数组索引或变量索引
  leftVarTypeName: string;      // 1=普通 2=永久 3=系统
  operator: number;
  rightType: number;
  rightTypeGroup: string;
  rightTypeKey: number | string;
  rightVarTypeName: string;
}

type OptionsIfData = {
  key: string;
  code: string;
  children: never[];
  btnText: string;
  conditionType: number;
  data: IfData[];
}

type IfData = {
  children: ConditionChildrenData[];
  conditionType: number;
}
type BranchData = {
  key: string;
  code: string;
  children: EventItem[];
  btnText: string;
  conditionType: number;
  data: IfData[]
}
type ElseItemData = {
  key: string;
  code: string;
  children: EventItem[];
  data: boolean;
}

interface ConditionData {
  key: string;
  myType: string;
  ifBranch: BranchData;
  elIfBranch: BranchData[];
  elseBranch: ElseItemData;
}

interface ConditionModalProps<T> extends ModalProps {
  data: T;
  partVarOptions: any;
}

interface SetConditionModalProps<T> extends ModalProps {
  data: T;
  partVarOptions: any;
  flag: number;
}

type FunctionParams = {
  key: string;
  value: string;
  type: number;
}

interface FunctionData {
  key: string;
  myType: string;
  name: string;
  params: FunctionParams[],
  children: EventItem[]
}
interface FunctionProps<T> extends ModalProps {
  data: T;
}

type OpenDialogData = {
  key: string;
  myType: string;
  isLink: boolean;
  name: string;
  res_id: string;
  bottom: {
    node: {
      position: { x: number; y: number; }
    };
    transform: {
      size: { width: number; height: number; }
    };
  };
  hasBg: boolean;
  bg: {
    sprite: {
      opacity: number;
      res_id: string;
    };
    node: {
      position: { x: number; y: number; };
      //组件层级
      index: number;
    };
    transform: {
      size: { width: number; height: number; }
    };
    isAlphaHit: boolean;
  };
  hasRoleName: boolean;
  roleNameBG: {
    sprite: {
      opacity: number;
      res_id: string;
    };
    node: {
      position: { x: number; y: number };
      //组件层级
      index: number;
    };
    transform: {
      size: { width: number; height: number; }
    };
  };
  roleNameContent: {
    label: {
      string: string;
      font: string;
      fontSize: number;
      color: string;
      isBold: boolean;
      isItalic: boolean
    };
    node: {
      position: { x: number; y: number; };
      //组件层级
      index: number;
    };
    transform: {
      size: { width: number; height: number; }
    }
  };
  hasRoleAvatar: boolean;
  roleAvatar: {
    sprite: {
      opacity: number;
      res_id: string;
    },
    node: {
      position: { x: number; y: number; };
      //组件层级
      index: number;
    };
    transform: {
      size: { width: number; height: number }
    };
  };
  dialogContent: {
    label: {
      string: string;
      horizontalAlign: string;
      verticalAlign: string;
      spacing: number;
    };
    node: {
      position: { x: number; y: number; };
      //组件层级
      index: number;
    };
    transform: {
      size: { width: number; height: number; }
    };
  },
  dialogType: string;
  audio_id: string;
  audio_volume: number;
  roleType: string;
  roleSpine: {
    node: {
      position: { x: number; y: number };
      scale: { x: number, y: number};
      //组件层级
      index: number;
    };
    skeleton: {
      skinData: { action_name: string; upFunc: string }[];
      animationData: string[];
      type: number;
      timeScale: number;
      loopCount: number;
      playDelay: number;
      opacity: number;
      horizontalFlip: boolean;
      verticalFlip: boolean;
      res_id: string;
    }
  };


  hasHideBtn: boolean;
  hideDialogBtn: {
    node: {
      position: { x: number; y: number };
      scale: { x: number; y: number };
    };
    transform: {
      anchor: { x: number; y: number }
    };
    button: {
      //对话框打开时按钮状态
      content: string;
      contentStyle: string;
      nRes_id: string;
      pRes_id: string;
      hRes_id: string;
      //对话框隐藏时按钮状态
      content2: string;
      nRes_id2: string;
      pRes_id2: string;
      hRes_id2: string;
    }
  };

  hasAutoBtn: boolean;
  autoRunBtn: {
    node: {
      position: { x: number; y: number };
      scale: { x: number; y: number };
    };
    transform: {
      anchor: { x: number; y: number }
    };
    button: {
      //功能未启用
      content: string;
      contentStyle: string;
      pRes_id: string;
      nRes_id: string;
      hRes_id: string;
      //功能已启用
      content2: string;
      nRes_id2: string;
      pRes_id2: string;
      hRes_id2: string;
    };
  };
}
interface OpenDialogProps<T> extends ModalProps {
  data: T;
  partVarOptions: any;
  textStyleOptions: any;
  parentLayerOptions: any;
  previewList: EventItem[];
  add: Function;
}

interface CloseDialogData {
  myType: string;
  name: string;
  key: string;
  effectType: string;
  duration: number;
}

interface InsertPlotProps<T> extends ModalProps {
  data: T;
  // flag: string;
}

interface InsertPlotData extends GameModalData {
  effectType: string;
  duration: number;
  to_resId: string;
}

interface GameModalData {
  myType: string;
  name: string;
  key: string;
}
interface GameModalProps<T> extends ModalProps {
  data: T
}

interface LogicalLockData extends GameModalData {
  productId: string;
}

interface WhileData extends GameModalData {
  ifBranch: BranchData
}

interface WhileProps<T> extends ModalProps {
  data: T,
  partVarOptions: any;
}

interface ExitGameData {
  myType: string;
  key: string;
  in_node_name: string;
  tab: { name: string; };
  node: {
    position: { x: number; y: number; };
    rotation: { z: number };
    scale: { x: number; y: number; };
    index: number;
    active: boolean;
    active_condition: { condition_func: string };
  };
  transform: {
    size: { width: number; height: number; };
    anchor: { x: number; y: number; };
  };
  button: {
    nRes_id: string;
    nName?: string;
    pRes_id: string;
    pName?: string;
    hRes_id: string;
    hName?: string;
  },
  isAlphaHit: boolean;
}
  
interface ExitGameProps<T> extends ModalProps {
  data: T,
  parentLayerOptions: any;
  textStyleOptions: SelectOption<string>[];
  previewList: EventItem[];
  partVarOptions:any;
}

interface ChangeLayerData extends GameModalData {
  target_name: string;
  indexTo: number;
}

interface ChangeLayerProps<T> extends ModalProps {
  data: T,
  handlecomArr: any;
}

interface ToggleLayerData extends GameModalData {
  canskip: boolean,
  duration: number,
  target1: string,
  target2: string
}

interface ToggleLayerProps<T> extends ModalProps {
  data: T;
  handlecomArr: any;
  textStyleOptions:SelectOption<string>[];
  parentLayerOptions:ParentLayerOptions;
  previewList:EventItem[];
}

type NumericalBarChildrenData = {
  obj: string;
  key: any;
}

interface NumericalBarData extends GameModalData {
  in_node_name: string;
  tab: { name: string; };
  node: {
    active: boolean;
    position: { x: number; y: number; };
    rotation: { z: number };
    scale: { x: number; y: number; };
    index: number;
  };
  transform: {
    size: { width: number; height: number; };
    anchor: { x: number; y: number; }
  };
  sprite: {
    res_id: string;
  };
  minNum?: NumericalBarChildrenData;
  maxNum?: NumericalBarChildrenData;
  num?: NumericalBarChildrenData;
  min_func?: NumericalBarChildrenData;
  max_func?: NumericalBarChildrenData;
  num_func?: NumericalBarChildrenData;
}

interface NumericalBarProps<T> extends ModalProps {
  parentLayerOptions: any;
  data: T;
  partVarOptions: any;
  textStyleOptions: SelectOption<string>[];
  previewList: EventItem[];
}

interface CustomStyleMap {
  [key: string]: {
    value: string;
    label: string;
  } & TextStyleData;
}

type OptionData = {
  node: {
    position: { x: number; y: number; };
    active_condition: { 
      condition?: string; 
      condition_func?: string; 
    };
    onClick: string;
  };
  transform: {
    size: { width: number; height: number; };
    anchor: { x: number; y: number; };
  };
  button: {
    nRes_id: string;
    pRes_id: string;
    hRes_id: string;
    richContent: string;
  };
  productId: string;
}
type OptionsGroupTimerData = {
  time: number;
    styleType: number;
    progress_ResId: string;
    progress_bg_ResId: string;
    node: {
      position: { x: number; y: number; };
    };
    transform: {
      size: { width: number; height: number; }
    };
    fontSize: number;
    color: string;
    overFunc: string;
}

interface OptionsGroupData extends GameModalData {
  in_node_name: string;
  tab: { name: string; };
  node: {
    position: { x: number; y: number; };
    rotation: { z: number };
    index: number;
  };
  transform: {
    size: { width: number; height: number; };
    anchor: { x: number; y: number; };
  }
  isUseTimer: boolean;
  timer: OptionsGroupTimerData;
  isSound: boolean;
  click_sound_resId: string;
  click_sound_volume: number;
  optionGroup: OptionData[];
  isAlphaHit: boolean;
}

interface OptionsGroupProps<T> extends ModalProps {
  data: T;
  functionOptions: any;
  textStyleOptions: any;
  parentLayerOptions: any;
  partVarOptions: any;
  previewList: EventItem[];
  add: Function;
}

interface BuyGoodsData extends GameModalData {
  in_node_name: string;
  tab: { name: string; };
  node: {
    position: { x: number; y: number; };
    rotation: { z: number };
    scale: { x: number; y: number; };
    active: boolean;
    index: number;
    active_condition: { condition_func: string }
  };
  transform: {
    size: { width: number; height: number; };
    anchor: { x: number; y: number; };
  };
  button: {
    nRes_id: string;
    nName?: string;
    pRes_id: string;
    pName?: string;
    dRes_id: string;
    dName?: string;
    hRes_id: string;
    hName?: string;
  };
  productId: string;
  isAlphaHit: boolean;
}

interface BuyGoodsProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: any;
  textStyleOptions: SelectOption<string>[];
  previewList: EventItem[];
  partVarOptions:any;
}

interface BindGoodsProps extends ModalProps {
  setSelectGood: any;
  goodsList: any;
}

interface HandleFunctionData extends GameModalData {
  params: {
    type: number;
    value: number | string;
  }[];
  handleType: number;
}

interface HandleFunctionProps<T> extends ModalProps {
  data: T;
}

interface HandleUIData extends GameModalData {
  handleType: string;
  uiId: string;
  showData: {
    type: number;
  };
}

interface HandleUIProps<T> extends ModalProps {
  data: T;
}

interface GlobalMusicData extends GameModalData {
  res_id: string;
  volume: number;
  effectType: string;
  duration: number;
}

interface GlobalMusicProps<T> extends ModalProps {
  data: T;
}

interface DelGlobalMusicData extends GameModalData {
  effectType: string;
  duration: number;
}

interface DelGlobalMusicProps<T> extends ModalProps {
  data: T;
}

interface AudioData extends GameModalData {
  name: string;
  res_id: string;
  volume: number;
  effectType: string;
  duration: number;
  loop: boolean;
}

interface AudioProps<T> extends ModalProps {
  data: T;
}

interface DelAudioData extends GameModalData {
  name: string;
  effectType: string;
  duration: number;
}

interface DelAudioProps<T> extends ModalProps {
  data: T;
  audioArr: any;
}

interface HandleVolumeData extends GameModalData {
  name: string;
  volume: number;
  duration: number;
}

interface HandleVolumeProps<T> extends ModalProps {
  data: T;
  audioArr: any;
}

interface HandleAudioData extends GameModalData {
  name: string;
}

interface HandleAudioProps<T> extends ModalProps {
  data: T;
  audioArr: any;
}

type FrameEvent = {
  eventName: string;
  time: number;
  event: string;
}
interface VideoData extends GameModalData {
  name: string;
  res_id: string;
  volume: number;
  canskip: number;
  loop: boolean;
  in_node_name: string;
  index: number;
  myIsAwait: boolean;
  frame_events: FrameEvent[];
}

interface VideoProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
  functionOptions: any;
  addFunction: () => void;
}

interface ShowOrHiddenData extends GameModalData {
  target_name: string;
  effectType: string;
  duration: number;
  canskip: boolean;
  myType:string;
  key: string;
}

interface EffectModalProps<T> extends ModalProps {
  data: T;
  handlecomArr: any;
}

type MoudleItem = {
  name: ModalType;
  label: string;
  flag?: string;
}

interface ViewComponentProps {
  children?: React.ReactNode;
  item: any;
  canMove?: boolean;
  movePos?:{x:number,y:number}
  // eslint-disable-next-line no-unused-vars
  onPosChange?:(pos:{x:number,y:number})=>void;
  itemStyle?:CSSProperties;
  onGetImgs?:Function;
}


interface PreviewProps {
  // isEdit?: boolean;
  children?: ReactNode;
  list: EventItem[];
  textStyleOptions: any[];
  parentLayerOptions: ParentLayerOptions;
  // thatMyData?: RenderItem;
  thatMyKey?: string;
  actControl?: {
    name: string[];
    hiddenOther?:boolean;
    movePos?: { x: number, y: number };
    // eslint-disable-next-line no-unused-vars
    onMove?: (pos: { x: number, y: number }) => void;
    moveScale?: number
  };
}

type Points = ("n" | "nw" | "w" | "sw" | "ne" | "s" | "e" | "se")[];

interface AutoPlayModalProps extends ModalProps {
  data: AutoRunButtonData | { key: string; tab: {name: string;} };
  parentLayerOptions: any;
  textStyleOptions: any[];
  previewList: EventItem[];
  partVarOptions:any;
  addTextStyle:()=>void;
}
interface AutoRunButtonData {
    myType: string;
    key: string;
    in_node_name: string;
    tab: {
      //组件名字
      name: string
    };
    node: {
      /**是否显示 */
      active: boolean;
      //位置
      position: { x: number; y: number };
      rotation: { z: number };
      scale: { x: number; y: number; };
      //组件层级
      index: number;
      //是否启用音效
      isSound: boolean;
      //音效资源
      click_sound_resId: string;
      //音量大小
      click_sound_volume: number;
      active_condition: { condition_func: string};
    };
    transform: {
      //组件锚点
      anchor: { x: number; y: number },
      size: { width: number; height: number },
    };
    button: {
      content: string;
      content2: string;
      contentStyle:string;
      //正常态
      nRes_id: string;
      nName?: string;
      //点击态
      pRes_id: string;
      pName?: string;
      //悬停态
      hRes_id: string;      
      hName?: string;
      nRes_id2: string;
      nName2?: string;
      hRes_id2: string;
      hName2?: string;
      pRes_id2: string;
      pName2?: string;
    };
    //默认状态
    switch: boolean;
    isAlphaHit: boolean;
}

interface FlickerData {
  myType: string;
  key: string;
  num:number;
  r: number;
  g: number;
  b: number;
  //透明度（0~100）
  opacity: number;
  //持续时间
  duration: number;
  //是否可跳过
  canskip: boolean;
}

interface ShakeScreenData {
  myType: string;
  key: string;
  //震动强度
  strength: number;
  //震动速度
  speed: number;
  //最小震动角度
  minAngle: number;
  //最大震动角度
  maxAngle: number;
  //震动结束方式
  shakeOverType: string;
  //持续时间（毫秒）
  duration: number;
  canskip:boolean;
}

interface CodeInfoProps {
  currentPlotTotal: number;
  codeLen?: number;
  plotKey: string;
  children?: React.ReactNode;
}

type CommentData = {
  myType: string;
  key: string;
  value: string;
}
interface CommentModalProps<T> extends ModalProps {
  data: T
}

type CreateChatData = {
  myType: string;
  key: string;
  in_node_name: string;
  tab: { name: string };
  node: {
    active: boolean;
    position: { x: number; y: number };
    index: number;
  };
  transform: {
    //组件锚点
    anchor: { x: number; y: number },
    size: { width: number; height: number },
  };
  sort: string;
}
interface CreateChatModalProps<T> extends ModalProps {
  data: T;
  parentLayerOptions: ParentLayerOptions;
  previewList: EventItem[];
  textStyleOptions: any[];
}

type CreateMessageData = {
  myType: string;
  key: string;
  in_node_name: string;
  //消息ID
  tab: { name: string; };
  //气泡位置（Left Right Middle）
  mode: string;
  //发射动画（Normal MoveInTop MoveInBottom MoveInLeft MoveInRight FadeIn）
  effect: string;
  //持续时间（秒）
  duration: number;
  //是否有角色名
  hasRoleName: boolean;
  //角色名
  roleName: string;
  //角色名样式
  roleNameStyle: string;
  //是否有角色头像
  hasRoleAvatar: boolean;
  //头像资源ID
  roleAvatarResId: string;
  //气泡类型（Text Pic）
  type: string;
  //文字气泡背景颜色
  bgColor: string;
  //文字气泡背景不透明度
  bgOpacity: number;
  //文字气泡内容
  content: string;
  //图片气泡资源ID
  picResId: string;
  //图片气泡缩放比例
  picScale: number;
  //是否阻断
  canBlock: boolean;
  //是否去除间距
  isCompact: boolean;
  //气泡点击事件
  onClick: string;
}
interface CreateMessageModalProps<T> extends ModalProps {
  data: T;
  parentChatOptions: ParentChatOptions;
  previewList: EventItem[];
  textStyleOptions: any;
  parentLayerOptions: ParentLayerOptions;
  add: Function;
  functionOptions: any;
  addFunction: Function;
}

type ChatControlData = {
  myType: string;
  key: string;
  name: string;
  effect: string;
  duration: number;
}
interface ChatControlModalProps<T> extends ModalProps {
  data: T;
  chatArr: CreateChatData[];
}

type MessageClearData = {
  myType: string;
  key: string;
  name: string;
  id: string;
}
interface MessageClearModalProps<T> extends ModalProps {
  data: T;
  messageArr: any[];
}

type CreateWorldData = {
  myType: string;
  key: string;
  name: string;
  gravity: { x: number; y: number; };
  damping: number;
}
type PhysicsEngineAction = 
  | { type: "SET_FIELD"; field: string; value: any }
  | { type: "SET_NESTED_FIELD"; path: string[]; value: any }
  | { type: "SET_ALL_FIELDS"; payload: Partial<CreateBodyData> };
interface CreatePhysicsEngineModalProps<T> extends ModalProps {
  data: T;
}
interface CreateShapeProps<T> extends ModalProps {
  data: T;
  bodyArr: { label: string; value: string }[];
}

type CreateBodyData = {
  myType: string;
  key: string;
  tab: {name: string };
  type: string;
  model: string;
  width: number;
  height: number;
  radius: number;
  start: { x: number; y: number };
  end: { x: number; y: number };
  mass: number;
  linearVelocity: { x: number; y: number; };
  angularVelocity: number;
}

type CreateShapeData = {
  myType: string;
  key: string;
  tab: {name: string};
  type: string;
  width: number;
  height: number;
  radius: number;
  start: { x: number; y: number };
  end: { x: number; y: number };
  body: string;
  offset: { x: number; y: number };
  restitution: number;
  friction: number;
  collisionType: string;
  group: number;
  layer: number;
}

export interface MoveToData {
  myType: string;
  key: string;
  name: string;
  //对象名
  target_name: string;
  //目标位置
  toPos: { x: number; y: number };
  //运动方式函数
  ease: string;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}

export interface ScaleToData {
  myType: string;
  key: string;
  name: string;
  //对象名
  target_name: string;
  //目标位置
  toScale: { sx: number; sy: number };
  //运动方式函数
  ease: string;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}

export interface RotateToData {
  myType: string;
  key: string;
  name: string;
  //对象名
  target_name: string;
  //目标度数
  rotationTo: number;
  //运动方式函数
  ease: string;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}

export interface OpacityToData {
  myType: string;
  key: string;
  name: string;
  //对象名
  target_name: string;
  //目标透明度
  opacityTo:number;
  //运动方式函数
  ease: string;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}
export interface FilterData {
  myType: string;
  name: string;
  key: string;
  //对象名
  target_name: string;
  type: string;
  //模糊半径/系数（类型为灰度化时，可省略）
  args: 10;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}

export interface ChangeMaskData {
  myType: string;
  name: string;
  key: string;
  //对象名
  target_name: string;
  //红色
  r: number;
  //绿色
  g: number;
  //蓝色
  b: number;
  //透明度
  opacity: number;
  //持续时间（单位毫秒）
  duration: number;
  //是否允许跳过
  canskip: boolean;
}

export interface FlipData {
  myType: string;
  name: string;
  key: string;
  //对象名
  target_name: string;
  //是否水平翻转
  horizontalFlip:boolean,
  //是否垂直翻转
  verticalFlip:boolean
}

export interface DelayData {
  myType: string;
  name: string;
  key: string;
  //持续时间（单位毫秒）
  duration: number,
}

export interface ScrollViewData {
  myType: string;
  key: string;
  //所属层
  in_node_name: string;
  tab: {
    //类型（必须）
    com_type: string;
    //名字
    name: string;
  },
  node: {
    //是否可见
    active: boolean;
    //位置
    position: { x: number; y: number; z: number; },
    //UI层（必须，否则看不见）
    layer: string;
    //层级
    index: number;
  },
  transform: {
    //可视范围
    size: { width: number; height: number; },
    //锚点
    anchor: { x: number; y: number; }
  },
  scrollView: {
    //是否水平滚动
    horizontal: boolean;
    //是否垂直滚动
    vertical: boolean;
  },
  content_Tf: {
    //内容范围
    size: { width: number; height: number; }
  }
  content_pos: {
    //内容范围位置
    position: { x: number; y: number; z: number; }
  }
}

export interface VarDisplayData {
  myType: string;
  key: string;
  //所属层
  in_node_name: string;
  //组件名
  tab: { name: string; },
  node: {
    //是否可见
    active: boolean;
    //位置
    position: { x: number; y: number; z: number; };
    rotation: { z: number; };
    //层级
    index: number;
    active_condition: { condition_func: string };
  },
  transform: {
    //大小
    size: { width: number; height: number; },
    //锚点
    anchor: { x: number; y: number; }
  },
  label: {
    //必须（cocos所需）
    global_style_name: string;
    //文本水平对齐
    horizontalAlign: string;
    //文本垂直对齐
    verticalAlign: string;
    //行距
    spacing: number;
    //文本样式
    style: string;
  },
  //变量或公式绑定
  // bindFunc: { upAny: string; }
  varUpFunc: string
}

export interface AddMouseListenerData {
  myType: string;
  key: string;
  //监听对象名
  target_name: string;
  //监听类型
  mouseType: string;
  //监听回调
  listener: string;
  option: {
    dragRange: number;
    dragDirection: string;
  }
}

/**创建粒子数据类型 */
export interface CreateParticleData {
  myType: string;
  key: string;
  //名字
  name: string;
  //效果类型 Rain Wind Snow Fire
  type: string;
  //图片资源ID
  res_id: string;
  //所属层
  in_node_name: string;
  //层级
  index: number;
  //粒子总数（设置可以同时出现在这个事件中的粒子总数量，最大1000个）
  totalParticles: number;
  //生命周期（粒子从出生到死亡的时间，最小0s，最多999s）
  life: {
    //基准值
    base: number;
    //偏移值
    var: number;
  };
  //喷发速度（设置每秒钟从出生点喷发粒子数量，最快999999）
  emissionRate: number;
  //发射角度（设置粒子出生时的发射角度，范围为0-360°）
  shootAngle: {
    base: number;
    var: number;
  };
  //移动速度（设置粒子沿发射运动的速度，正数为向前发射，负数为向后发射，最小值-99999，最大值99999）
  moveSpeed: {
    base: number;
    var: number;
  };
  //持续时间（用于控制粒子效果的播放时长，负数表示永久播放，非负数表示粒子的播放时间，最小-1s，最大999s）
  duration: number;
  //粒子出生位置
  position: {
    xBase: number;
    xVar: number;
    yBase: number;
    yVar: number;
  };
}

/**创建spine数据类型 */
export interface CreateSkeletonData {
  myType: string;
  key: string;
  in_node_name: string;
  tab: { name: string };
  node: {
      active: true;
      position: { x: number; y: number };
      scale: { x: number; y: number};
      index: number;
      active_condition: { condition_func: string },
  };
  skeleton: {
      skinData: { action_name: string; upFunc: string }[];
      animationData:string[];
      type:number;
      timeScale:number;
      loopCount:number;
      playDelay:number;
      opacity:number;
      horizontalFlip: boolean;
      verticalFlip: boolean;
      res_id: string;
      destroyOnFinish: boolean;
  },
  transform: {
    anchor: {
      x: number;
      y: number;
    };
  }
}

/**更改spine数据类型 */
export interface ChangeSpineData {
  myType: string;
  key: string;
  target_name: string;
  data: {
    skeleton: {
      //动画名称数组
      animationData: string[];
      //播放模式 0：顺序播放  1：乱序播放
      type: number;
      //播放速度
      timeScale: number;
      //循环次数
      loopCount: number;
      //延迟时间
      playDelay: number;
    }
  }
}

/**环境设置滑动条 */
export interface CreateSpecialSlider{
  myType: string;
  key: string;
  in_node_name: string;
  tab: { name: string };
  node: {
      position: { x: number; y: number; };
      rotation:{ z: number };
      scale: { x: number; y: number };
      index: number;
  };
  transform: {
      size: { width: number; height: number };
      anchor: { x: number; y: number }
  };
  sprite: {
      //背景图
      res_id:  string;
  };
  handle_button: {
      //正常态
      nRes_id: string;
      //点击态
      pRes_id: string;
      //悬停态
      hRes_id: string;
  };
  progress_sprite:{
      //前景图
      res_id: string
  };
  //滑动条类型
  slider_type: string;
}

export interface VideoControlData{
  myType: string;
  key: string;
}

export interface TextUpdateData{
  myType: string;
  key: string;
}

export interface CreateCheatDetectData{
  myType: string;
  key: string;
  conditionId:string;
}

export interface ApplyForceData{
  myType: string;
  key: string;
  //刚体名
  name: string;
  //冲量
  force: { x: number; y: number };
  //偏移重心
  offset: { x: number; y: number };
  //角阻尼
  angularDamping: number;
}

export interface ApplyImpulseData{
  myType: string;
  key: string;
  //刚体名
  name: string;
  //冲量
  force: { x: number; y: number };
  //偏移重心
  offset: { x: number; y: number };
  //角阻尼
  angularDamping: number;
}

export interface SetVelocityData{
  myType: string;
  key: string;
  //刚体名
  name: string;
  //冲量
  vel: { x: number; y: number };
}


export interface SetAngVelData{
  myType: string;
  key: string;
  //刚体名
  name: string;
  angVel: number;
}

export interface CreateCollisionHandlerData{
  myType: string;
  key: string;
  /**碰撞类型1 */
  type1: string;
  /**碰撞类型2 */
  type2: string;
  /**碰撞开始 */
  beginFunc: string;
  /**碰撞分离 */
  endFunc: string;
  /**碰撞之前 */
  preSolveFunc: string;
  /**碰撞时 */
  postSolveFunc: string
}

export interface AddPostStepHandlerData {
  myType: string;
  key: string;
  func: string;
}

type EventItem = AddLayerData 
  | TextStyleData 
  | ImageData 
  | TextBoxData
  | ButtonData 
  | InputModuleData 
  | AddPartVarData 
  | VarOperationData 
  | FunOperationData 
  | GetValueData 
  | ConditionData 
  | FunctionData 
  | OpenDialogData 
  | CloseDialogData 
  | InsertPlotData 
  | GameModalData 
  | LogicalLockData 
  | WhileData 
  | ChangeLayerData 
  | ExitGameData
  | ToggleLayerData 
  | NumericalBarData 
  | OptionsGroupData 
  | BuyGoodsData 
  | HandleFunctionData 
  | HandleUIData 
  | GlobalMusicData
  | DelGlobalMusicData
  | AudioData
  | DelAudioData
  | HandleVolumeData
  | HandleAudioData
  | VideoData
  | AutoRunButtonData
  | FlickerData
  | ShakeScreenData
  | MoveToData
  | ScrollViewData
  | VarDisplayData
  | AddMouseListenerData
  | CreateSkeletonData
  | ChangeSpineData
  | CreateSpecialSlider
  | CreateChatData
  | VideoControlData
  | TextUpdateData
  | ApplyForceData
  | ApplyImpulseData
  | SetVelocityData
  | SetAngVelData
  | CreateCollisionHandlerData
  | AddPostStepHandlerData
  ;

type RenderItem = AddLayerData 
| ImageData 
| TextBoxData
| ButtonData 
| InputModuleData
| OpenDialogData 
| NumericalBarData 
| OptionsGroupData 
| BuyGoodsData 
| AutoRunButtonData
| ScrollViewData
| VarDisplayData
| ExitGameData
| BuyGoodsData
;

  type ModalType = | 'Layer'
| 'TextStyle'
| 'AddPic'
| 'AddBtn'
| 'TextBox'
| 'InputModule'
| 'AddPartVar'
| 'VarOperation'
| 'FunOperation'
| 'GetValue'
| 'Condition'
| 'Function'
| 'OpenDialog'
| 'CloseDialog'
| 'InsertPlot'
| 'InsertPlot$as_display'
| 'InsertPlot$as_jump'
| 'RestartGame'
| 'ExitGame'
| 'LogicalLock'
| 'While'
| 'BreakWhile'
| 'ChangeLayer'
| 'ToggleLayer'
| 'NumericalBar'
| 'OptionsGroup'
| 'BuyGoods'
| 'HandleFunction'
| 'HandleUI'
| 'GlobalMusic'
| 'DelGlobalMusic'
| 'Audio'
| 'DelAudio'
| 'HandleVolume'
| 'HandleAudio'
| 'Video'
| 'Shake'
| 'Flicker'
| 'AutoPlay'
| 'Disappeared'
| 'Move'
| 'Scale'
| 'Rotate'
| 'Transparent'
| 'Filter'
| 'Mask'
| 'Roll'
| 'ShowOrHidden'
| 'StopShake'
| 'Delay'
| 'ScrollView'
| 'VarDisplay'
| 'MouseListener'
| 'ui_createParticle'
| 'Skeleton'
| 'act_changeSpine'
| 'ui_createSpecialSlider'
| 'GameLock'
| 'Comment'
| 'CreateChat'
| 'CreateMessage'
| 'ChatControl'
| 'MessageClear'
| 'videoControl'
| 'textUpdate'
| 'CreateWorld'
| 'CreateBody'
| 'CreateShape'
| 'applyForce'
| 'applyImpulse'
| 'setVelocity'
| 'setAngVel'
| 'createCollisionHandler'
| 'addPostStepHandler'
| 'createCheatDetect'
;

interface EventListProps {
  myUpdateEventItem: Function;
  list: EventItem[];
  handleModifyEvent: Function;
  itemClick: Function;
  listItemActive: (EventItem | number)[];
  expandFlag: boolean;
}

interface BindGoodsTableColumns {
  key: string;
  order: number;
  name: string;
  goodId: string;
}

/** 作品菜单设置数据类型  */
interface MenuSetData {
  gameMenu: {
    /** 是否显示菜单（在剧情中的时候） */
    show: boolean,
    /** 普通状态下按钮所显示的 图片资源 */
    default: ImgSelectProps,
    /** 按下状态时按钮所显示的 图片资源url */
    click: ImgSelectProps,
    /**悬停按钮 */
    hover: ImgSelectProps,
    /** 本地坐标系下的坐标 */
    position: { x: number, y: number, z: number },
    /** 点击按钮打开的UI */
    openUI: { from: string, name: string, id: string }
  },
  /** 平台菜单设置数据  */
  platformMenu: {
    /** 是否显示菜单（在剧情中的时候） */
    show: boolean,
    /** 普通状态下按钮所显示的图片资源 */
    default: ImgSelectProps,
    /**悬停按钮 */
    hover: ImgSelectProps,
    /** 按下状态时按钮所显示的图片资源 */
    click: ImgSelectProps,
    /** 本地坐标系下的坐标 */
    position: { x: number, y: number, z: number },
  }
}

/** 使用偏好设置数据类型  */
export interface PreferenceData {
  /**命令块折叠展开 */
  blockOpen: boolean;
  plotTreeOpen: boolean;
}

/**光标设置数据类型 */
export interface CursorData {
  pageChange: ImgSelectProps;
  waitClick: ImgSelectProps;
}

/**对比条件对象 */
export interface CheatCondition {
  id:string;
  name:string;
  condition:string;
  edit?:boolean;
}

/**资源对象类型 */
export type ResourceInfo = ImgSelectProps

export type {
  MoudleItem,
  TabsMoudleProps,
  RichTextProps,
  PreviewComponentProps,
  ModalType,
  SelectOption,
  TabsTreeProps,
  FontStyleMap,
  CssStyleData,
  TextAlign,
  ModalProps,
  ImgSelectProps,
  UploadModalProps,
  FontControlProps,
  GroupItem,
  GroupChildrenItem,
  DefaultRes,
  TabData,
  CodemodeProps,
  Points,
  DraggableorResizeProps,
  MyDraggableProps,
  AddLayerData,
  AddLayerProps,
  ModulesProps,
  TextStyleData,
  TextStyleProps,
  ImageData,
  EventItem,
  AddPicProps,
  TextBoxProps,
  TextBoxData,
  CustomStyleMap,
  ButtonData,
  AddButtonProps,
  VarTableDataType,
  ArrayTableDataType,
  ArrayMoreData,
  EditBoxItem,
  InputModuleData,
  InputModuleProps,
  SelectVarProps,
  AddPartVarData,
  AddPartVarProps,
  SelectArrayProps,
  SelectVarOrArrProps,
  VarOperationData,
  VarOperationProps,
  FunOperationData,
  GetValueData,
  ConditionData,
  ElseItemData,
  ConditionModalProps,
  SetConditionModalProps,
  ConditionChildrenData,
  BranchData,
  EventListProps,
  CountArr,
  FunctionData,
  FunctionProps,
  OpenDialogData,
  OpenDialogProps,
  CloseDialogData,
  InsertPlotProps,
  InsertPlotData,
  GameModalData,
  LogicalLockData,
  GameModalProps,
  WhileData,
  WhileProps,
  ExitGameData,
  ExitGameProps,
  ChangeLayerData,
  ChangeLayerProps,
  ToggleLayerData,
  ToggleLayerProps,
  NumericalBarData,
  NumericalBarChildrenData,
  NumericalBarProps,
  OptionData,
  OptionsGroupTimerData,
  OptionsGroupData,
  OptionsGroupProps,
  BuyGoodsData,
  BuyGoodsProps,
  HandleFunctionData,
  HandleFunctionProps,
  BindGoodsTableColumns,
  BindGoodsProps,
  HandleUIData,
  HandleUIProps,
  MenuSetData,
  GlobalMusicData,
  GlobalMusicProps,
  DelGlobalMusicData,
  DelGlobalMusicProps,
  AudioData,
  AudioProps,
  DelAudioData,
  DelAudioProps,
  HandleVolumeData,
  HandleVolumeProps,
  HandleAudioData,
  HandleAudioProps,
  VideoData,
  VideoProps,
  AutoRunButtonData,
  AutoPlayModalProps,
  FlickerData,
  ShakeScreenData,
  ShowOrHiddenData,
  EffectModalProps,
  ScrollViewProps,
  ViewComponentProps,
  PreviewProps,
  IfData,
  OptionsIfData,
  RenderItem,
  CodeInfoProps,
  CommentData,
  CommentModalProps,
  CreateChatData,
  CreateChatModalProps,
  CreateMessageData,
  CreateMessageModalProps,
  ChatControlData,
  ChatControlModalProps,
  MessageClearData,
  MessageClearModalProps,
  CreateWorldData,
  CreateBodyData,
  CreateShapeData,
  PhysicsEngineAction,
  CreatePhysicsEngineModalProps,
  CreateShapeProps,
}
