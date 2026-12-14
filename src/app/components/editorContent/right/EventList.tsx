import style from '../page.module.scss';
import { Tree, Dropdown, message } from 'antd';
import type { MenuProps, TreeProps } from 'antd';
import React, { useState, useContext, useEffect, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import { getGoodsListApi } from '@/app/api/goods';
import {
  RightOutlined,
  DeleteOutlined,
  // FormOutlined,
  CopyOutlined,
  ScissorOutlined,
  SnippetsOutlined,
} from '@ant-design/icons';
import { EventListProps, EventItem, OpenDialogData, LogicalLockData, ConditionData, FunctionData, VarOperationData, WhileData, HandleAudioData } from '@/types/modalType';
import type { RootState } from "@/lib/store";
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import { 
  updateExpandedKeys,
  updateListItemActive,
  updateIsShear,
} from '@/lib/features/eventList/eventListSlice';
import { 
  findPath, 
  getTagContent, 
  findNodeByKey, 
  updateEventList, 
  findParentNodeByKey, 
  contains,
  isMyTypeComponent,
  filterTopLevelContainedElements,
  createUuid, 
  hasChildrenKeys, 
  initVarOrArr,  
  isMacOS,
  myClone,
  flattenTree,
  getAllChildren
} from '@/common';
import {
  moduleList
} from '@/common/variable';

const { TreeNode } = Tree;

export default function EventList(props: EventListProps) {
  const { list, handleModifyEvent, itemClick, listItemActive, myUpdateEventItem, expandFlag } = props;
  const text = useContext(LanguageContext);
  const dispatch = useAppDispatch();
  const plotTreeListStr = useAppSelector((state:RootState) => state.home.plotTreeList);
  const expandedKeysRx = useAppSelector((state: RootState) => state.eventList.expandedKeys);
  const blockOpen = useAppSelector((state: RootState) => state.config.preferenceData.blockOpen);
  const copyItem = useAppSelector((state: RootState) => state.eventList.listItemActive);
  // const [copyItem, setCopyItem] = useState({});
  // const [isShear, setIsShear] = useState(false);
  const isShear = useAppSelector((state: RootState) => state.eventList.isShear);
  const cheatDetectList = useAppSelector(state => state.cheatDetect.cheatDetectList);
  const [myListItemActive, setMyListItemActive] = useState<any[]>(listItemActive);
  const [goodsList, setGoodsList] = useState([]);
  const [messageApi, contextHolder] = message.useMessage();

  const [isCtrlPressed, setIsCtrlPressed] = useState(false); // 是否按下 Ctrl 键
  const [isShiftPressed, setIsShiftPressed] = useState(false); // 是否按下 Shift 键

  // 拖拽前的原始索引
  const [originalIndex, setOriginalIndex] = useState<number>(0);
  
  const options = [
    { value: 'ActionEffectType.none', label: text.popupText2 },
    { value: 'ActionEffectType.opacity', label: text.popupText145 }
  ];

  const plotTreeList = useMemo(() => {
    return JSON.parse(plotTreeListStr)
  }, [plotTreeListStr]);
  
  useEffect(() => {
    if(list.find(item => item.myType === 'createLock')) {
      init()
    }
    if(list.length > 0 && expandFlag) {
      const arr = hasChildrenKeys(list);
      
      console.log('-----初始化展开', arr);
      blockOpen && dispatch(updateExpandedKeys(arr));
    }
  }, [blockOpen, dispatch, expandFlag, list]);

  useEffect(() => {
    setMyListItemActive(listItemActive);
  }, [listItemActive]);

  useEffect(() => {
    const handleKeyDown = async (e: { ctrlKey: any; metaKey: any; key: string; preventDefault: () => void; stopPropagation: () => void; }) => {
      if(document.activeElement?.tagName !== 'BODY') return false;
      if ((!isMacOS() && e.ctrlKey) || (isMacOS() && e.metaKey)) {
        setIsCtrlPressed(true);
      }
      if(e.key === 'Shift') {
        setIsShiftPressed(true);
      }
      if((e.ctrlKey || e.metaKey) && e.key === 'c'){
        e.preventDefault();
        e.stopPropagation();
        console.log('----------ccc', myListItemActive);
        
        copyFn(myListItemActive);
      }
      if((e.ctrlKey || e.metaKey) && e.key === 'x'){
        e.preventDefault();
        e.stopPropagation();
        console.log('----------ccc', myListItemActive);
        
        copyFn(myListItemActive, 'shear');
      }
      if((e.ctrlKey || e.metaKey) && e.key === 'v'){
        e.preventDefault();
        e.stopPropagation();
        
        stickupFn(myListItemActive);
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        console.log('Delete key was pressed');
        deleteFn(myListItemActive);
      }
    }
    const handleKeyUp = (e: any) => {
      if ((!isMacOS() && e.keyCode === 17) || (isMacOS() && e.keyCode === 91)) {
        setIsCtrlPressed(false);
      }
      if(e.key === 'Shift') {
        setIsShiftPressed(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // 清理函数
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [list, myListItemActive, copyItem, isShear]);

  /**初始化 */
  async function init() {
    try {
      const res = await getGoodsListApi()
      const data = res.data ? JSON.parse(res.data) : [];

      setGoodsList(data);
    } catch (e) {
      console.error(e)
    }
  }
  const moveObjFn = (obj: EventItem[]) => {
    return filterTopLevelContainedElements(obj);
  }
  // 过滤与创建新的key
  const copyObjFn = (obj: EventItem[]) => {
    const newList = filterTopLevelContainedElements(obj);
    console.log('----过滤被包含的元素：', newList);

    function regenerateKeys(arr: any[]): any[] {
      return arr.map(item => {
        // 创建新对象并保留其他属性
        const newItem = { ...item, key: createUuid() };
    
        // 递归处理 ifBranch
        if (newItem.ifBranch) {
          newItem.ifBranch = {
            ...newItem.ifBranch,
            key: createUuid(),
            children: regenerateKeys(newItem.ifBranch.children || [])
          };
        }
    
        // 递归处理 elIfBranch
        if (newItem.elIfBranch && Array.isArray(newItem.elIfBranch)) {
          newItem.elIfBranch = newItem.elIfBranch.map((branch: { children: any; }) => ({
            ...branch,
            key: createUuid(),
            children: regenerateKeys(branch.children || [])
          }));
        }
    
        // 递归处理 elseBranch
        if (newItem.elseBranch) {
          newItem.elseBranch = {
            ...newItem.elseBranch,
            key: createUuid(),
            children: regenerateKeys(newItem.elseBranch.children || [])
          };
        }
    
        // 递归处理 children
        if (newItem.children && Array.isArray(newItem.children)) {
          newItem.children = regenerateKeys(newItem.children);
        }
    
        return newItem;
      });
    }
    return regenerateKeys(newList);
  }
  // 复制
  const copyFn = (thatListItemActive: (EventItem | number)[], flag?: string) => {
    const errorMsg = flag === 'shear' ? text.personMetaText9 : text.personMetaText7;
    const successMsg = flag === 'shear' ? text.personMetaText8 : text.personMetaText5;
    const thatIsShear = flag === 'shear' ? true : false;
    
    if(isMyTypeComponent(thatListItemActive)) {
      messageApi.error(errorMsg);
      dispatch(updateListItemActive([]));
      dispatch(updateIsShear(false));
    } else {
      messageApi.success(successMsg);
      const newList = myClone(thatListItemActive).filter((item: any) => typeof item === 'object' && 'myType' in item);
      console.log('-----复制的内容：', newList);
      dispatch(updateListItemActive(newList));
      dispatch(updateIsShear(thatIsShear));
    }
  }
  // 粘贴
  const stickupFn = (newListItemActive: any) => {
    console.log('-------粘贴啊')
    if(copyItem.length > 0) {
      const thatCopyItem = copyItem as EventItem[];
      const addItem = copyObjFn(thatCopyItem);
      let mySelectNode: EventItem | null = newListItemActive;
      let newList = myClone(list);

      if(isShear) newList = removeObjectByKey(newList, thatCopyItem.map(item => item.key));
      console.log('-------执行复制', addItem);
      const targetItem = newListItemActive[0];
      if(targetItem === -1) {
        mySelectNode = null;
      } else if(targetItem.key.indexOf('_') > -1) {
        // 函数与条件的额外处理
        mySelectNode = {
          ...targetItem,
          key: targetItem.key.replace('_', '')
        }
      } else if('children' in targetItem && targetItem.children && targetItem.myType !== 'function') {
        mySelectNode = targetItem;
      } else {
        mySelectNode = findParentNodeByKey(newList, targetItem.key);
      }
      console.log('------mySelectNode:', mySelectNode, '-----thatCopyItem:', addItem);
      if(!mySelectNode) {   // 没找到 默认为最外层
        let index = newList.findIndex((node: { key: string; }) => node.key === targetItem.key);

        if(index !== -1) {
          addItem.forEach((childItem, childIndex) => {
            newList.splice(index+1+childIndex, 0, childItem);
          })
        }
        else {
          addItem.forEach((childItem) => {
            newList.push(childItem);
          })
        }
      } else updateEventList(newList, addItem, mySelectNode);

      console.log('-------复制后的newList：', newList);
      // 循环、条件、函数需要刷新列表 ？
      // if(hasChildrenComponents.includes(addItem.myType)) {
      //   myUpdateEventItem(newList, 1);
      // } else {
      //   myUpdateEventItem(newList);
      // }
      myUpdateEventItem(newList);
    }
  }
  // 删除
  const deleteFn = (newListItemActive: any) => {
    const keyArr = newListItemActive.map((childItem: any) => childItem.key || -1);

    let newList = removeObjectByKey(list, keyArr);

    myUpdateEventItem(newList);
    setMyListItemActive([-1]);
  }

  // 转化成事件流文本
  const formatEventTextFn = (obj: any) => {
    const title = moduleList.find(item => obj.myType === item.value)?.label
    const myName = obj.name || obj.tab?.name || '';
    let str = `${title || obj.code} ${myName}`;

    switch (obj.myType) {
      case 'VariableDeclaration':
        str += `=${obj.value}`
        break;
      case 'RichText':
        {
          str += ` ${getTagContent(obj.label?.string)}`
        }
        break;  
      case 'random':
        {
          str += `@${obj.typeKey}=${text.popupText82}(${obj?.minValue},${obj?.maxValue})`
        }
        break;  
      case 'countMax':
      case 'countMin':
        {
          const codeText = obj.myType === 'countMax' ? text.popupText83 : text.popupText84;

          str += `@${obj.typeKey}=${codeText}(${obj?.countArr.map((item: { typeKey: any; }) => item.typeKey).join(',')})`
        }
        break;
      case 'BinaryExpression':
        {
          const thatData = obj as VarOperationData;

          if(thatData.data.length > 0) {
            str += `@`
            thatData.data.forEach((item, index) => {
              if(index === 0) str += `${item.typeKey}=`
              else str += `${initVarOrArr(item)} ${item.operation} `
            });
            
          }
        }
        break;
      case 'sysdialog_On':
        {
          let thatData = obj as OpenDialogData;
          str += ` "${thatData.roleNameContent?.label?.string}"：${getTagContent(thatData.dialogContent?.label?.string)}`
        }
        break;
      case 'createLock':
        {
          const thatData = obj as LogicalLockData;
          
          const findObj = goodsList.find((item: { id: string; }) => item.id === thatData.productId)
          console.log('-----findObj', findObj);
          if(findObj) {
            let thatObj = findObj as {name: string};

            str += ` ${thatObj.name}`
          }
        }
        break;
      case 'audio_pauseAudio':
        {
          const thatData = obj as HandleAudioData;
          str += `${thatData.name ? '' : text.musicBtn1}`
        }
        break;
      case 'audio_resumeAudio':
        {
          const thatData = obj as HandleAudioData;
          str += `${thatData.name ? '' : text.musicBtn1}`
        }
        break;
      case 'audio_volumeTo':
        {
          const thatData = obj as HandleAudioData;
          str += `${thatData.name ? '' : text.musicBtn1}`
        }
        break;
      case 'as_display':
      case 'as_jump':
        {
          const id = obj.to_resId?.replace('$', '');
          let path = findPath(plotTreeList, id);
          let effectStr = options.find((item: any) => obj.effectType === item.value)?.label;
          let pathText = '';
          
          if(path) {
            path.shift();
            pathText = path.join('->');
          }
          str += `  ${obj.myType === 'as_display' ? text.popupText144 : text.jump}：${pathText}  ${text.popupText139}：${effectStr}`
        }
        break;
      case 'act_changeIndex':
        {
          str += `  ${obj.target_name}  ${text.popupText27}：${obj.indexTo}`
        }
        break;
      case 'act_toggleLayer':
        {
          str += `  ${obj.target1}  ${obj.target2}`
        }
        break;
      // case 'ui_createAutoRunButton':
      //   {
      //     str += `${'\u2003'}${text.location}：(${obj?.node?.position?.x},${obj?.node?.position?.y})${'\u2003'}${text.anchorPoint}：(${obj?.transform?.anchor?.x},${obj?.transform?.anchor?.y})${'\u2003'}${text.popupText29}：${obj?.switch ? text.popupText31: text.popupText32}${'\u2003'}${text.popupText28}：${obj?.in_node_name ? obj.in_node_name : "window"}`
      //   }
      //   break;
      case 'act_Flicker':
        {
          str += `${'\u2003'}${text.popupText217}：${obj?.num}`
        }
        break;
      case 'act_shakeScreen':
        {
          str += `${'\u2003'}${text.popupText143}：${obj?.shakeOverType==='ActionShakeType.Time' ? obj?.duration/1000+'s' : text.popupText220}`
        }
        break;
      case 'act_show' :
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_hide' :
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_remove' :
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_moveTo':
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_scaleTo':
        {
          str += `${'\u2003'}${obj?.target_name}${'\u2003'}X：${obj?.toScale?.sx}%${'\u2003'}Y：${obj?.toScale?.sy}%`
        }
        break;
      case 'act_rotateTo':
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_opacityTo':
        {
          str += `${'\u2003'}${obj?.target_name}${'\u2003'}${text.codeText4}：${obj?.opacityTo}%`
        }
        break;
      case 'act_filter':
        {
          let typeText = ''
          obj?.type === 'ActionFilterType.GaussionBlur' && (typeText = text.popupText245)
          obj?.type === 'ActionFilterType.Lightness' && (typeText =text.popupText246)
          obj?.type === 'ActionFilterType.Gray' && (typeText = text.popupText247)
          str += `${'\u2003'}${obj?.target_name}${'\u2003'}${typeText}`
        }
        break;
      case 'act_changeMaskTo':
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_changeMaskBy':
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;
      case 'act_flip':
        {
          str += `${'\u2003'}${obj?.target_name}`
        }
        break;  
      case 'act_delay':
        {
           str += `${'\u2003'}${obj?.duration/1000}s`
        }
        break;  
      case 'ui_createVarDisplay':
        {
          str += `${'\u2003'}${text.popupText270}：${(()=>{
            let code = typeof obj?.varUpFunc === 'string' ? obj.varUpFunc : '';
            if (!code) { code = typeof obj?.varUpFunc?.code === 'string' ? obj.varUpFunc.code : ''; }
            if (!code) { code = typeof obj?.bindFunc?.upAny === 'string' ? obj.bindFunc.upAny : ''; }
            return code 
          })()}`
        }
        break
      case 'addMouseListener':
        {
          let operation='';
          let thatTitle='';

          switch (obj.mouseType) {
            case 'EventMouseType.onTouchEntered':
              thatTitle = text.listenText1;
              operation = text.listenText3;
              break;
            case 'EventMouseType.onTouchLeft':
              thatTitle = text.listenText1;
              operation = text.listenText4;
              break;
            case 'EventMouseType.onDragEnded':
              thatTitle = text.listenText2;
              operation = text.listenText5;
              break;
            case 'EventMouseType.Up':
              thatTitle = text.popupText279;
              operation = text.popupText283;
              break;
            case 'EventMouseType.Down':
              thatTitle = text.popupText279;
              operation = text.popupText284;
              break;
          }
          str = `${thatTitle} ${text.popupText81}：${operation}${'\u2003'}${text.popupText281}：${obj?.target_name}${'\u2003'}${text.popupText282}：${obj?.listener}`
        }
        break;
      case 'act_changeSpine':
        {
          str += ` ${obj?.target_name}`
        }
        break;
      case 'ui_createSpecialSlider':
        {
          let typeText = ''
          obj?.slider_type === 'SliderType.BgMusic' && (typeText = text.bgMusic) //背景音乐
          obj?.slider_type === 'SliderType.EffectMusic' && (typeText = text.sound) //音效
          obj?.slider_type === 'SliderType.DialogSpeed' && (typeText = text.dialogSpeed) //对话速度
          obj?.slider_type === 'SliderType.AutoSpeed' && (typeText = text.autoSpeed) //对话切换间隔速度
          str += ` ${text.type}：${typeText}`
        }
        break;
      case 'Comment':
        {
          str += `\n${obj.value}`
        }
        return <pre>{str}</pre>
      case 'video_resumeAll':
        {
          str = text.videoResumeAll
        }
        break;
      case 'video_pauseAll':
        {
          str = text.videoPauseAll
        }
        break;
      case 'createMessage': 
        {
          str += ` ${text.socializeText12}：${obj.in_node_name}`
        }
        break;
      case 'messageClear':
        {
          str = `${text.socializeText16} ${obj.id} ${text.socializeText12}：${obj.name}`
        }
        break;
      case 'textUpdate':
        {
          str = text.popupText357
        }
        break;
      case 'createCollisionHandler':
        {
          str += `${text.highText30}1：${obj?.type1} ${text.highText30}2：${obj?.type2}`
        }
        break;
      case 'addPostStepHandler':
        {
          str += `${text.dataBtn25}：${obj?.func}`
        }
        break;
      case 'createCheatDetect':
        {
          str += `:${cheatDetectList.find(item => item.id === obj?.conditionId)?.name}`
        }
        break;

    }

    return str
  }

  const myItemClick = (e: React.MouseEvent<HTMLDivElement>, item: EventItem | number, flag?: string) => {
    console.log('---------myItemClick.flag', flag, '----myItemClick.item:', item, '----ctrlFlag:', isCtrlPressed, '--shiftFlag:', isShiftPressed);
    e.stopPropagation();
    let obj = item;

    switch (flag) {
      case 'fun':
        {
          const thatItem = item as FunctionData;
          
          obj = {
            ...thatItem,
            key: `${thatItem.key}_`
          };
        }
        break;
      case 'condition':
        {
          const thatItem = item as ConditionData;
          obj = {
            ...thatItem,
            key: `${thatItem.key}_`
          };
        }
        break;
      case 'while':
        {
          const thatItem = item as WhileData;

          obj = {
            ...thatItem,
            key: `${thatItem.key}_`
          };
        } 
        break; 
    }

    if(isCtrlPressed) {
      const newList = contains(myListItemActive, obj)
      ? myListItemActive.filter((childItem) => {
        if (typeof childItem === "object" && typeof obj === "object") {
          // 深度比较对象
          return JSON.stringify(childItem) !== JSON.stringify(obj);
        }
        // 其他类型直接比较
        return childItem !== obj;
      }) 
      : [...myListItemActive, obj];

      setMyListItemActive(newList);
      itemClick(newList);
    } else if(isShiftPressed) {
      console.log('----shift多选啊');
      if(item === -1 || myListItemActive[myListItemActive.length - 1] === -1) return;

      const thatItem = item as EventItem;
      const flatList = flattenTree(list); // 先把树变成一维数组
      console.log('------转化成key的一维数组：', flatList, myListItemActive[myListItemActive.length - 1].key, thatItem.key);
      const index1 = flatList.findIndex(item2 => item2 === myListItemActive[myListItemActive.length - 1].key);
      const index2 = flatList.findIndex(item2 => item2 === thatItem.key);
      console.log('-----查询到的index', index1, index2);

      if (index1 === -1 || index2 === -1) return false; // 如果找不到 key，退出
      
      const start = Math.min(index1, index2);
      const end = Math.max(index1, index2);

      const selectKey = flatList.slice(start, end + 1);
      console.log('-------shift选中区间的数组', selectKey);

      const selectedNodes = selectKey.map(key => findNodeByKey(list, key)).filter((node): node is EventItem => node !== undefined); // 过滤掉 null
      const allChildren = getAllChildren(selectedNodes);
      const uniqueArray = Array.from(new Map(allChildren.map(item => [item.key, item])).values());
      console.log('-----过滤后的数组：', uniqueArray);
      setMyListItemActive(uniqueArray);
      itemClick(uniqueArray);
    } else {
      setMyListItemActive([obj]);
      itemClick([obj]);
    }
  }
  const onOpenChange = (open: boolean, item: EventItem) => {
    if(!open) return false;
    if(!contains(myListItemActive, item)) {
      setMyListItemActive([item]);
      itemClick([item])
    }
  }

  const myHandleModifyEvent = (item: any) => {
    handleModifyEvent(item)
  }

  // 批量删除key数组
  function removeObjectByKey(arr: any[], keysToRemove: string[]) {
    console.log('--------arr', arr);
    return arr.reduce((result, item) => {
      // 如果 item.key 在 keysToRemove 数组中，跳过此项（即删除它）
      if (keysToRemove.includes(item.key)) {
        return result;
      }
  
      // 如果有 children，递归处理
      if (item.children && Array.isArray(item.children)) {
        item.children = removeObjectByKey(item.children, keysToRemove);
      }
      
      if (item['ifBranch'] && Array.isArray(item['ifBranch'].children)) {
        item['ifBranch'] = {
          ...item['ifBranch'],
          children: removeObjectByKey(item['ifBranch'].children, keysToRemove),
        };
      }
      
      if (item['elIfBranch']) {
        item['elIfBranch'] = removeObjectByKey(item['elIfBranch'], keysToRemove);
      }
      
      if (item['elseBranch']) {
        item['elseBranch'] = {
          ...item['elseBranch'],
          children: removeObjectByKey(item['elseBranch'].children, keysToRemove),
        };
      }
  
      // 无论 children 是否有变动，父元素都会被保留
      result.push(item);
      return result;
    }, []);
  }

  const handleMenuClick = (e: any, key: string) => {
    const thatItem = findNodeByKey(list, key);
    switch (e.key) {
      case '1':   // 删除
        thatItem && deleteFn(myListItemActive);
        break;
      case '2':   // 粘贴
        thatItem && stickupFn(myListItemActive);
        break;
      case '3':   // 剪切
        thatItem && copyFn(myListItemActive, 'shear');
        break;
      case '4':   // 复制
        thatItem && copyFn(myListItemActive);
        break;
    }
  }

  // 拖动操作
  const onDragStart: TreeProps['onDragStart'] = (info) => {
    console.log('-----onDragStart', info);
    const dragKey = info.node.key as string;
    const dragNode = findNodeByKey(list, dragKey);
    
    if(!contains(myListItemActive, dragNode)) {
      setMyListItemActive([dragNode]);
      itemClick([dragNode])
    }

    const parent = findParentNodeByKey(list, dragKey) as { children?: any[] } | null;
    const siblings = parent?.children ?? list; // 使用可选链 + 默认值

    const indexBefore = siblings.findIndex((item: { key: string; }) => item.key === info.node.key);
    setOriginalIndex(indexBefore || 0);
  };
  const onDrop: TreeProps['onDrop'] = (info: any) => {
    console.log('----onDrop', info);
    // 判断是否有不可移动的节点
    if(isMyTypeComponent(myListItemActive)) {
      messageApi.error(text.message34);
      return false;
    }
    // 判断是否能移入该元素 info.dropToGap=true ?

    const targetNode = findNodeByKey(list, info.node.key);
    const targetParentNode: any = findParentNodeByKey(list, info.node.key);
    
    console.log('--------第一步onDrop.targetNode: ', targetNode);
    console.log('--------第一步onDrop.targetParentNode: ', targetParentNode);

    let thatDragNode = moveObjFn(myListItemActive); //数组批量
    let newList = myClone(list);
    let thatTargetParentNode;

    if(targetNode && 'children' in targetNode) {
      thatTargetParentNode = targetNode;
    } else if(targetNode && targetNode.myType && targetNode.myType === 'WhileStatement') {
      const thatTargetNode =  targetNode as WhileData;

      thatTargetParentNode = thatTargetNode.ifBranch;
    } else {
      thatTargetParentNode = targetParentNode;
    }
    console.log('-------移动的节点thatDragNode: ', thatDragNode);
    console.log('-------移入的目标节点thatTargetParentNode: ', thatTargetParentNode);
    console.log('-------删除前 list：', newList, myListItemActive);
    
    // 先删除移动前的节点，再添加到目标节点
    const originDragNodeKey = myListItemActive.map(item => item.key || '');

    newList = removeObjectByKey(newList, originDragNodeKey);

    /**
     * 添加节点
     * */
    // 嵌套情况
    if(!info.dropToGap) {
      if(!thatTargetParentNode) return false;
        
      updateEventList(newList, thatDragNode, {...thatTargetParentNode, myIndex: -1});
    } else {
      // 非嵌套同级 
      // 缝隙、是否有父元素
      let position:number;
      
      if(targetParentNode) {
        position = info.dropPosition < 0 ? 0 : originalIndex < info.dropPosition ? info.dropPosition - thatDragNode.length : info.dropPosition;
        console.log('-----有父元素:', targetParentNode, originalIndex, position);
        updateEventList(newList, thatDragNode, {...targetParentNode, myIndex: position - 1}); // 方法中myIndex+1了 所以这里-1
      } else {
        position = info.dropPosition < 0 ? 0 : originalIndex < info.dropPosition ? info.dropPosition - thatDragNode.length : info.dropPosition;
        console.log('-----没父元素:', position);
        thatDragNode.forEach((item, index) => {
          if('myType' in item) {
            newList.splice(position+index, 0, item);
          }
        })
      }
    }

    console.log('-------拖拽最终结果list：', newList);
    myUpdateEventItem(newList);
  };

  const onExpand: TreeProps['onExpand'] = (expandedKeysValue) => {
    dispatch(updateExpandedKeys(expandedKeysValue))
  }

  /**
   * JSX 结构
   */
  // 事件流右键下拉框
  const items: MenuProps['items'] = [
    {
      label: <p>{text.copy}<span style={{ marginLeft: 20 }}>Ctrl+C</span></p>,
      key: '4',
      icon: <CopyOutlined />
    },
    {
      label: <p>{text.shear}<span style={{ marginLeft: 20 }}>Ctrl+X</span></p>,
      key: '3',
      icon: <ScissorOutlined />
    },
    {
      label: <p>{text.stickup}<span style={{ marginLeft: 20 }}>Ctrl+V</span></p>,
      key: '2',
      icon: <SnippetsOutlined />,
      disabled: copyItem.length === 0
    },
    {
      label: <p>{text.delete}<span style={{ marginLeft: 20 }}>Delete</span></p>,
      key: '1',
      icon: <DeleteOutlined/>
    },
  ];
  
  // 事件流item 
  const ListComponent = (list: EventItem[], isChildren?: boolean) => {
    // console.log('-------ListComponent',111111111, list)
    return list.map((item: any, index) => {
      if(item.myType === 'condition') {
        return (<TreeNode 
          key={item.key}
          title={
            <Dropdown onOpenChange={(open: boolean) => {onOpenChange(open, item)}} menu={{ items, onClick: (e)=> {handleMenuClick(e,item.key)} }} trigger={['contextMenu']}>
              <div
                onClick={(e) => {myItemClick(e, item)}} 
                className={`${style.item}  ${contains(myListItemActive, item) ? style.itemActive : ''}`}
                onDoubleClick={() => {myHandleModifyEvent(item)}}
                style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
              >
                <span className={`${style.whiteSpan}`}>{text.popupText115}</span>
                {/* {text.popupText117}（{item.ifBranch.btnText}），{text.popupText118} */}
              </div>
            </Dropdown>
          }
        >
          {/* if 条件   */}
          <TreeNode
            key={item.ifBranch.key}
            title={
              <div
                onClick={(e) => {myItemClick(e, item.ifBranch)}} 
                className={`${style.item} ${style.ifBranch} ${contains(myListItemActive, item.ifBranch) ? style.itemActive : ''}`}
                onDoubleClick={() => {myHandleModifyEvent(item)}}
                style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
              >
                <span className={`blueSpan ${style.whiteSpan}`}>{text.popupText115}</span>
                {text.popupText117}（{item.ifBranch.btnText}），{text.popupText118}
              </div>
            }
          >
            { item.ifBranch.children && ListComponent(item.ifBranch.children) }
            <TreeNode
              key={item.ifBranch.key + '-'}
              title={
                <div
                  onClick={(e) => {myItemClick(e, item.ifBranch, 'condition')}} 
                  className={`${style.item} ${contains(myListItemActive, item.ifBranch, 1) ? style.itemActive : ''}`}
                  style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                >
                  <RightOutlined />
                </div>
              }
            ></TreeNode>
          </TreeNode>
          {/* else if 条件 */}
          {
            item.elIfBranch.map((elIfItem: any, elIfIndex: number) => {
              return <TreeNode
                key={elIfItem.key || elIfIndex}
                title={
                  <div 
                    onClick={(e) => {myItemClick(e, elIfItem)}} 
                    className={`${style.item} ${style.elIfBranch} ${contains(myListItemActive, elIfItem) ? style.itemActive : ''}`}
                    onDoubleClick={() => {myHandleModifyEvent(item)}}
                    style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                  >
                    <span>{text.popupText105}</span>
                    {text.popupText117}（{elIfItem.btnText}），{text.popupText118}
                  </div>
                }
              >
                { elIfItem.children && ListComponent(elIfItem.children) }
                <TreeNode
                  key={elIfItem.key + '-'}
                  title={
                    <div
                      onClick={(e) => {myItemClick(e, elIfItem, 'condition')}} 
                      className={`${style.item} ${contains(myListItemActive, elIfItem, 1) ? style.itemActive : ''}`}
                      style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                    >
                      <RightOutlined />
                    </div>
                  }
                ></TreeNode>
              </TreeNode>
            })
          }
          {
            item.elseBranch.data && <TreeNode
              key={item.elseBranch.key}
              title={
                <div 
                  onClick={(e) => {myItemClick(e, item.elseBranch)}} 
                  className={`${style.item} ${style.elseBranch} ${contains(myListItemActive, item.elseBranch) ? style.itemActive : ''}`}
                  onDoubleClick={() => {myHandleModifyEvent(item)}}
                  style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                >
                  <span >{text.popupText106}</span>
                </div>
              }
            >
              { item.elseBranch.children && ListComponent(item.elseBranch.children) }
              <TreeNode
                key={item.elseBranch.key + '-'}
                title={
                  <div
                    onClick={(e) => {myItemClick(e, item.elseBranch, 'condition')}} 
                    className={`${style.item} ${contains(myListItemActive, item.elseBranch, 1) ? style.itemActive : ''}`}
                    style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                  >
                    <RightOutlined />
                  </div>
                }
              ></TreeNode>
            </TreeNode>
          }
          
        </TreeNode>)
      } else if(item.myType === 'function') {
        return (<TreeNode 
          key={item.key}
          title={
            <Dropdown onOpenChange={(open: boolean) => {onOpenChange(open, item)}} menu={{ items, onClick: (e)=> {handleMenuClick(e,item.key)} }} trigger={['contextMenu']}>
              <div
                onClick={(e) => {myItemClick(e, item)}} 
                // className={`${style.childItem}`}
                className={`${style.item} ${contains(myListItemActive, item) ? style.itemActive : ''}`}
                onDoubleClick={() => {myHandleModifyEvent(item)}}
                style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
              >
                <span >{text.popupText121}</span>
                <span className={`${style.defaultSpan}`}>{item.name}</span>
                ({item.params.map((param: { key: string; value: any; type: number;}) => {
                  if(param.type === 2 && !param.value) return `${param.key}`;
                  else return `${param.key}=${param.value}`;
                }).join(',')
                })
              </div>
              </Dropdown>
          }
        >
          { item.children && ListComponent(item.children, true) }
          <TreeNode
            key={item.key + '-'}
            title={
              <div
                onClick={(e) => {myItemClick(e, item, 'fun')}} 
                className={`${style.item} ${contains(myListItemActive, item, 1) ? style.itemActive : ''}`}
                onDoubleClick={() => {myHandleModifyEvent(item)}}
                style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
              >
                <RightOutlined />
              </div>
            }
          ></TreeNode>
        </TreeNode>)
      } else if(item.myType === 'WhileStatement') {
        return (
          <TreeNode
            key={item.key}
            title={
              <Dropdown onOpenChange={(open: boolean) => {onOpenChange(open, item)}} menu={{ items, onClick: (e)=> {handleMenuClick(e,item.key)} }} trigger={['contextMenu']}>
                <div
                  onClick={(e) => {myItemClick(e, item)}} 
                  // className={`${style.childItem} ${style.ifBranch}`}
                  className={`${style.item} ${contains(myListItemActive, item) ? style.itemActive : ''}`}
                  onDoubleClick={() => {myHandleModifyEvent(item)}}
                  style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                >
                  <span className={`blueSpan ${style.whiteSpan}`}>{text.popupText156}</span>
                  {text.popupText117}（{item.ifBranch.btnText}），{text.popupText157}
                </div>
              </Dropdown>
            }
          >
            { item.ifBranch.children && ListComponent(item.ifBranch.children) }
            <TreeNode
              key={item.ifBranch.key + '-'}
              title={
                <div
                  onClick={(e) => {myItemClick(e, item.ifBranch, 'while')}} 
                  className={`${style.item} ${contains(myListItemActive, item.ifBranch, 1) ? style.itemActive : ''}`}
                  onDoubleClick={() => {myHandleModifyEvent(item)}}
                  style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                >
                  <RightOutlined />
                </div>
              }
            ></TreeNode>
            
          </TreeNode>
        )
      } else {
        return (<TreeNode 
          key={item.key}
          title={
            <Dropdown onOpenChange={(open: boolean) => {onOpenChange(open, item)}} key={item.key} menu={{ items, onClick: (e)=> {handleMenuClick(e,item.key)} }} trigger={['contextMenu']}>
              <div
                className={`${style.item} ${isChildren ? style.childItem : ''} ${contains(myListItemActive, item) ? style.itemActive : ''}`} 
                style={{backgroundColor: `${index % 2 ? '#F9F9F9' : '#ffffff'}`}}
                key={item.key}
                onClick={(e) => {myItemClick(e, item)}}
                onDoubleClick={() => {myHandleModifyEvent(item)}}
              >
                { formatEventTextFn(item) }
              </div>
            </Dropdown>
          }
        >
        </TreeNode>)
      }
    })
  }

  return (
    <>
      <Tree
        blockNode={true}
        draggable={{icon: false}}
        onDragStart={onDragStart}
        onDrop={onDrop}
        expandedKeys={expandedKeysRx}
        onExpand={onExpand}
        showLine={true}
      >
        {ListComponent(list)}
      </Tree>
    
      <div 
        className={`${style.item} ${contains(myListItemActive, -1) ? style.itemActive : ''}`}
        onClick={(e) => {myItemClick(e, -1)}}
      >
        <RightOutlined />
      </div>
      {contextHolder}
    </>
    
  )
}