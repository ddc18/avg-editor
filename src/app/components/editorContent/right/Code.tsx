'use client'

import style from '../page.module.scss';
import { Tabs, Button, Flex, message, Spin, Dropdown, ThemeConfig, ConfigProvider } from 'antd';
import { MenuProps } from 'antd';
import { 
  PlusOutlined,
  DeleteOutlined,
  RollbackOutlined
} from '@ant-design/icons';
import  
  // React, 
  { useContext, useState, useRef, useEffect, useCallback, useMemo, CSSProperties } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import EventList from './EventList';
import * as Components from '../../modulePopup';
import type { 
  CodemodeProps,
  EventItem, 
  AddLayerData, 
  TextStyleData, 
  ImageData,
  TextBoxData, 
  ButtonData,
  InputModuleData,
  AddPartVarData,
  VarOperationData,
  FunOperationData,
  GetValueData,
  ConditionData,
  FunctionData,
  OpenDialogData,
  CloseDialogData,
  InsertPlotData,
  LogicalLockData,
  WhileData,
  ExitGameData,
  ChangeLayerData,
  ToggleLayerData,
  NumericalBarData,
  OptionsGroupData,
  BuyGoodsData,
  HandleFunctionData,
  HandleUIData,
  ModalType,
  GlobalMusicData,
  AudioData,
  DelAudioData,
  VideoData,
  SelectOption,
  AutoRunButtonData,
  FlickerData,
  ShakeScreenData,
  ShowOrHiddenData,
  MoveToData,
  ScaleToData,
  RotateToData,
  OpacityToData,
  ChangeMaskData,
  FilterData,
  FlipData,
  DelayData,
  ScrollViewData,
  VarDisplayData,
  AddMouseListenerData,
  CreateParticleData,
  CreateSkeletonData,
  ChangeSpineData,
  CreateSpecialSlider,
  CommentData,
  CreateChatData,
  VideoControlData,
  ChatControlData,
  CreateMessageData,
  MessageClearData,
  TextUpdateData,
  CreateWorldData,
  CreateBodyData,
  CreateShapeData,
  ApplyForceData,
  ApplyImpulseData,
  SetVelocityData,
  SetAngVelData,
  CreateCollisionHandlerData,
  AddPostStepHandlerData,
  CreateCheatDetectData,
} from '@/types/modalType';
import { 
  createUuid, 
  allTransFromCodeFn,
  updateEventList,
  getNameArrFn,
  getObjNameFn,
  findParentNodeByKey,
  findElementsUntilKey,
  firstFindElementsUntilKey,
  astFn,
  insertUniqueName,
  getTagContent,
  astToObjFn,
 } from '@/common/index';
import {
  previewComponents,
  hasChildrenComponents,
} from '@/common/variable';
import { 
  audioDefaultData, CreateBodyDefaultData, CreateChatDefaultData, CreateMessageDefaultData, createParticleDefaultData, CreateShapeDefaultData, createSkeletonDefaultData, createSpecialSliderDefaultData, imageDefaultData, layerDefaultData, videoDefaultData 
} from '@/common/defaultData';
import * as transformCodeFn from '@/common/objTransFromCode';
import {
  resourcesMoudle,
  controlMoudle,
  effectMoudle,
  logicalMoudle,
  allMoudle,
  triggerModule,
  highModule
} from '@/common/config';
import SelectComponentModal from './modal/SelectComponentModal';
import MyCodeMirror from '../../codeMirror';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import { removeEditData, setEditCanUseMaterial, setEditPlotId } from '@/lib/features/edit/editSlice';
import { updateExpandedKeys } from '@/lib/features/eventList/eventListSlice';
import type { RootState } from "@/lib/store";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';
import Preview from './preview/Preview';
import { useSize } from 'ahooks'
import CodeInfo from './codeInfo';
import { exportCurrentPlayBookEventName, useMaterialEventName } from '@/common/event';
import {
  hasIndexComponents,
  moveHandleComponents,
  scaleHandleComponents,
  filterHandleComponents,
} from '@/common/variable';
import ArrayHistory from '@/common/ArrayHistory';
import { 
  getFavorListApi,
  addFavorItemApi,
  deleteFavorItemApi,
  getCodeApi,
  editCodeApi
} from '@/app/api/code';

const eventHistory = new ArrayHistory<EventItem>();

export default function Code(props: CodemodeProps) {
  const { selectNode, tabActiveKey } = props;
  const dispatch = useAppDispatch();
  const expandedKeysRx = useAppSelector((state: RootState) => state.eventList.expandedKeys);
  const { insertEvents } = useAppSelector(state => state.edit)
  const gameInfo = useAppSelector(state=>state.info.info);
  const gameSize=useAppSelector(state=>state.info.gameSize)
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  const text = useContext(LanguageContext);
  const [myCodeValue, setMyCodeValue] = useState('');
  const [myIsLoading, setMyIsLoading] = useState(false);
  const [modeFlag, setModeFlag] = useState(0);
  const [modalState, setModalState] = useState<{
    // eslint-disable-next-line no-unused-vars
    [key in ModalType]?: boolean;
  }>({});
  
  const [list, setList] = useState<EventItem[]>([]);
  const [errorLines, setErrorLines] = useState<number[]>([]);
  const [listItemActive, setListItemActive] = useState<any[]>([-1]);
  const [isEdit, setIsEdit] = useState(false);
  const [extraEdit, setExtraEdit] = useState({
    value: '',
    isEdit: false
  });
  const [expandFlag, setExpandFlag] = useState(true);

  const [oftenMoudel, setOftenMoudel] = useState<string[]>([]);
  const [isSelectComponentModalFlag, setIsSelectComponentModalFlag] = useState(false);
  
  // 创建层组件数据
  const [layerData, setLayerData] = useState<AddLayerData | {}>({});
  // 文本样式组件数据
  const [textStyleData, setTextStyleData] = useState<TextStyleData | {}>({});
  // 创建图片组件数据
  const [imageData, setImageData] = useState<ImageData | {}>({});
  // 文本框组件数据
  const [textBoxData, setTextBoxData] = useState<TextBoxData | {}>({});
  // 按钮组件数据
  const [buttonData, setButtonData] = useState<ButtonData | {}>({});
  // 输入框组件数据
  const [inputData, setInputData] = useState<InputModuleData | {}>({});
  // 创建局部变量数据
  const [addPartVarData, setAddPartVarData] = useState<AddPartVarData | {}>({});
  // 变量运算
  const [varOperationData, setVarOperationData] = useState<VarOperationData | {}>({});
  // 函数运算
  const [funOperationData, setFunOperationData] = useState<FunOperationData | {}>({});
  // 获取数值
  const [getValueData, setGetValueData] = useState<GetValueData | {}>({});
  // 条件 数据
  const [conditionData, setConditionData] = useState<ConditionData | {}>({});
  // 函数 数据
  const [functionData, setFunctionData] = useState<FunctionData | {}>({});
  // 打开对话框 数据
  const [openDialogData, setOpenDialogData] = useState<OpenDialogData | {}>({});
  // 关闭对话框 数据
  const [closeDialogData, setCloseDialogData] = useState<CloseDialogData | {}>({});
  // 插播剧情 数据
  const [insertPlotData, setInsertPlotData] = useState<InsertPlotData | {}>({});
  // 逻辑锁 数据
  const [logicalLockData, setLogicalLockData] = useState<LogicalLockData | {}>({});
  // 循环 数据
  const [whileData, setWhileData] = useState<WhileData | {}>({});
  // 退出作品 数据
  const [exitGameData, setExitGameData] = useState<ExitGameData | {}>({});
  // 改变层级 数据
  const [changeLayerData, setChangeLayerData] = useState<ChangeLayerData | {}>({});
  // 切换层 数据
  const [toggleLayerData, setToggleLayerData] = useState<ToggleLayerData | {}>({});
  // 数值条 数据
  const [numericalBarData, setNumericalBarData] = useState<NumericalBarData | {}>({});
  // 选项组 数据
  const [optionsGroupData, setOptionsGroupData] = useState({});
  // 购买按钮 数据
  const [buyGoodsData, setBuyGoodsData] = useState({});
  // 调用函数 数据
  const [handleFunctionData, setHandleFunctionData] = useState({});
  // UI操作 数据
  const [handleUIData, setHandleUIData] = useState({});
  // 全局音乐
  const [globalMusicData, setGlobalMusicData] = useState({});
  // 删除全局音乐
  const [delGlobalMusicData, setDelGlobalMusicData] = useState({});
  // 音频 数据
  const [audioData, setAudioData] = useState({});
  // 删除 音频
  const [delAudioData, setDelAudioData] = useState({});
  // 音量调整 数据
  const [handleVolumeData, setHandleVolumeData] = useState({});
  // 暂停/重启音频 数据
  const [handleAudioData, setHandleAudioData] = useState({});
  // 视频 数据
  const [videoData, setVideoData] = useState({});

  // 自动播放组件 数据
  const [autoPlayData, setAutoPlayData] = useState({});
  // 动效震动组件 数据
  const [shakeData, setShakeData] = useState({});
  // 动效闪烁组件 数据
  const [flickerData, setFlickerData] = useState({});
  const [showOrHiddenData, setShowOrHiddenData] = useState({});
  const [disappearedData, setDisappearedData] = useState({});
  const [moveData, setMoveData] = useState({});
  const [scaleData, setScaleData] = useState({});
  const [rotateData, setRotateData] = useState({});
  const [transparentData, setTransparentData] = useState({});
  const [filterData, setFilterData] = useState({});
  const [maskData, setMaskData] = useState({});
  const [rollData, setRollData] = useState({});
  const [delayData, setDelayData] = useState({});
  const [scrollViewData, setScrollViewData] = useState({});
  const [varDisplayData, setVarDisplayData] = useState({});
  const [mouseListenerData, setMouseListenerData] = useState({});
  const [createParticleData, setCreateParticleData] = useState({});
  const [createSkeletonData, setCreateSkeletonData] = useState({});
  const [changeSpineData, setChangeSpineData] = useState({});
  const [createSpecialSliderData, setCreateSpecialSliderData] = useState({});
  const [commentData, setCommentData] = useState({});
  const [createChatData, setCreateChatData] = useState({});
  const [chatControlData, setChatControlData] = useState({});
  const [createMessageData, setCreateMessageData] = useState({});
  const [messageClearData, setMessageClearData] = useState({});
  const [videoControlData, setVideoControlData] = useState({});
  const [textUpdateData, setTextUpdateData] = useState({});
  const [addPostStepHandlerData, setAddPostStepHandlerData] = useState({});
  const [createCheatDetectData, setCreateCheatDetectData] = useState({});


  // 高级 物理引擎组件相关数据
  const [createWorldData, setCreateWorldData] = useState({});
  const [createBodyData, setCreateBodyData] = useState({});
  const [createShapeData, setCreateShapeData] = useState({});
  const [applyForceData, setApplyForceData] = useState({});
  const [applyImpulseData, setApplyImpulseData] = useState({})
  const [velocityData, setVelocityData] = useState({})
  const [angVelData, setAngVelData] = useState({})
  const [createCollisionHandlerData, setCreateCollisionHandlerData] = useState({})

  // 组件弹窗标识
  const [modalFlag, setModalFlag] = useState<string>('');
  // spine相关
  const [reRenderKey, setReRenderKey] = useState('');

  // 事件流历史记录  
  const [undoStack, setUndoStack] = useState<EventItem[][]>([]); // 管理 undoStack
  const [redoStack, setRedoStack] = useState<EventItem[][]>([]); // 管理 redoStack

  const undoDisable = useMemo(() => {
    return undoStack.length === 0
  }, [undoStack.length]);
  const redoDisable = useMemo(() => {
    return redoStack.length === 0
  }, [redoStack.length]);
  const updateStacks = () => {
    setUndoStack(eventHistory.getUndoStack()); // 更新撤销栈
    setRedoStack(eventHistory.getRedoStack()); // 更新重做栈
  };

  /**  层选项列表 */
  const parentLayerOptions = useMemo(() => {
    let newList: (SelectOption<string> & {data:AddLayerData | ScrollViewData})[] = [
      { value: '', label: 'window' ,data: layerDefaultData}
    ];
    getObjNameFn(list, ['Layer','ScrollView']).forEach((item: any) => {
      newList.push({ value: item?.tab?.name, label: item?.tab?.name, index: item?.node?.index ,data:item})
    })
    return newList
  }, [list]);
  const parentChatOptions = useMemo(() => {
    let newList: (SelectOption<string> & {data:AddLayerData | ScrollViewData})[] = [
      
    ];
    getObjNameFn(list, ['createChat']).forEach((item: any) => {
      newList.push({ value: item?.tab?.name, label: item?.tab?.name, index: item?.node?.index, data: item})
    });
    console.log('------社交控件arr：', newList);
    return newList
  }, [list]);
  const textStyleOptions = useMemo(() => {
    let newList: SelectOption<string>[] = [];
    const findList = firstFindElementsUntilKey(list, listItemActive[0].key || '');

    findList.forEach(item => {
      if(item.myType === 'createStyle') {
        newList.push({
          ...item,
          value: item.name, 
          label: item.name
        })
      }
    })
    // console.log('------textStyleOptions:', newList);
    return newList
  }, [list, listItemActive]);
  const functionOptions = useMemo(() => {
    let newList: SelectOption<string>[] = [];

    getObjNameFn(list, ['function']).forEach((item: any) => {
      newList.push({
        value: item.name,
        label: item.name
      })
    })
    return newList
  }, [list]);
  const partVarOptions = useMemo(() => {
    let newList: SelectOption<string>[] = [];

    getObjNameFn(list, ['VariableDeclaration'], listItemActive[0]).forEach((item: any) => {
      newList.push({
        value: item.name,
        label: item.name
      })
    })
    return newList
  }, [list, listItemActive]);
  const audioArr = useMemo(() => {
    let newList: SelectOption<string>[] = [];

    getObjNameFn(list, ['audio_playAudio', 'audio_playBGM'], listItemActive[0]).forEach((item: any) => {
      newList.push({
        ...item,
        value: item.name || '',
        label: item.name || text.musicBtn1
      })
    });
    // console.log('------音乐:', newList);

    const bgmItems = newList.filter((item: any) => item.myType === 'audio_playBGM');
    const lastBGM = bgmItems.length > 0 ? bgmItems.pop() : null;
    const otherData = newList.filter((item: any) => item.myType !== 'audio_playBGM');
    const result = lastBGM ? [lastBGM, ...otherData] : [...otherData];

    return result
  }, [list, text.musicBtn1, listItemActive]);
  const chatArr = useMemo(() => {
    let newList: SelectOption<string>[] = [];

    getObjNameFn(list, ['createChat'], listItemActive[0]).forEach((item: any) => {
      newList.push({
        ...item,
        value: item.tab?.name,
        label: item.tab?.name
      })
    })

    return newList
  }, [list, listItemActive]);
  const messageArr = useMemo(() => {
    let newList: SelectOption<string>[] = [];
    
    getObjNameFn(list, ['createMessage'], listItemActive[0]).forEach((item: any) => {
      newList.push({
        ...item,
        value: item.tab?.name,
        label: item.tab?.name
      })
    });

    return newList
  }, [list, listItemActive]);
  const bodyArr = useMemo(() => {
    let newList: SelectOption<string>[] = [];

    getObjNameFn(list, ['createBody'], listItemActive[0]).forEach((item: any) => {
      newList.push({
        value: item.tab?.name,
        label: item.tab?.name
      })
    });
    // console.log('------刚体:', newList); 
    return newList
  }, [list, listItemActive]);
  const previewList = useMemo(() => {
    const newList = findElementsUntilKey(list, listItemActive[0].key || '');

    // 去重对话框与选项组
    const seenMyTypes = new Set();
    let filteredData = [];

    for (let i = newList.length - 1; i >= 0; i--) {
      const item = newList[i];
      if (item.myType === 'sysdialog_On' || item.myType === 'ui_createOptionGroup' || item.myType === 'sysdialog_Off') {
        if (!seenMyTypes.has(item.myType)) {
          seenMyTypes.add(item.myType);
          filteredData.push(item);
        }
      } else {
        if(previewComponents.includes(item.myType)) filteredData.push(item);
      }
    }
    // 最终列表按原始顺序排列
    filteredData.reverse();

    let hasSysdialogOnBefore = false;
    for (let i = 0; i < filteredData.length; i++) {
      if (filteredData[i].myType === "sysdialog_Off") {
        // 检查关闭对话框组件之前是否有 "sysdialog_On"
        hasSysdialogOnBefore = filteredData.slice(0, i).some(item => item.myType === "sysdialog_On");
        break;
      }
    }

    if(hasSysdialogOnBefore) filteredData = filteredData.filter(item => item.myType !== 'sysdialog_On')

    // console.log('----newList', filteredData);
    return filteredData;
  }, [listItemActive, list]);

  // 统计字数
  const totalFn = (thatlist: EventItem[]) => {
    if(thatlist.length === 0) return 0;
    let total = 0;

    thatlist.forEach(item => {
      if(item.myType === 'sysdialog_On') {
        const thatData = item as OpenDialogData;

        total += getTagContent(thatData.dialogContent?.label?.string)?.length || 0
      }
      if(item.myType === 'RichText') {
        const thatData = item as TextBoxData;

        total += getTagContent(thatData.label?.string)?.length || 0
      }
    })

    return total;
  }
  // 当前剧情字数统计
  const currentPlotTotal = useMemo(() => {
    return totalFn(list);
  }, [list]);

  /**鼠标事件可操作对象 */
  const mouseEventOperationOptions = useMemo(() =>
     getObjNameFn(list, ['Layer', 'playVideo', 'Image', 'RichText', 'ScrollView'], listItemActive[0])
      .map(({ value }) => ({ label: value, value })), 
  [list, listItemActive])
  // setConditionData
  // 事件流和代码模式tab数据
  const modeList = useMemo(() => [
    {
      key: '1',
      label: text.eventMode
    },
    {
      key: '2',
      label: text.codeMode
    },
  ], [text.codeMode, text.eventMode]);
  // 获取组件label
  const getMoudleLabel = useCallback((name: string) => {
    let label = allMoudle.find(item => item.name === name)?.label
    
    switch (name) {
      case 'InsertPlot$as_display':
        label = text.popupText136
        break;
      case 'InsertPlot$as_jump':
        label = text.popupText146
        break;
    }
    return label;
  }, [text.popupText136, text.popupText146]);
  // 获取常用组件
  const getCommonCom = useCallback(async () => {
    const res = await getFavorListApi();

    setOftenMoudel(res.data);
  }, []);

  /**
   * 公共方法
   */
  // 组件名称是否重复检查
  const handleNameCheck = (thatData: any) => {
    let currentName = getNameArrFn(list, listItemActive[0], isEdit);
    let thisName = thatData.tab?.name || thatData.name;

    console.log('-----currentName：', currentName);
    if (currentName.includes(thisName)) {
      message.error(text.controlText2);
      return false;
    }
    return true;
  };
  // 更新list
  const updateListFn = async (data: EventItem, extraEdit?: { value: string; isEdit: boolean }) => {
    let newList = JSON.parse(JSON.stringify(list));
    // let newList = [...list];
    
    if(extraEdit?.value === 'edit' && data.myType !== 'function') {
      newList.unshift(data);
    } else {
      if(isEdit) {
        // 打开对应的
        updateEventList(newList, data, '')
      } else {
        const thatListItemActive = listItemActive[0];

        if(thatListItemActive === -1) {
          newList.push(data);
        } else {
          let mySelectNode = thatListItemActive;
  
          if(thatListItemActive.key.indexOf('_') > -1) {
            // 函数特殊处理
            mySelectNode = {
              ...thatListItemActive,
              key: thatListItemActive.key.replace('_', '')
            }
          } else if(thatListItemActive.children && thatListItemActive.myType !== 'function') {
            mySelectNode = thatListItemActive;
          } else {
            mySelectNode = findParentNodeByKey(newList, thatListItemActive.key);
          }
          console.log('------mySelectNode:', mySelectNode, '-----thatListItemActive:', thatListItemActive);
          if(!mySelectNode) {   // 没找到 默认为最外层 
            let index = newList.findIndex((node: { key: string; }) => node.key === thatListItemActive.key);
  
            if(index !== -1) newList.splice(index+1, 0, data);
            else newList.push(data);
          } else updateEventList(newList, data, mySelectNode);
        }
      }
    }
    
    console.log('----map后newList', newList);
    const newCodeValue = allTransFromCodeFn(newList, moduleList);
    
    const success = await saveCodeFn(newCodeValue);

    if(!success) return false;
    setMyCodeValue(newCodeValue);
    setList(newList);
    eventHistory.performOperation(newList);
    updateStacks();
  }
  // 获取含层级的组件
  const handlecomNameArrFn = useCallback((componentNameArr: string[]) => {
    
    let arr: any[] = [];

    function getHasIndexComponents(obj: any) {
      // 检查当前对象
      if(componentNameArr.indexOf(obj.myType) > -1) {
        arr.push(obj);
      }
      // 检查当前对象的children属性并递归调用
      if (obj.children && Array.isArray(obj.children)) {
        obj.children.forEach((child: any) => getHasIndexComponents(child));
      }

      // 检查ifBranch, elIfBranch, elseBranch并递归调用
      ['ifBranch', 'elIfBranch', 'elseBranch'].forEach(branchKey => {
        if (obj[branchKey]) {
          if(branchKey === 'elIfBranch') {
            obj[branchKey].forEach((elIfItem: any) => {
              getHasIndexComponents(elIfItem)
            });
          } else {
            getHasIndexComponents(obj[branchKey]);
          }
        }
      });
    }

    list.forEach(item => {
      return getHasIndexComponents(item)
    });

    return arr;
  }, [list]);

  // 错误代码方法
  const errorCodeFn = useCallback((error: any) => {
    console.log('----errorCodeFn', error);
    if('errorLine' in error) {
      console.log('------errorLine:', error.errorLine);
      setErrorLines([error.errorLine]);
      message.error(text.message12);

      return true;
    }
    return false;
  }, [text.message12])

  /**
   * 各操作对象获取
   */
  const changeOrToggleObjArr = useMemo(() => {
    return getObjNameFn(list, hasIndexComponents, listItemActive[0])
    // return handlecomNameArrFn(hasIndexComponents);
  }, [list, listItemActive]);
  const moveObjArr = useMemo(() => {
    return getObjNameFn(list, moveHandleComponents, listItemActive[0])
    // return handlecomNameArrFn(moveHandleComponents);
  }, [list, listItemActive]);
  const scaleObjArr = useMemo(() => {
    return getObjNameFn(list, scaleHandleComponents, listItemActive[0])
    // return handlecomNameArrFn(scaleHandleComponents);
  }, [list, listItemActive]);
  const filterObjArr = useMemo(() => {
    return getObjNameFn(list, filterHandleComponents, listItemActive[0])
    // return handlecomNameArrFn(filterHandleComponents);
  }, [list, listItemActive]);
  const SpineObjArr = useMemo(() => {
    return getObjNameFn(list, ['Skeleton'], listItemActive[0])
    // return handlecomNameArrFn(['Skeleton']);
  }, [list, listItemActive]);
  const shapeObjArr = useMemo(()=> { 
    return getObjNameFn(list, ['createShape'], listItemActive[0])
    // return handlecomNameArrFn(['createShape'])
  }, [list, listItemActive]);
  // 类型保护函数，用于判断 item 是否是 AddMouseListenerData 类型
  function isAddMouseListenerData(item: any): item is AddMouseListenerData {
    return item && 'key' in item && 'target_name' in item && 'mouseType' in item && 'listener' in item;
  }
  // 通用修改函数
  const createModifyFn = <T extends { myType: string }>(setData: (_data: T) => void, modalKey: ModalType) => {
    return (item: T) => {
      console.log(`---${modalKey}ModifyFn.item`, item);
      // 增加监听组件相关判断
      if(item.myType === 'addMouseListener') {
        if (isAddMouseListenerData(item)) {
          const thatItem = item;
          switch (thatItem.mouseType) {
              case 'EventMouseType.onTouchEntered':
              case 'EventMouseType.onTouchLeft':
                setModalFlag('hover');
                break;
              case 'EventMouseType.onDragEnded':
                setModalFlag('drag');
                break;
              default:
                setModalFlag('click');
                break;
          }
      }
      }
      setData(item);
      setModalState(prevState => ({ ...prevState, [modalKey]: true }));
    }
  }
  
  const moduleList = useMemo(() => [
    { value: 'Layer', transformCodeFn: transformCodeFn.layerTransFromCode, modifyFn: createModifyFn<AddLayerData>(setLayerData, 'Layer') },
    { value: 'createStyle', transformCodeFn: transformCodeFn.textStyleTransFromCode, modifyFn: createModifyFn<TextStyleData>(setTextStyleData, 'TextStyle') },
    { value: 'Image', transformCodeFn: transformCodeFn.imageTransFromCode, modifyFn: createModifyFn<ImageData>(setImageData, 'AddPic') },
    { value: 'RichText', transformCodeFn: transformCodeFn.richTextTransFromCode, modifyFn: createModifyFn<TextBoxData>(setTextBoxData, 'TextBox') },
    { value: 'Button', transformCodeFn: transformCodeFn.buttonTransFromCode, modifyFn: createModifyFn<ButtonData>(setButtonData, 'AddBtn') },
    { value: 'ui_createEditBoxGroup', transformCodeFn: transformCodeFn.inputTransFromCode, modifyFn: createModifyFn<InputModuleData>(setInputData, 'InputModule') },
    { value: 'VariableDeclaration', transformCodeFn: transformCodeFn.addPartVarTransfromCode, modifyFn: createModifyFn<AddPartVarData>(setAddPartVarData, 'AddPartVar') },
    { value: 'BinaryExpression', transformCodeFn: transformCodeFn.varOperationTransfromCode, modifyFn: createModifyFn<VarOperationData>(setVarOperationData, 'VarOperation') },
    { value: 'random', transformCodeFn: transformCodeFn.funOperationTransfromCode, modifyFn: createModifyFn<FunOperationData>(setFunOperationData, 'FunOperation') },
    { value: 'countMax', transformCodeFn: transformCodeFn.funOperationTransfromCode, modifyFn: createModifyFn<FunOperationData>(setFunOperationData, 'FunOperation') },
    { value: 'countMin', transformCodeFn: transformCodeFn.funOperationTransfromCode, modifyFn: createModifyFn<FunOperationData>(setFunOperationData, 'FunOperation') },
    { value: 'getServerTime', transformCodeFn: transformCodeFn.getValueTransfromCode, modifyFn: createModifyFn<GetValueData>(setGetValueData, 'GetValue') },
    { value: 'condition', transformCodeFn: transformCodeFn.conditionTransfromCode, modifyFn: createModifyFn<ConditionData>(setConditionData, 'Condition') },
    { value: 'function', transformCodeFn: transformCodeFn.functionTransfromCode, modifyFn: createModifyFn<FunctionData>(setFunctionData, 'Function') },
    { value: 'sysdialog_On', transformCodeFn: transformCodeFn.openDialogsTransfromCode, modifyFn: createModifyFn<OpenDialogData>(setOpenDialogData, 'OpenDialog') },
    { value: 'sysdialog_Off', transformCodeFn: transformCodeFn.closeDialogsTransfromCode, modifyFn: createModifyFn<CloseDialogData>(setCloseDialogData, 'CloseDialog') },
    { value: 'as_display', transformCodeFn: transformCodeFn.insertPlotTransfromCode, modifyFn: createModifyFn<InsertPlotData>(setInsertPlotData, 'InsertPlot') },
    { value: 'as_jump', transformCodeFn: transformCodeFn.jumpPlotTransfromCode, modifyFn: createModifyFn<InsertPlotData>(setInsertPlotData, 'InsertPlot') },
    { value: 'restart', transformCodeFn: transformCodeFn.restartGameTransfromCode, modifyFn: () => false },
    { value: 'createLock', transformCodeFn: transformCodeFn.LogicalLockTransfromCode, modifyFn: createModifyFn<LogicalLockData>(setLogicalLockData, 'LogicalLock') },
    { value: 'WhileStatement', transformCodeFn: transformCodeFn.whileTransfromCode, modifyFn: createModifyFn<WhileData>(setWhileData, 'While') },
    { value: 'BreakStatement', transformCodeFn: transformCodeFn.breakWhileTransfromCode, modifyFn: () => false },
    { value: 'ui_createExitButton', transformCodeFn: transformCodeFn.exitGameTransfromCode, modifyFn: createModifyFn<ExitGameData>(setExitGameData, 'ExitGame') },
    { value: 'act_changeIndex', transformCodeFn: transformCodeFn.changeLayerTransfromCode, modifyFn: createModifyFn<ChangeLayerData>(setChangeLayerData, 'ChangeLayer') },
    { value: 'act_toggleLayer', transformCodeFn: transformCodeFn.toggleLayerTransfromCode, modifyFn: createModifyFn<ChangeLayerData>(setToggleLayerData, 'ToggleLayer') },
    { value: 'ui_createPercentage', transformCodeFn: transformCodeFn.numcericalBarTransfromCode, modifyFn: createModifyFn<NumericalBarData>(setNumericalBarData, 'NumericalBar') },
    { value: 'ui_createOptionGroup', transformCodeFn: transformCodeFn.optionsGroupTransformCode, modifyFn: createModifyFn<OptionsGroupData>(setOptionsGroupData, 'OptionsGroup') },
    { value: 'ui_createBuyButton', transformCodeFn: transformCodeFn.buyGoodsTransformCode, modifyFn: createModifyFn<BuyGoodsData>(setBuyGoodsData, 'BuyGoods') },
    { value: 'handleFunction', transformCodeFn: transformCodeFn.handleFunctionTransformCode, modifyFn: createModifyFn<HandleFunctionData>(setHandleFunctionData, 'HandleFunction') },
    { value: 'ui_callUI', transformCodeFn: transformCodeFn.handleUITransformCode, modifyFn: createModifyFn<HandleUIData>(setHandleUIData, 'HandleUI') },
    { value: 'ui_repalceUI', transformCodeFn: transformCodeFn.handleUITransformCode, modifyFn: createModifyFn<HandleUIData>(setHandleUIData, 'HandleUI') },
    { value: 'ui_removeCurrentUI', transformCodeFn: transformCodeFn.handleUITransformCode, modifyFn: createModifyFn<HandleUIData>(setHandleUIData, 'HandleUI') },
    { value: 'audio_playBGM', transformCodeFn: transformCodeFn.globalMusicTransformCode, modifyFn: createModifyFn<GlobalMusicData>(setGlobalMusicData, 'GlobalMusic') },
    { value: 'audio_stopBGM', transformCodeFn: transformCodeFn.delGlobalMusicTransformCode, modifyFn: createModifyFn<GlobalMusicData>(setDelGlobalMusicData, 'DelGlobalMusic') },
    { value: 'audio_playAudio', transformCodeFn: transformCodeFn.audioTransformCode, modifyFn: createModifyFn<AudioData>(setAudioData, 'Audio') },
    { value: 'audio_stopAudio', transformCodeFn: transformCodeFn.delAudioTransformCode, modifyFn: createModifyFn<DelAudioData>(setDelAudioData, 'DelAudio') },
    { value: 'audio_volumeTo', transformCodeFn: transformCodeFn.handleVolumeTransformCode, modifyFn: createModifyFn<DelAudioData>(setHandleVolumeData, 'HandleVolume') },
    { value: 'audio_resumeAudio', transformCodeFn: transformCodeFn.handleAudioTransformCode, modifyFn: createModifyFn<DelAudioData>(setHandleAudioData, 'HandleAudio') },
    { value: 'audio_pauseAudio', transformCodeFn: transformCodeFn.handleAudioTransformCode, modifyFn: createModifyFn<DelAudioData>(setHandleAudioData, 'HandleAudio') },
    { value: 'playVideo', transformCodeFn: transformCodeFn.videoTransformCode, modifyFn: createModifyFn<DelAudioData>(setVideoData, 'Video') },
    { value: 'ui_createAutoRunButton', transformCodeFn: transformCodeFn.autoRunButtonTransformCode, modifyFn: createModifyFn<AutoRunButtonData>(setAutoPlayData, 'AutoPlay') },
    { value: 'act_Flicker', transformCodeFn: transformCodeFn.flickerTransformCode, modifyFn: createModifyFn<FlickerData>(setFlickerData, 'Flicker') },
    { value: 'act_shakeScreen', transformCodeFn: transformCodeFn.shakeTransformCode, modifyFn: createModifyFn<ShakeScreenData>(setShakeData, 'Shake') },
    { value: 'stop_shakeScreen', transformCodeFn: transformCodeFn.stopShakeTransformCode, modifyFn: () => false },
    { value: 'act_show', transformCodeFn: transformCodeFn.actShowTransformCode ,modifyFn:createModifyFn<ShowOrHiddenData>(setShowOrHiddenData,'ShowOrHidden') },
    { value: 'act_hide', transformCodeFn: transformCodeFn.actShowTransformCode ,modifyFn:createModifyFn<ShowOrHiddenData>(setShowOrHiddenData,'ShowOrHidden') },
    { value: 'act_remove', transformCodeFn: transformCodeFn.actShowTransformCode ,modifyFn:createModifyFn<ShowOrHiddenData>(setDisappearedData,'Disappeared') },
    { value: 'act_moveTo', transformCodeFn: transformCodeFn.actMoveToTransformCode ,modifyFn:createModifyFn<MoveToData>(setMoveData,'Move') },
    { value: 'act_scaleTo', transformCodeFn: transformCodeFn.actScaleToTransformCode ,modifyFn:createModifyFn<ScaleToData>(setScaleData,'Scale') },
    { value: 'act_rotateTo', transformCodeFn: transformCodeFn.actRotateToTransformCode ,modifyFn:createModifyFn<RotateToData>(setRotateData,'Rotate') },
    { value: 'act_opacityTo', transformCodeFn: transformCodeFn.actOpacityToTransformCode ,modifyFn:createModifyFn<OpacityToData>(setTransparentData,'Transparent') },
    { value: 'act_filter', transformCodeFn: transformCodeFn.actFilterTransformCode ,modifyFn:createModifyFn<FilterData>(setFilterData,'Filter') },
    { value: 'act_changeMaskTo', transformCodeFn: transformCodeFn.actChangeMaskTransformCode ,modifyFn:createModifyFn<ChangeMaskData>(setMaskData,'Mask') },
    { value: 'act_changeMaskBy', transformCodeFn: transformCodeFn.actChangeMaskTransformCode ,modifyFn:createModifyFn<ChangeMaskData>(setMaskData,'Mask') },
    { value: 'act_flip', transformCodeFn: transformCodeFn.actFlipTransformCode ,modifyFn:createModifyFn<FlipData>(setRollData,'Roll') },
    { value: 'act_delay', transformCodeFn: transformCodeFn.actDelayTransformCode ,modifyFn:createModifyFn<DelayData>(setDelayData,'Delay') },
    { value: 'ScrollView', transformCodeFn:transformCodeFn.scrollViewTransformCode ,modifyFn:createModifyFn<ScrollViewData>(setScrollViewData,'ScrollView')},
    { value: 'ui_createVarDisplay', transformCodeFn: transformCodeFn.createVarDisplayTransformCode, modifyFn: createModifyFn<VarDisplayData>(setVarDisplayData, 'VarDisplay') },
    { value: 'addMouseListener', transformCodeFn: transformCodeFn.addMouseListenerTransformCode, modifyFn: createModifyFn<AddMouseListenerData>(setMouseListenerData, 'MouseListener') },
    { value: 'ui_createParticle', transformCodeFn: transformCodeFn.createParticleTransformCode, modifyFn: createModifyFn<CreateParticleData>(setCreateParticleData, 'ui_createParticle') },
    { value: 'Skeleton', transformCodeFn: transformCodeFn.createSkeletonTransformCode, modifyFn: createModifyFn<CreateSkeletonData>(setCreateSkeletonData, 'Skeleton') },
    { value: 'act_changeSpine', transformCodeFn: transformCodeFn.createChangeSpineTransformCode, modifyFn: createModifyFn<ChangeSpineData>(setChangeSpineData, 'act_changeSpine') },
    { value: 'ui_createSpecialSlider', transformCodeFn: transformCodeFn.createSpecialSliderTransformCode, modifyFn: createModifyFn<CreateSpecialSlider>(setCreateSpecialSliderData, 'ui_createSpecialSlider') },
    { value: 'createGameLock', transformCodeFn: transformCodeFn.gameLockTransformCode, modifyFn: () => false },
    { value: 'Comment', transformCodeFn: transformCodeFn.commentTransformCode, modifyFn: createModifyFn<CommentData>(setCommentData, 'Comment') },
    { value: 'createChat', transformCodeFn: transformCodeFn.createChatTransformCode, modifyFn: createModifyFn<CreateChatData>(setCreateChatData, 'CreateChat') },
    { value: 'createMessage', transformCodeFn: transformCodeFn.createMessageTransformCode, modifyFn: createModifyFn<CreateMessageData>(setCreateMessageData, 'CreateMessage') },
    { value: 'chatOn', transformCodeFn: transformCodeFn.chatControlTransformCode, modifyFn: createModifyFn<ChatControlData>(setChatControlData, 'ChatControl') },
    { value: 'chatOff', transformCodeFn: transformCodeFn.chatControlTransformCode, modifyFn: createModifyFn<ChatControlData>(setChatControlData, 'ChatControl') },
    { value: 'chatClear', transformCodeFn: transformCodeFn.chatControlTransformCode, modifyFn: createModifyFn<ChatControlData>(setChatControlData, 'ChatControl') },
    { value: 'messageClear', transformCodeFn: transformCodeFn.messageClearTransformCode, modifyFn: createModifyFn<MessageClearData>(setMessageClearData, 'MessageClear') },
    { value: 'video_resumeAll', transformCodeFn: transformCodeFn.videoControlTransformCode, modifyFn: createModifyFn<VideoControlData>(setVideoControlData, 'videoControl') },
    { value: 'video_pauseAll', transformCodeFn: transformCodeFn.videoControlTransformCode, modifyFn: createModifyFn<VideoControlData>(setVideoControlData, 'videoControl') },
    { value: 'textUpdate', transformCodeFn: transformCodeFn.textUpdateTransformCode, modifyFn: createModifyFn<TextUpdateData>(setTextUpdateData, 'textUpdate') },
    { value: 'createWorld', transformCodeFn: transformCodeFn.createWorldTransformCode, modifyFn: createModifyFn<CreateWorldData>(setCreateWorldData, 'CreateWorld') },
    { value: 'createBody', transformCodeFn: transformCodeFn.createBodyTransformCode, modifyFn: createModifyFn<CreateBodyData>(setCreateBodyData, 'CreateBody') },
    { value: 'createShape', transformCodeFn: transformCodeFn.createShapeTransformCode, modifyFn: createModifyFn<CreateShapeData>(setCreateShapeData, 'CreateShape') },
    { value: 'applyForce', transformCodeFn: transformCodeFn.applyForceTransformCode, modifyFn: createModifyFn<ApplyForceData>(setApplyForceData, 'applyForce') },
    { value: 'applyImpulse', transformCodeFn: transformCodeFn.applyImpulseTransformCode, modifyFn: createModifyFn<ApplyImpulseData>(setApplyImpulseData, 'applyImpulse') },
    { value: 'setVelocity', transformCodeFn: transformCodeFn.setVelocityTransformCode, modifyFn: createModifyFn<SetVelocityData>(setVelocityData, 'setVelocity') },
    { value: 'setAngVel', transformCodeFn: transformCodeFn.setAngVelTransformCode, modifyFn: createModifyFn<SetAngVelData>(setAngVelData, 'setAngVel') },
    { value: 'createCollisionHandler', transformCodeFn: transformCodeFn.createCollisionHandlerTransformCode, modifyFn: createModifyFn<CreateCollisionHandlerData>(setCreateCollisionHandlerData, 'createCollisionHandler') },
    { value: 'addPostStepHandler', transformCodeFn: transformCodeFn.addPostStepHandlerTransformCode, modifyFn: createModifyFn<AddPostStepHandlerData>(setAddPostStepHandlerData, 'addPostStepHandler') },
    { value: 'createCheatDetect', transformCodeFn: transformCodeFn.createCheatDetectTransformCode, modifyFn: createModifyFn<CreateCheatDetectData>(setCreateCheatDetectData, 'createCheatDetect') },
  ], []);

  //传递setListItemActive
  const itemClick = (param: (EventItem | number)[]) => {
    console.log('----选择item', param);
    setListItemActive(param)
  }
  // 更新事件流item
  const myUpdateEventItem = async (newList: EventItem[]) => {
    console.log('--------myUpdateEventItem', newList);
    setMyIsLoading(true);
    
    const newCodeValue = allTransFromCodeFn(newList, moduleList);
    console.log('----newCodeValue', newCodeValue);

    const success = await saveCodeFn(newCodeValue);

    if(!success) return false;
    setMyCodeValue(newCodeValue);
    setList(newList);
    eventHistory.performOperation(newList);
    updateStacks();
  }
  // 保存代码
  const saveCodeFn = useCallback(async (code: string) => {
    try {
      let apiUrl = null;
      const ast = astFn(code as string);
      const newList = astToObjFn(ast);
      let data = {
        id: selectNode.key,
        data: code,
        total: 0
      }

      switch(tabActiveKey){
        case '1': 
          apiUrl = '/ui/edit';
        break;
        case '2':
          apiUrl = '/code/edit';
        break;
        case '3':
        {
          apiUrl = '/story/edit';
          data.total = totalFn(newList)
        }
        break;
      }
    
      if(apiUrl === null) return false;
      await editCodeApi(apiUrl, data);
      setMyIsLoading(false);
      message.success(text.message4)
      return true;
    } catch (error: any) {
      setMyIsLoading(false);
    
      if(errorCodeFn(error)) return false;
      if(error?.code === -1) message.error(text.message12);
      
      return false;
    }
  }, [errorCodeFn, selectNode.key, tabActiveKey, text.message12, text.message4])

  // 双击修改事件流参数
  const handleModifyEvent = (item: any) => {
    setIsEdit(true);
    console.log('---index', item);
    const hitObj = moduleList.find(childItem => item.myType === childItem.value);
    // console.log(hitObj);
    hitObj?.modifyFn(item);
  }

  // 弹窗打开操作
  const showModal = (modalType: ModalType, flag?: string) => {
    console.log('----showModal.flag: ',modalType,  flag);
    if(flag === 'edit') setExtraEdit({ value: 'edit', isEdit: isEdit });
    setIsEdit(false);

    let thatModalType = modalType;
    const currentName = getNameArrFn(list, '', false);
    
    switch (modalType) {
      case 'Layer':
        setLayerData({ 
          tab: { name: insertUniqueName(currentName, 'layer') } 
        });
        break;
      case 'TextStyle':
        setTextStyleData({
          name: insertUniqueName(currentName, 'style')
        });
        break;
      case 'AddPic':
        setImageData({ 
          tab: { name: insertUniqueName(currentName, 'image') } 
        });
        break;
      case 'AddBtn':
        setButtonData({
          tab: { name: insertUniqueName(currentName, 'button') } 
        });
        break;
      case 'TextBox':
        setTextBoxData({
          tab: { name: insertUniqueName(currentName, 'text') } 
        });
        break;
      case 'InputModule':
        setInputData({
          tab: { name: insertUniqueName(currentName, 'input') } 
        });
        break;
      case 'AddPartVar':
        setAddPartVarData({});
        break;
      case 'VarOperation':
        setVarOperationData({});
        break;
      case 'FunOperation':
        setFunOperationData({});
        break;
      case 'GetValue':
        setGetValueData({});
        break;
      case 'Condition':
        setConditionData({});
        break;
      case 'Function':
        setFunctionData({});
        break;
      case 'OpenDialog':
        setOpenDialogData({});
        break;
      case 'CloseDialog':
        // 处理 CloseDialog 模态框
        break;
      case 'InsertPlot':
        setInsertPlotData({
          myType: flag
        });
        break;
      case 'InsertPlot$as_display':
        setInsertPlotData({
          myType: 'as_display'
        });
        thatModalType = 'InsertPlot';
        break;
      case 'InsertPlot$as_jump':
        setInsertPlotData({
          myType: 'as_jump'
        });
        thatModalType = 'InsertPlot';
        break;
      case 'RestartGame':
        // 处理 RestartGame 模态框
        break;
      case 'ExitGame':
        setExitGameData({
          tab: { name: insertUniqueName(currentName, 'exitOption') } 
        });
        break;
      case 'LogicalLock':
        setLogicalLockData({});
        break;
      case 'While':
        setWhileData({});
        break;
      case 'BreakWhile':
        // 处理 BreakWhile 模态框
        break;
      case 'ChangeLayer':
        setChangeLayerData({});
        break;
      case 'ToggleLayer':
        setToggleLayerData({});
        break;
      case 'NumericalBar':
        setNumericalBarData({
          tab: { name: insertUniqueName(currentName, 'percentage') } 
        });
        break;
      case 'OptionsGroup':
        setOptionsGroupData({
          tab: { name: insertUniqueName(currentName, 'optionGroup') } 
        });
        break;
      case 'BuyGoods':
        setBuyGoodsData({
          tab: { name: insertUniqueName(currentName, 'buyButton') } 
        });
        break;
      case 'HandleFunction':
        setHandleFunctionData({});
        break;
      case 'HandleUI':
        setHandleUIData({
          name: insertUniqueName(currentName, 'callUI')
        });
        break;
      case 'GlobalMusic':
        setGlobalMusicData({});
        break;
      case 'DelGlobalMusic':
        setDelGlobalMusicData({});
        break;
      case 'Audio':
        setAudioData({
          name: insertUniqueName(currentName, 'audio')
        });
        break;
      case 'DelAudio':
        setDelAudioData({});
        break;
      case 'HandleVolume':
        setHandleVolumeData({});
        break;
      case 'HandleAudio':
        setHandleAudioData({});
        break;
      case 'Video':
        setVideoData({
          name: insertUniqueName(currentName, 'video')
        });
        break;
      case 'ShowOrHidden':
        setShowOrHiddenData({});
        break;
      case 'Disappeared':
        setDisappearedData({});
        break;
      case 'Move':
        setMoveData({});
        break;
      case 'Scale':
        setScaleData({});
        break;
      case 'Rotate':
        setRotateData({});
        break;
      case 'Transparent':
        setTransparentData({});
        break;
      case 'Filter':
        setFilterData({});
        break;
      case 'Mask':
        setMaskData({});
        break;
      case 'Roll':
        setRollData({});
        break;
      case 'Shake':
        setShakeData({});
        break;
      case 'AutoPlay':
        setAutoPlayData({
          tab: { name: insertUniqueName(currentName, 'autoPlay') } 
        });
        break;
      case 'Flicker':
        setFlickerData({});
        break;
      case 'VarDisplay':
        setVarDisplayData({
          tab: { name: insertUniqueName(currentName, 'varDisplayText') } 
        });
        break;
      case 'ScrollView':
        setScrollViewData({
          tab: { name: insertUniqueName(currentName, 'scrollView') } 
        });
        break;
      case 'MouseListener':
        setMouseListenerData({});
        break;
      case 'Delay':
        setDelayData({});
        break;
      case 'ui_createParticle':
        setCreateParticleData({name : insertUniqueName(currentName, createParticleDefaultData.name)})
        break;
      case 'Skeleton':
        setCreateSkeletonData({tab:{name:insertUniqueName(currentName, createSkeletonDefaultData.tab.name)}})
        break;
      case 'ui_createSpecialSlider':
        setCreateSpecialSliderData({tab:{name:insertUniqueName(currentName, createSpecialSliderDefaultData.tab.name)}})
        break;
      case 'Comment':
        setCommentData({});
        break;
      case 'CreateChat':
        setCreateChatData({tab:{name:insertUniqueName(currentName, CreateChatDefaultData.tab.name)}})
        break;  
      case 'CreateMessage':
        setCreateMessageData({tab:{name:insertUniqueName(currentName, CreateMessageDefaultData.tab.name)}})
        break;  
      case 'MessageClear':
        setMessageClearData({});
        break;
      case 'CreateWorld':
        setCreateWorldData({});
        break;
      case 'CreateBody':
        setCreateBodyData({tab:{name:insertUniqueName(currentName, CreateBodyDefaultData.tab.name)}})
        break;  
      case 'CreateShape':
        setCreateShapeData({tab:{name:insertUniqueName(currentName, CreateShapeDefaultData.tab.name)}})
        break;  
      case 'applyForce':
        setApplyForceData({});
        break;
      case 'applyImpulse':
        setApplyImpulseData({});
        break;
      case 'setVelocity':
        setVelocityData({});
        break;
      case 'setAngVel':
        setAngVelData({});
        break;
      case 'createCollisionHandler':
        setCreateCollisionHandlerData({});
        break;
      case 'addPostStepHandler':
        setAddPostStepHandlerData({});
        break;
      case 'createCheatDetect':
        setCreateCheatDetectData({});
        break;
      default:
        // 处理未知的 modalType
        break;
    }
    if(flag === 'hover' || flag === 'drag' || flag === 'click') {
      setModalFlag(flag);
    }
    setModalState(prevState => ({ ...prevState, [thatModalType]: true }));
  };
  // 弹窗确认操作
  const handleModalOk = (modalType: ModalType, data: EventItem) => {
    console.log('-----handleModalOk.data:',modalType, data);
    setExpandFlag(false);
    switch (modalType) {
      case 'Layer':
        if (!handleNameCheck(data as AddLayerData)) return false;
        break;
      case 'TextStyle':
        if (!handleNameCheck(data as TextStyleData)) return false;
        break;
      case 'AddPic':
        if (!handleNameCheck(data as ImageData)) return false;
        break;
      case 'AddBtn':
        if (!handleNameCheck(data as ButtonData)) return false;
        break;
      case 'TextBox':
        if (!handleNameCheck(data as TextBoxData)) return false;
        break;
      case 'InputModule':
        if (!handleNameCheck(data as InputModuleData)) return false;
        break;
      case 'AddPartVar':
        if (!handleNameCheck(data as AddPartVarData)) return false;
        break;
      case 'VarOperation':
        // 处理 VarOperation 模态框
        break;
      case 'FunOperation':
        // 处理 FunOperation 模态框
        break;
      case 'GetValue':
        // 处理 GetValue 模态框
        break;
      case 'Condition':
        // 处理 Condition 模态框
        break;
      case 'Function':
        if (!handleNameCheck(data as FunctionData)) return false;
        break;
      case 'OpenDialog':
        break;
      case 'CloseDialog':
        // 处理 CloseDialog 模态框
        break;
      case 'InsertPlot':
        // 处理 InsertPlot 模态框
        break;
      case 'RestartGame':
        // 处理 RestartGame 模态框
        break;
      case 'ExitGame':
        if (!handleNameCheck(data as ExitGameData)) return false;
        break;
      case 'LogicalLock':
        // 处理 LogicalLock 模态框
        break;
      case 'While':
        // 处理 While 模态框
        break;
      case 'BreakWhile':
        if(!listItemActive[0].children) {
          message.error(text.popupText161)
          return false;
        }
        break;
      case 'ChangeLayer':
        // 处理 ChangeLayer 模态框
        break;
      case 'ToggleLayer':
        // 处理 ToggleLayer 模态框
        break;
      case 'NumericalBar':
        if (!handleNameCheck(data as NumericalBarData)) return false;
        break;
      case 'OptionsGroup':
        if (!handleNameCheck(data as OptionsGroupData)) return false;
        break;
      case 'BuyGoods':
        if (!handleNameCheck(data as BuyGoodsData)) return false;
        break;
      case 'HandleFunction':
        // 处理 HandleFunction 模态框
        break;
      case 'HandleUI':
        {
          const thatData = data as HandleUIData;

          if (thatData.myType !== 'ui_removeCurrentUI' && !handleNameCheck(thatData)) return false;
        }
        
        break;
      case 'Audio':
        if (!handleNameCheck(data as AudioData)) return false;
        break;
      case 'Video':
        if (!handleNameCheck(data as VideoData)) return false;
        break;  
      case 'AutoPlay':
        if (!handleNameCheck(data as AutoRunButtonData)) return false;
        break;  
      case 'ScrollView':
        if (!handleNameCheck(data as ScrollViewData)) return false;
        break;  
      case 'VarDisplay':
        if (!handleNameCheck(data as VarDisplayData)) return false;
        break;  
      case 'ui_createParticle':
        if (!handleNameCheck(data as CreateParticleData)) return false;
        break;  
      case 'Skeleton':
        if (!handleNameCheck(data as CreateSkeletonData)) return false;
        break;  
      case 'ui_createSpecialSlider':
        if (!handleNameCheck(data as CreateSpecialSlider)) return false;
        break;
      case 'CreateChat':
        if (!handleNameCheck(data as CreateChatData)) return false;
        break;
      case 'CreateMessage':
        if (!handleNameCheck(data as CreateMessageData)) return false;
        break;
      case 'CreateBody':
        if (!handleNameCheck(data as CreateBodyData)) return false;
        break;
      case 'CreateShape':
        if (!handleNameCheck(data as CreateShapeData)) return false;
        break;
      default:
        // 处理未知的 modalType
        break;
    }
    console.log('-------进入判断前：', extraEdit, 'isEdit: ', isEdit);
    updateListFn(data, extraEdit);
    
    if(extraEdit.value === 'edit') {
      const thatData = data as FunctionData;

      setIsEdit(extraEdit.isEdit);
      thatData.myType === 'function' && dispatch(updateQuickCreate(thatData.name));
      setExtraEdit({ value: '', isEdit: false });
    }
    setModalState(prevState => ({ ...prevState, [modalType]: false }));
    setMyIsLoading(true);
    // 展开
    if(hasChildrenComponents.includes(data.myType)) {
      let thatArr: string[] = [...expandedKeysRx];
      switch (data.myType) {
        case 'function':
          {
            thatArr.push(data.key);
          }
          break;
        case 'condition':
          {
            const thatData = data as ConditionData;

            thatArr.push(data.key);
            thatArr.push(thatData.ifBranch.key);
            if(thatData.elIfBranch.length > 0) {
              thatData.elIfBranch.forEach(item => {
                thatArr.push(item.key)
              })
            }
            if(thatData.elseBranch.data) {
              thatArr.push(thatData.elseBranch.key)
            }
          }
          break;
        case 'WhileStatement':
          {
            const thatData = data as WhileData;

            thatArr.push(thatData.ifBranch.key);
          }
          break;
      }
      dispatch(updateExpandedKeys(thatArr));
    }
  }
  // 弹窗取消操作
  const handleModalCancel = (modalType: ModalType) => {
    setModalState(prevState => ({ ...prevState, [modalType]: false }));
    console.log('------取消弹窗', extraEdit);
    if(extraEdit.value === 'edit') {
      setIsEdit(extraEdit.isEdit);
      setExtraEdit({ value: '', isEdit: false });
    }
  };
  
  // 事件流与代码 模式切换
  const toggleMode = (index: number) => {
    if(errorLines.length > 0) return false;
    setModeFlag(index);
  }
  const codeBlur = async (value: string) => {
    console.log('----失去焦点保存', value);
    const success = await saveCodeFn(value);

    if(!success) return false;
    setMyCodeValue(value);

    const ast = astFn(value as string);
    const newList = astToObjFn(ast);

    setList(newList);
    eventHistory.performOperation(newList);
    updateStacks();
    setListItemActive([-1]);
  }

  const init = useCallback(async () => {
    dispatch(setEditCanUseMaterial(false))
    dispatch(removeEditData())
    let requestUrl = ''
    switch (tabActiveKey) {
      case '1':
        requestUrl = '/ui/query';
        break;
      case '2':
        requestUrl = '/code/query'
        break;
      case '3':
        requestUrl = '/story/query'
        break;
    }
    try {
      setList([]);
      setMyIsLoading(true);
      const fileRes = await getCodeApi(requestUrl, selectNode.key);

      // console.log('code-----string', fileRes);
      setMyIsLoading(false);
      setMyCodeValue(fileRes.data || '');
      setReRenderKey(selectNode.key);
      if(fileRes.data) {
        let astObj = astToObjFn(astFn(fileRes.data));

        setList(astObj);
        eventHistory.init(astObj);
        console.log('-----初始化后的eventHistory当前数组：', eventHistory.getArray());
        updateStacks();
      } else {
        eventHistory.init([]);
        updateStacks();
      }
      dispatch(setEditCanUseMaterial(true))
      dispatch(setEditPlotId(selectNode.key))
    } catch (error) {
      setMyIsLoading(false);
      
      if(errorCodeFn(error)) return false;
      // message.error(text.message3)
      return false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [astFn, selectNode.key, tabActiveKey, text.message3])
  
  useEffect(() => {
    console.log('------selectNode改变？', selectNode)
    // setMySelectNode(selectNode);
    init();
  }, [init, selectNode]);

  useEffect(() => {
    // 初始化 获取常用组件
    getCommonCom();

    // 清理函数
    return () => {
      dispatch(removeEditData())
      dispatch(setEditCanUseMaterial(false))
      dispatch(setEditPlotId(''))
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 默认全展开
  useEffect(() => {
    setExpandFlag(true);
  }, [list])

  //个人素材使用/导出剧本
  const dataRef = useRef({ getNameArrFn, list, listItemActive, isEdit, myIsLoading, handleModalOk,handlecomNameArrFn })
  dataRef.current = { getNameArrFn, list, listItemActive, isEdit, myIsLoading, handleModalOk,handlecomNameArrFn }
  useEffect(() => {
    //使用素材
    const useMaterialfn = (event: Event) => {
      const { getNameArrFn, list, listItemActive, isEdit, myIsLoading, handleModalOk } = dataRef.current
      const eventData = (event as CustomEvent).customData;
      if (myIsLoading || !eventData?.data || !eventData?.type) return
      const currentName = getNameArrFn(list, listItemActive[0], isEdit);
      if (eventData.type === 'AddPic') {
        const data = imageDefaultData
        const name = insertUniqueName(currentName, data.tab.name)
        handleModalOk(eventData.type, { ...data, key: createUuid(), tab: { ...data.tab, name }, transform: { ...data.transform, size: { width: eventData.data.width, height: eventData.data.height } }, sprite: { ...data.sprite, res_id: '$' + eventData.data.id } })
      }
      if (eventData.type === 'Audio') {
        const data = audioDefaultData
        const name = insertUniqueName(currentName, 'playAudio')
        handleModalOk(eventData.type, { ...data, key: createUuid(), name, res_id: '$' + eventData.data.id })
      }
      if (eventData.type === 'Video') {
        const data = videoDefaultData
        const name = insertUniqueName(currentName, 'playVideo')
        handleModalOk(eventData.type, { ...data, key: createUuid(), name, res_id: '$' + eventData.data.id })
      }
      if (eventData.type === 'Skeleton') {
        const data = createSkeletonDefaultData
        const name = insertUniqueName(currentName, createSkeletonDefaultData.tab.name)
        handleModalOk(eventData.type, { ...data, key: createUuid(), tab: { ...data.tab, name }, skeleton: { ...data.skeleton, res_id: '$' + eventData.data.spineId } })
      }
    }
    document.addEventListener(useMaterialEventName, useMaterialfn, true);
    //导出素材
    const exportPlayBookFn = (event:Event) =>{
      const { handlecomNameArrFn } = dataRef.current
      const eventData = (event as CustomEvent).customData;
      eventData.exportFn?.(handlecomNameArrFn(['sysdialog_On']))
    }
    document.addEventListener(exportCurrentPlayBookEventName, exportPlayBookFn, true);
    return () => {
      document.removeEventListener(useMaterialEventName, useMaterialfn)
      document.removeEventListener(exportCurrentPlayBookEventName, exportPlayBookFn)
    }
  }, [])
    
  /**剧情导入插入多个控件 */
  useEffect(()=>{
    if (insertEvents) {
      try {
        const currentName = getNameArrFn(list, listItemActive[0], isEdit);
        // const name = insertUniqueName(currentName, data.tab.name)
        const insertList = insertEvents.map(item=>{
          if(item.type === imageDefaultData.myType){
            const name = insertUniqueName(currentName, imageDefaultData.tab.name)
            currentName.push(name)
            return {...item.data,key: createUuid(),  tab: {...imageDefaultData.tab,name}}
          }
          if(item.type === audioDefaultData.myType){
            const name = insertUniqueName(currentName, 'playAudio')
            currentName.push(name)
            return {...item.data,key: createUuid(), name}
          }
          return {...item.data,key: createUuid()}
        })
        let newList = JSON.parse(JSON.stringify(list))
        newList = [...newList, ...insertList]
        const newCodeValue = allTransFromCodeFn(newList, moduleList);
        console.log('----newCodeValue', newCodeValue);
        
        saveCodeFn(newCodeValue).then((success: boolean) => {
          if(!success) return false;

          setMyCodeValue(newCodeValue);
          setList(newList);
          eventHistory.performOperation(newList);
          updateStacks();
        });
      } catch (e) {
        console.error(e)
      }
      dispatch(removeEditData())
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[insertEvents])

  // 工厂函数
  const createModalConfig = (name: ModalType, component: any, props: any) => {
    return {
      flag: modalState[name],
      component,
      props: { ...props, open: modalState[name], onOk: (data: EventItem) => { handleModalOk(name, data) }, onCancel: () => { handleModalCancel(name) } }
    };
  };
  
  const modals: {
    [key: string]: any;
  } = {
    LayerModal: createModalConfig('Layer', Components.LayerModal, { parentLayerOptions, textStyleOptions, previewList, data: layerData }),
    TextStyleModal: createModalConfig('TextStyle', Components.TextStyleModal, { data: textStyleData }),
    AddPicModal: createModalConfig('AddPic', Components.AddPicModal, { parentLayerOptions, data: imageData, textStyleOptions, previewList,partVarOptions,bodyArr }),
    TextBoxModal: createModalConfig('TextBox', Components.TextBoxModal, { textStyleOptions, parentLayerOptions, data: textBoxData, setData: setTextBoxData, previewList, add: () => { showModal('TextStyle', 'edit') },partVarOptions }),
    AddBtnModal: createModalConfig('AddBtn', Components.AddBtnModal, { functionOptions, parentLayerOptions, textStyleOptions, previewList, data: buttonData, add: () => { showModal('TextStyle', 'edit') }, addFunction: () => { showModal('Function', 'edit') },partVarOptions }),
    InputModal: createModalConfig('InputModule', Components.InputModal, { partVarOptions, parentLayerOptions, functionOptions, textStyleOptions, previewList, data: inputData, addFunction: () => { showModal('Function', 'edit') } }),
    AddPartVarModal: createModalConfig('AddPartVar', Components.AddPartVarModal, { data: addPartVarData }),
    VarOperationModal: createModalConfig('VarOperation', Components.VarOperationModal, { partVarOptions, data: varOperationData }),
    FunOperationModal: createModalConfig('FunOperation', Components.FunOperationModal, { partVarOptions, data: funOperationData }),
    GetValueModal: createModalConfig('GetValue', Components.GetValueModal, { partVarOptions, data: getValueData }),
    ConditionModal: createModalConfig('Condition', Components.ConditionModal, { partVarOptions, data: conditionData }),
    FunctionModal: createModalConfig('Function', Components.FunctionModal, { data: functionData }),
    OpenDialogModal: createModalConfig('OpenDialog', Components.OpenDialogModal, { parentLayerOptions, textStyleOptions, previewList, data: openDialogData, partVarOptions, add: () => { showModal('TextStyle', 'edit') } }),
    CloseDialogModal: createModalConfig('CloseDialog', Components.CloseDialogModal, { data: closeDialogData, parentLayerOptions }),
    InsertPlotModal: createModalConfig('InsertPlot', Components.InsertPlotModal, { data: insertPlotData }),
    RestartGameModal: createModalConfig('RestartGame', Components.RestartGameModal, {}),
    ExitGameModal: createModalConfig('ExitGame', Components.ExitGameModal, { data: exitGameData, parentLayerOptions, textStyleOptions, previewList,partVarOptions }),
    LogicalLockModal: createModalConfig('LogicalLock', Components.LogicalLockModal, { data: logicalLockData }),
    WhileModal: createModalConfig('While', Components.WhileModal, { partVarOptions, data: whileData }),
    BreakWhileModal: createModalConfig('BreakWhile', Components.BreakWhileModal, {}),
    ChangeLayerModal: createModalConfig('ChangeLayer', Components.ChangeLayerModal, { data: changeLayerData, handlecomArr: changeOrToggleObjArr,parentLayerOptions,textStyleOptions,previewList }),
    ToggleLayerModal: createModalConfig('ToggleLayer', Components.ToggleLayerModal, { data: toggleLayerData, handlecomArr: changeOrToggleObjArr,parentLayerOptions,textStyleOptions,previewList }),
    NumericalBarModal: createModalConfig('NumericalBar', Components.NumericalBarModal, { partVarOptions, parentLayerOptions, textStyleOptions, previewList, data: numericalBarData }),
    OptionsGroupModal: createModalConfig('OptionsGroup', Components.OptionsGroupModal, { partVarOptions, functionOptions, parentLayerOptions, textStyleOptions, previewList, data: optionsGroupData, add: (flag?: ModalType) => { showModal(flag || 'TextStyle', 'edit') } }),
    BuyGoodsModal: createModalConfig('BuyGoods', Components.BuyGoodsModal, { parentLayerOptions, textStyleOptions, previewList, data: buyGoodsData ,partVarOptions}),
    HandleFunctionModal: createModalConfig('HandleFunction', Components.HandleFunctionModal, { data: handleFunctionData }),
    HandleUIModal: createModalConfig('HandleUI', Components.HandleUIModal, { data: handleUIData }),
    GlobalMusicModal: createModalConfig('GlobalMusic', Components.GlobalMusicModal, { data: globalMusicData }),
    DelGlobalMusicModal: createModalConfig('DelGlobalMusic', Components.DelGlobalMusicModal, { data: delGlobalMusicData }),
    AudioModal: createModalConfig('Audio', Components.AudioModal, { data: audioData }),
    DelAudioModal: createModalConfig('DelAudio', Components.DelAudioModal, { audioArr, data: delAudioData }),
    HandleVolumeModal: createModalConfig('HandleVolume', Components.HandleVolumeModal, { audioArr, data: handleVolumeData }),
    HandleAudioModal: createModalConfig('HandleAudio', Components.HandleAudioModal, { audioArr, data: handleAudioData }),
    VideoModal: createModalConfig('Video', Components.VideoModal, { audioArr, data: videoData , parentLayerOptions, functionOptions, addFunction: () => { showModal('Function', 'edit') } }),
    ShakeModal: createModalConfig('Shake', Components.ShakeModal, { data: shakeData }),
    StopShakeModal: createModalConfig('StopShake',Components.StopShakeModal,{}),
    FlickerModal: createModalConfig('Flicker', Components.FlickerModal, { data: flickerData }),
    AutoPlayModal: createModalConfig('AutoPlay', Components.AutoPlayModal, { parentLayerOptions, textStyleOptions, previewList, data: autoPlayData,partVarOptions ,addTextStyle: () => { showModal('TextStyle', 'edit') }}),
    ShowOrHiddenModal: createModalConfig('ShowOrHidden', Components.ShowOrHiddenModal, { data: showOrHiddenData, handlecomArr: moveObjArr ,parentLayerOptions,textStyleOptions,previewList }),
    DisappearedModal: createModalConfig('Disappeared', Components.DisappearedModal, { data: disappearedData, handlecomArr: moveObjArr ,parentLayerOptions,textStyleOptions,previewList }),
    MoveModal: createModalConfig('Move', Components.MoveModal, { data: moveData, handlecomArr: moveObjArr ,parentLayerOptions,textStyleOptions,previewList }),
    ScaleModal: createModalConfig('Scale', Components.ScaleModal, { data: scaleData, handlecomArr: scaleObjArr ,parentLayerOptions,textStyleOptions,previewList }),
    RotateModal: createModalConfig('Rotate', Components.RotateModal, { data: rotateData, handlecomArr: moveObjArr,parentLayerOptions,textStyleOptions,previewList  }),
    TransparentModal: createModalConfig('Transparent', Components.TransparentModal, { data: transparentData, handlecomArr: moveObjArr,parentLayerOptions,textStyleOptions,previewList  }),
    FilterModal: createModalConfig('Filter', Components.FilterModal, { data: filterData, handlecomArr: filterObjArr,parentLayerOptions,textStyleOptions,previewList }),
    MaskModal: createModalConfig('Mask', Components.MaskModal, { data: maskData, handlecomArr: filterObjArr,parentLayerOptions,textStyleOptions,previewList }),
    RollModal: createModalConfig('Roll', Components.RollModal, { data: rollData, handlecomArr: moveObjArr,parentLayerOptions,textStyleOptions,previewList }),
    DelayModal: createModalConfig('Delay', Components.DelayModal, { data: delayData }),
    ScrollViewModal: createModalConfig('ScrollView', Components.ScrollViewModal, { parentLayerOptions, textStyleOptions, previewList, data: scrollViewData }),
    VarDisplayModal: createModalConfig('VarDisplay', Components.VarDisplayModal, { partVarOptions, textStyleOptions, parentLayerOptions, previewList, data: varDisplayData }),
    AddMouseListenerModal: createModalConfig('MouseListener', Components.AddMouseListenerModal, { modalFlag, data: mouseListenerData, functionOptions, mouseEventOperationOptions, addFunction: () => { showModal('Function', 'edit') } }),
    UiCreateParticleModal: createModalConfig('ui_createParticle', Components.UiCreateParticleModal, { data: createParticleData,parentLayerOptions }),
    UiCreateSkeletonModal: createModalConfig('Skeleton', Components.UiCreateSkeletonModal, { data: createSkeletonData, parentLayerOptions, textStyleOptions, previewList, partVarOptions }),
    ChangeSpineModal: createModalConfig('act_changeSpine', Components.ChangeSpineModal, { data: changeSpineData, handlecomArr: SpineObjArr ,parentLayerOptions,textStyleOptions,previewList }),
    SpecialSliderModal: createModalConfig('ui_createSpecialSlider', Components.SpecialSlider, { data: createSpecialSliderData, parentLayerOptions,textStyleOptions,previewList }),
    GameLockModal: createModalConfig('GameLock', Components.GameLockModal, {}),
    CommentModal: createModalConfig('Comment', Components.CommentModal, { data: commentData }),
    CreateChatModal: createModalConfig('CreateChat', Components.CreateChatModal, { parentLayerOptions, textStyleOptions, previewList, data: createChatData }),
    CreateMessageModal: createModalConfig('CreateMessage', Components.CreateMessageModal, { functionOptions, parentLayerOptions, parentChatOptions, textStyleOptions, previewList, data: createMessageData, add: (flag?: ModalType) => { showModal(flag || 'TextStyle', 'edit') }, addFunction: () => { showModal('Function', 'edit') } }),
    ChatControlModal: createModalConfig('ChatControl', Components.ChatControlModal, { chatArr, data: chatControlData }),
    MessageClearModal: createModalConfig('MessageClear', Components.MessageClearModal, { messageArr, data: messageClearData }),
    VideoControlModal: createModalConfig('videoControl', Components.VideoControlModal, {data:videoControlData}),
    TextUpdateModal: createModalConfig('textUpdate', Components.TextUpdateModal, {data:textUpdateData}),
    CreateWorld: createModalConfig('CreateWorld', Components.CreateWorldModal, {data: createWorldData}),
    CreateBody: createModalConfig('CreateBody', Components.CreateBodyModal, {data: createBodyData}),
    CreateShape: createModalConfig('CreateShape', Components.CreateShapeModal, {data: createShapeData, bodyArr}),
    ApplyForce: createModalConfig('applyForce', Components.ApplyForceModal, { data: applyForceData, bodyArr }),
    ApplyImpulse: createModalConfig('applyImpulse', Components.ApplyImpulseModal, { data: applyImpulseData, bodyArr }),
    SetVelocity: createModalConfig('setVelocity', Components.SetVelocityModal, { data: velocityData, bodyArr }),
    SetAngVel: createModalConfig('setAngVel', Components.SetAngVelModal, { data: angVelData, bodyArr }),
    CreateCollisionHandler: createModalConfig('createCollisionHandler', Components.CreateCollisionHandlerModal, { data: createCollisionHandlerData, shapeObjArr, addFunction: () => { showModal('Function', 'edit') }, functionOptions }),
    AddPostStepHandler: createModalConfig('addPostStepHandler', Components.AddPostStepHandlerModal, { data: addPostStepHandlerData, addFunction: () => { showModal('Function', 'edit') }, functionOptions }),
    CreateCheatDetectHandler: createModalConfig('createCheatDetect', Components.CreateCheatDetectModal, { data: createCheatDetectData }),
  };

  // 选择常用组件弹窗操作
  const showSelectComponent = useCallback(() => setIsSelectComponentModalFlag(true), [setIsSelectComponentModalFlag]);
  const selectComponentCancel = useCallback(() => setIsSelectComponentModalFlag(false), [setIsSelectComponentModalFlag]);
  const selectComponentOk = async (data: { name: string; flag: string | undefined; }) => {
    console.log('----selectComponentOk', data);
    let name = !data.flag ? data.name : `${data.name}$${data.flag}`
    let findItem = oftenMoudel.find(item => item === name);

    if(findItem) {
      message.error(text.message30);
      return;
    }
    await addFavorItemApi(name);
    setOftenMoudel(obj => ([ ...obj, name]));
    setIsSelectComponentModalFlag(false);
  }

  const items: MenuProps['items'] = [
    {
      label: text.delete,
      key: '1',
      icon: <DeleteOutlined/>
    },
  ];
  const handleMenuClick = async (_e: any, name: string) => {
    console.log('删除常用组件item', name);
    await deleteFavorItemApi(name);
    setOftenMoudel(oftenMoudel.filter(item => item !== name));
  }

  // 事件流撤销、重做操作
  const handleEventUndo = async () => {
    eventHistory.undo();
    const newList = eventHistory.getArray();
    const newCodeValue = allTransFromCodeFn(newList, moduleList);
    const success = await saveCodeFn(newCodeValue);

    if(!success) return false;
    setMyCodeValue(newCodeValue);
    setList(newList);
    updateStacks();
    setMyIsLoading(true);
  }
  const handleEventRedo = async () => {
    eventHistory.redo();
    const newList = eventHistory.getArray();
    const newCodeValue = allTransFromCodeFn(newList, moduleList);
    const success = await saveCodeFn(newCodeValue);

    if(!success) return false;
    setMyCodeValue(newCodeValue);
    setList(newList);
    updateStacks();
    setMyIsLoading(true);
  }

  /**
   * jsx 结构
   */
  // 组件tab
  const tabItems = [
    {
      label: text.common,
      key: '1',
      children: <div className={style.tabContent}>
        {
          oftenMoudel.map((item: any) => (
            <Dropdown key={item} menu={{ items, onClick: (e)=> {handleMenuClick(e, item)} }} trigger={['contextMenu']}>
              <Button 
                type='primary'
                key={item}
                onClick={() => {showModal(item)}}
                className={style.btnItem}
              >
                { getMoudleLabel(item) }
              </Button>
            </Dropdown>
          ))
        }
        <Button type='primary' onClick={showSelectComponent} className={style.btnItem}><PlusOutlined /></Button>
      </div>
    },
    {
      label: text.resource,
      key: '2',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{ text.characters }</p>
        { resourcesMoudle.chart.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.image }</p>
        { resourcesMoudle.image.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.music }</p>
        { resourcesMoudle.music.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.video }</p>
        { resourcesMoudle.video.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
      </div>
    },
    {
      label: text.control,
      key: '3',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{ text.common2 }</p>
        { controlMoudle.common.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.btn }</p>
        { controlMoudle.button.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.socialize }</p>
        { controlMoudle.socializa.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.view }</p>
        { controlMoudle.view.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
      </div>
    },
    {
      label: text.animation,
      key: '4',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{ text.animation }</p>
        { effectMoudle.effect.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.popupText216 }</p>
        { effectMoudle.fullEffect.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
      </div>
    },
    {
      label: text.logic,
      key: '5',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{ text.logic }</p>
        { logicalMoudle.logical.map(item => (
          <Button 
            type='primary'
            key={item.name+item.flag}
            onClick={() => {showModal(item.name, item.flag)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
        <p className={style.subTitle}>{ text.numericalValue }</p>
        { logicalMoudle.numerical.map(item => (
          <Button 
            type='primary'
            key={item.name}
            onClick={() => {showModal(item.name)}}
            className={style.btnItem}
          >
            { item.label }
          </Button>
        )) }
      </div>
    },
    {
      label: text.event,
      key: '6',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{text.listen}</p>
        {triggerModule.listener.map(item => (
          <Button
            type='primary'
            key={item.name + item.flag}
            onClick={() => { showModal(item.name, item.flag) }}
            className={style.btnItem}
          >
            {item.label}
          </Button>
        ))}
      </div>
    },
    {
      label: text.high,
      key: '7',
      children: <div className={style.tabContent}>
        <p className={style.subTitle}>{text.highText1}</p>
        {highModule.physicsEngine.map(item => (
          <Button
            type='primary'
            key={item.name + item.flag}
            onClick={() => { showModal(item.name, item.flag) }}
            className={style.btnItem}
          >
            {item.label}
          </Button>
        ))}
      </div>
    }
  ]

  //预览缩放计算
  const viewBoxRef = useRef<HTMLDivElement>(null)
  const contentBoxRef = useRef<HTMLDivElement>(null)
  const viewBoxSize = useSize(viewBoxRef)
  const contentBoxSize = useSize(contentBoxRef)
  const viewBoxScale = useMemo<number>(() => {
    if (!viewBoxSize || !contentBoxSize) return 0
    let { width, height } = fullScreenPreview ? contentBoxSize : viewBoxSize
    let isHorizontalMode = true
    if (gameSize.width >= gameSize.height) {
      isHorizontalMode = width / gameSize.width * gameSize.height <= height
    } else {
      isHorizontalMode = height / gameSize.height * gameSize.width > width
    }
    return isHorizontalMode ? width / gameSize.width : height / gameSize.height
  }, [viewBoxSize, gameSize, fullScreenPreview, contentBoxSize])

  //节点切换关闭全屏
  useEffect(()=>{
    setFullScreenPreview(false)
  },[selectNode])

  const previewDom = useMemo(()=><Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} />,[parentLayerOptions, previewList, textStyleOptions])
  return (
    <>
      <div className={style.contentBox} ref={contentBoxRef}>
        <div className={`${style.spinBox} ${myIsLoading ? style.spinActive : ''}`}>
          <div className={style.mask}></div>
          <Spin className={style.spin} size='large' />
        </div>
        <div className={style.contentBoxLeft}>
          <Flex className={style.title}>
            <ConfigProvider theme={theme1}>
              <Tabs activeKey={modeList.find((_, i) => i === modeFlag)?.key || ''} items={modeList} onChange={(val) => { toggleMode(modeList.findIndex(item => item.key === val)) }} />
            </ConfigProvider>
          </Flex>
          { modeFlag === 0
            && <>
            <div className={`${style.eventList} ${modeFlag === 0 ? style.eventListActive : ''}`}>
              <EventList expandFlag={expandFlag} listItemActive={listItemActive} itemClick={itemClick} list={list} myUpdateEventItem={myUpdateEventItem} handleModifyEvent={handleModifyEvent}></EventList>
            </div>
            <CodeInfo plotKey={selectNode.key} currentPlotTotal={currentPlotTotal}>
              <Button onClick={handleEventUndo} disabled={undoDisable} shape="circle" className={`${style.commandsIcon} ${style.undo}`} icon={<RollbackOutlined />}></Button>
              <Button onClick={handleEventRedo} disabled={redoDisable} shape="circle" className={`${style.commandsIcon} ${style.redo}`} icon={<RollbackOutlined />}></Button>  
            </CodeInfo> 
            </>
          }
          {
            modeFlag === 1
            && <div 
              // className={`${style.myTextArea} ${modeFlag === 1 ? style.codeActive : ''} myTextarea`} 
              className={`${style.myTextArea} myTextarea`} 
              style={{ height: `calc(100% - 46px)` }}
            >
              { reRenderKey 
                && <MyCodeMirror 
                    key={reRenderKey} 
                    itemClick={itemClick} 
                    list={list} 
                    handleModifyEvent={handleModifyEvent} 
                    listItemActive={listItemActive[0]} 
                    plotKey={selectNode.key} 
                    currentPlotTotal={currentPlotTotal} 
                    setErrorLines={setErrorLines} 
                    errorLines={errorLines} 
                    value={myCodeValue} 
                    codeBlur={codeBlur}>
                  </MyCodeMirror>}
            </div>
          }
        </div>
        <div className={style.contentBoxRight}>
          <div className={style.title}>{ text.viewText }</div>
          <div className={style.viewBox} style={{ height: gameInfo.resolution === 'upright' || gameInfo.resolution === 'largeUpright' ? 400 : 220 }} ref={viewBoxRef}>
            {!fullScreenPreview && <div onClick={()=>{setFullScreenPreview(true)}} className={style.view} style={{'--viewBox-scale':viewBoxScale}as CSSProperties}>
              {previewDom}
            </div>}
            <div className={style.viewBoxTips}>{text.popupText292}</div>
          </div>
          <ConfigProvider theme={theme2}>
            <Tabs
              className={style.tabsBox}
              type="card"
              items={tabItems}
            />
          </ConfigProvider>
        </div>
        {fullScreenPreview && <div onClick={()=>{setFullScreenPreview(false)}} className={style.fullScreenPreview}>
          <div className={style.fullScreenPreviewScale}  style={{'--viewBox-scale':viewBoxScale}as CSSProperties}>{previewDom}</div>
        </div> }
      </div>
      
      {Object.keys(modals).map(key => {
        const { flag, component: ModalComponent, props } = modals[key];
        return flag ? <ModalComponent key={key} {...props} /> : null;
      })}
      {/* 添加常用组件弹窗 */}
      { isSelectComponentModalFlag && <SelectComponentModal open={isSelectComponentModalFlag} onCancel={selectComponentCancel} onOk={selectComponentOk} /> }
    </>
  );
}
const theme1: ThemeConfig  = {
  token:{
    colorPrimary: "#FF2453"
  },
  components: {
    Tabs: {
      horizontalItemGutter: 0,
      horizontalItemPadding: "12px 35px",
      lineWidthBold: 4
    },
  }
}
const theme2: ThemeConfig  = {
  token:{
    colorPrimary: "#4C4C4C"
  },
  components: {
    Tabs: {
      cardBg: "rgb(240, 240, 240)",
      algorithm: true,
      colorText: "rgb(54, 54, 54)",
      colorBgContainer: "rgb(255, 36, 83)",
      itemSelectedColor: "rgb(255, 255, 255)",
      cardHeight: 60,
      cardGutter: 0,
      cardPadding: "8px 16px",
      lineWidth: 0
    },
    Button: {
      colorPrimary: "rgb(240,240,240)",
      colorTextLightSolid: "#000",
      fontWeight: 900,
      colorPrimaryHover: "#D5D5D5",
      primaryShadow: "0 0px 0 rgba(0,0,0,0)",
      controlHeight: 32,
      colorPrimaryActive: "#4C4C4C",
      borderRadius:4,
      paddingInline:0,
    },
  }
}
