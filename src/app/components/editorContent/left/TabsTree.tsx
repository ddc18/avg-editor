'use client'

import style from '../page.module.scss';
import {
  Tabs,
  Tree,
  Input,
  message,
  Modal,
  ConfigProvider,
  Dropdown,
  Flex,
  Button
} from 'antd';
import {
  FolderFilled,
  FileAddFilled,
  FolderAddFilled,
  DeleteOutlined,
  StarOutlined,
  LoadingOutlined,
  CopyOutlined,
  SearchOutlined
} from '@ant-design/icons';
import type { ThemeConfig, TreeDataNode, TreeProps, MenuProps } from 'antd';
import React, { useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import DelModal from '../../modulePopup/DelModal';
import { LanguageContext } from '../../../context/languageContext';
import type { TabData, DefaultRes, TabsTreeProps } from '@/types/modalType';
import { updatePlotTreeList, updateTabsActive, updatePlotSelectNode, updatePlotTabExpandedKeys, updatePlotSelectedKeys } from '@/lib/features/home/homeSlice';
import { updateLoockNodes } from '@/lib/features/action/actionSlice';
import type { actionState } from '@/lib/features/action/actionSlice';
import type { RootState } from "@/lib/store";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { getURLParams, insertUniqueName, findFirstFilePath, getUiDialogDataStr, getUiDialogInitData, myClone } from '@/common/index';
import cns from 'classnames'
import { useUITabContext } from '@/app/context/uiTabContext';
// import { cocosLink } from '@/common/variable';
import { copyUIApi, createUIApi } from '@/app/api/UI';
import { useUpdateLayoutEffect } from 'ahooks';
import StompService, { eventBus } from '@/common/stompService';
import { getCookie, isSelectNodeFn, isTakeUpModal } from '@/common/index';
import { topic } from '@/common/variable';
import Image from 'next/image';
import {
  getUiQueryListApi,
  // setUiListApi,
  getFunQueryListApi,
  setFunListApi,
  getPlotQueryListApi,
  setPlotListApi,
  codeCreateApi,
  storyCreateApi,
  deleteNodeApi,
  gamePublicApi
} from '@/app/api/tree';

/**获取平铺Tab数据结构 */
const getTileList=(TabDataList:TabData[]) => {
  const arr = [] as { title: string; key: string;expandedKeys:string[] }[]
  const fn = (list: TabData[],expandedKeys=([] as string[])) => {
    if (list?.length) {
      list.forEach(item => {
        arr.push({ title: item.title, key: item.key,expandedKeys:[...expandedKeys] })
        if (item.children?.length) {
          fn(item.children,[...expandedKeys,item.key])
        }
      })
    }
  }
  fn(TabDataList)
  return arr
}

/**根据搜索文字获取展开key */
// eslint-disable-next-line no-unused-vars
const setExpandedKeys = (searchText:string,tileList:{ title: string; key: string;expandedKeys:string[] }[],setExpandedFn:(keys:string[])=>void)=>{
  const value = searchText;
    let newExpandedKeys:string[] = []
    if(!searchText) return setExpandedFn(tileList.map(item=>item.key))
    tileList.forEach((item) => {
        if (item.title.indexOf(value) > -1) {
          newExpandedKeys = [...newExpandedKeys,...item.expandedKeys]
        }
      })
    newExpandedKeys = [...new Set(newExpandedKeys)]
    setExpandedFn(newExpandedKeys);
}

/**根据关键字获取高亮标题 */
const titleRender = (keyWord:string,title: string)=>{
  if(!keyWord || typeof title !== 'string') return title
  const list:ReactNode[] = []
  title.split(keyWord).forEach((item,index,arr)=>{
    list.push(item)
    if(index !== arr.length - 1){
      list.push(<span className={style.keyWord} key={index}>{keyWord}</span>)
    }
  })
  return list
}

const gameId = getURLParams().game_id;

const TabsTree = (props: TabsTreeProps) => {
  const [modal, modalContextHolder] = Modal.useModal();
  const text = useContext(LanguageContext);
  const { editUITree, tabActiveKey, setTabActiveKey } = props;
  const [funSelectedKeys, setFunSelectedKeys] = useState<React.Key[]>([]);
  // const [plotSelectedKeys, setPlotSelectedKeys] = useState<React.Key[]>([]);
  const plotSelectedKeys = useAppSelector((state:RootState) => state.home.plotSelectedKeys);
  // const [defaultSelectedKeys, SetDefaultSelectedKeys] = useState<React.Key[]>([]);
  const [renameUIKey, setRenameUIKey] = useState('');
  const dispatch = useAppDispatch();
  const gameInfo = useAppSelector((state: RootState) => state.info);
  const loockNodes = useAppSelector((state: RootState) => state.action.loockNodes);
  const myInfo = useAppSelector((state: RootState) => state.info.teamData);
  const configUrlData = useAppSelector((state: RootState) => state.baseUrl);
  const uIParentNode: TabData[] = [
    {
      key: '0-0',
      title: text.dataBtn6 + 'UI',
      children: []
    },
    {
      key: '0-1',
      title: text.configTab4Item4,
      children: []
    },
    {
      key: '0-2',
      title: text.dialogs,
      children: []
    },
    {
      key:'0-3',
      title:text.videoBranch_interface,
      children:[]
    }
  ];
  const plotParentNode: TabData = {
    key: '0-0',
    title: `${text.plot}`,
    children: []
  };
  const funParentNode: TabData = {
    key: '0-0',
    title: text.function,
    children: []
  };

  const [messageApi, contextHolder] = message.useMessage();
  const { list: originUITabData, setList: setUITabData, setSelectNode } = useUITabContext();
  const uITabData: TabData[] = useMemo(() => {
    let arr = JSON.parse(JSON.stringify(originUITabData)) as TabData[];
    arr=arr.map(hostItem => ({ ...hostItem, children: hostItem.children?.map(item => ({ ...item, children: undefined , isUiDialog: hostItem.key === '0-2' })) }))
    arr.forEach(item=>{
      item.key === '0-0' && (item.title = text.dataBtn6 + 'UI')
      item.key === '0-1' && (item.title = text.configTab4Item4)
      item.key === '0-2' && (item.title = text.dialogs)
      item.key === '0-3' && (item.title = text.videoBranch_interface)
      if(item.key === '0-0' && item.children?.length){
        item.children[0] && (item.children[0].title = text.configTab4Item5)
        item.children[1] && (item.children[1].title = text.configTab4Item6)
      }
    })
    return arr
  }, [originUITabData,text.configTab4Item4, text.configTab4Item5, text.configTab4Item6, text.dataBtn6, text.dialogs, text.videoBranch_interface])
  const [renameUITitle, setRenameUITitle] = useState('');
  const [isUIDelIconVis, setIsUIDelIconVis] = useState('');
  const [uISelectNode, setUISelectNode] = useState<TabData>({
    key: '',
    title: '',
    children: []
  });
  const [uITabExpandedKeys, setUITabExpandedKeys] = useState(['0-0', '0-1', '0-2','0-3']);
  const [funTabData, setFunTabData] = useState<TabData[]>([funParentNode]);
  const [funSelectNode, setFunSelectNode] = useState<TabData>(funParentNode);
  const [isFunReadonly, setIsFunReadonly] = useState('');
  const [funTreeName, setFunTreeName] = useState('');
  const [isFunDelIconVis, setIsFunDelIconVis] = useState('');
  const [funTabExpandedKeys, setFunTabExpandedKeys] = useState(['0-0']);
  const [plotTabData, setPlotTabData] = useState<TabData[]>([plotParentNode]);
  // const [plotSelectNode, setPlotSelectNode] = useState<TabData>(plotParentNode);
  const plotSelectNode: TabData = useAppSelector((state:RootState) => state.home.plotSelectNode);
  const [isPlotReadonly, setIsPlotReadonly] = useState('');
  const [plotTreeName, setPlotTreeName] = useState('');
  const [isClick, setIsClick] = useState(false);
  const [isPlotDelIconVis, setIsPlotDelIconVis] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);
  // const [plotTabExpandedKeys, setPlotTabExpandedKeys] = useState(['0-0']);
  const plotTabExpandedKeys = useAppSelector((state:RootState) => state.home.plotTabExpandedKeys);
  const plotTreeRef = useRef<any>(null);

  const [isModalDelModalFlag, setIsModalDelModalFlag] = useState(false);
  const [delNode, setDelNode] = useState<TabData>();

  // cocos链接url
  const resolution = useMemo(() => {
    switch (gameInfo.info.resolution) {
      case 'upright':
        return 'vertical'
      case 'largeUpright':
        return 'largeVertical'
      default:
        return gameInfo.info.resolution
    }
  }, [gameInfo.info.resolution]);

  const init = async () => {
    console.log('-----初始化啊-----');
    //UI界面
    try {
      const uIRes: DefaultRes = await getUiQueryListApi();
      let uIListRes:any[] = uIRes.data && uIRes.data !== 'null' ? JSON.parse(uIRes.data) : uIParentNode;

      uIParentNode.forEach((item)=>{
        if(!uIListRes.some(_item=>_item.key === item.key)){
          uIListRes.push(item)
        }
      })
      console.log('----uIListRes', uIListRes);
      setUITabData(uIListRes);
      selectFirstNodeFn(1, uIListRes, setUISelectNode);
    } catch (error) {
      console.error('----list query', error);
      return false;
    }
    //函数
    try {
      const funRes: DefaultRes = await getFunQueryListApi();
      let funListRes = funRes.data && funRes.data !== 'null' ? JSON.parse(funRes.data) : [funParentNode];

      console.log('----funListRes', funListRes);
      setFunTabData(funListRes);
      selectFirstNodeFn(2, funListRes[0], setFunSelectNode);
    } catch (error) {
      console.error('----list query', error);
      return false;
    }
    //剧情
    try {
      const plotRes: DefaultRes = await getPlotQueryListApi();
      let listRes = plotRes.data && plotRes.data !== 'null' ? JSON.parse(plotRes.data) : [plotParentNode];

      console.log('----listRes', listRes);
      setPlotTreeFn(listRes);
      
      // 默认选中第一个剧情
      selectFirstNodeFn(3, listRes[0]);
    } catch (error) {
      console.error('----list query', error)
      return false;
    }
  }

  /**渲染相关 */
  const setPlotTreeFn = (data: any) => {
    dispatch(updatePlotTreeList(JSON.stringify(data)));
    setPlotTabData(data);
  }
 
  useEffect(() => {
    init();
    
    // 多人协作订阅频道
    const userId = getCookie('u_id');
    const handleMessage = (data: any) => {
      console.log("🎯 tree component message:", data);
      // 锁定文件
      if(data.topic === 'action') {
        let actionData: actionState[] = [];
        try {
          actionData = data.data !== '' ? JSON.parse(data.data) : [];
        } catch (error) {
          console.error('🚫 actionData parse error:', error);
        }
        console.log('锁定Data:', actionData);
        dispatch(updateLoockNodes(actionData.filter((item: any) => item.userId !== userId)));
      } else if (data.topic === 'load_version') {
        // 打开版本 强制刷新
        Modal.confirm({
          centered: true,
          maskClosable: false,
          title: text.tip,
          content: text.message42,
          footer: [
            <Button style={{ marginTop: 10, float: 'right' }} key="submit" type="primary" className='myButton' onClick={() => { location.reload(); }}>
              {text.refresh}
            </Button>
          ],
        })
        setTimeout(() => {
          location.reload();
        }, 5000);
      } else {
        // 树结构改变
        if (data.userId === userId) return;
        if (data.subTopic === '0') {
          switch(data.topic) {
            case 'story':
              setPlotTreeFn(JSON.parse(data.data));
              break;
            case 'code':
              setFunTabData(JSON.parse(data.data));
              break;
            case 'ui':
              console.log(`📢 收到 UI 数据:`, JSON.parse(data.data));
              setUITabData(JSON.parse(data.data));
              break;
          }
        }
      }
    };

    // 组件只监听 EventEmitter，不直接订阅 STOMP
    eventBus.on(topic, handleMessage);

    return () => {
      eventBus.off(topic, handleMessage);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
     if(myInfo.team && configUrlData.isInitBaseURL) StompService.getInstance(configUrlData.baseUrlData.editor_server_url as string).subscribe(topic);
  }, [configUrlData.baseUrlData.editor_server_url, configUrlData.isInitBaseURL, myInfo.team]);

  const selectFirstNodeFn = (flag: number, list: TabData | TabData[], thatSetSelectNode?: any) => {
    if(flag === 1) {
      const thatList = list as TabData[];
      const key = thatList[0].children && thatList[0].children.length > 0 ? thatList[0].children[0].key : '0-0-0';
      setTimeout(() => {
        // console.log('-----findUINodeByKey', list, findUINodeByKey(thatList, '0-0-0'));
        setUISelectNode(findUINodeByKey(thatList, key) || {title:'',key:''});
      }, 1000)
      
    } else {
      const thatList = list as TabData;
      let res = findFirstFilePath(thatList);

      if(res) {
        console.log('------:findFirstFilePath', res)
        switch (flag) {
          case 2:
            setFunTabExpandedKeys(['0-0', ...res.path]);
            setFunSelectedKeys([res.node.key])
            break;
          case 3:
            // setPlotTabExpandedKeys(['0-0', ...res.path]);
            // setPlotSelectedKeys([res.node.key]);
            dispatch(updatePlotTabExpandedKeys(['0-0', ...res.path]));
            dispatch(updatePlotSelectedKeys([res.node.key]))
            setTimeout(() => {
              dispatch(updatePlotSelectNode({...res.node}))
            }, 0)
            break;
        }
        if(flag !== 3) {
          setTimeout(() => {
            thatSetSelectNode({
              ...res.node
            });
          }, 0)
        }
      }
    }

    
  }
  const findParentNodeByKey = (nodes: TabData[], targetKey: string): TabData | undefined => {
    for (const node of nodes) {
      if (node.children && node.key === targetKey) {
        return node;
      }
      if (node.children && node.children.some(child => child.key === targetKey)) {
        return node;
      }

      if (node.children) {
        const parentNode = findParentNodeByKey(node.children, targetKey);
        if (parentNode) {
          return parentNode;
        }
      }
    }
    return undefined;
  };
  const findNodeByKey = (nodes: TabData[], targetKey: string): TabData | undefined => {
    for (const node of nodes) {
      if (node.children && node.key === targetKey) {
        return node;
      }
      if (node.children) {
        const parentNode = findNodeByKey(node.children, targetKey);
        if (parentNode) {
          return parentNode;
        }
      }
    }

    return undefined
  }
  const removeElementByKey = (list: TabData[], data: TabData) => {
    return list.filter((item: any) => {
      if (item.key === data.key) {
        return false;
      } else if (item.children) {
        item.children = removeElementByKey(item.children, data);
        return true;
      } else {
        return true;
      }
    })
  }
  const updateTabData = (list: TabData[], data: TabData, flag: string, value: any): TabData[] => {
    return list.map((item: any) => {
      if (item.key === data.key) {
        if (flag === 'title')
          return { ...item, title: value }
        else if (flag === 'add') {
          console.log('-=---add', item);
          item.children = [
            ...item.children,
            { ...value }
          ]
          // item.children.push(value);
          return item
        }
      }

      // 如果当前节点有子节点，则递归调用 updateTabData 函数
      if (item.children) {
        return { ...item, children: updateTabData(item.children, data, flag, value) };
      }
      return item;
    });
  }

  // 操作控制区 tab操作
  const onTabsChange = (key: string) => {
    console.log(key);
    dispatch(updateTabsActive(key));
    setSelectNode(null)
    setTabActiveKey(key);
    // selectFirstNodeFn()
  };

  //api request
  const editFunTree = useCallback(async (data?: any) => {
    return setFunListApi(JSON.stringify(data || funTabData))
      .then(() => {
        setIsClick(false);
      })
      .catch((error: any) => {
        console.error('----story.editList', error);
        setIsClick(false);
        return Promise.reject(error); // 返回一个拒绝的 Promise
      });
  }, [funTabData]);
  const editPlotTree = useCallback(async (data?: any) => {
    return setPlotListApi(JSON.stringify(data || plotTabData))
    .then(() => {
      let newData = myClone(data);

      dispatch(updatePlotTreeList(JSON.stringify(newData)));
      setIsClick(false);
    }).catch((error: any) => {
      console.error('----story.editList', error);
      setIsClick(false);
      return false;
    })
  }, [dispatch, plotTabData])

  const onDrop: TreeProps['onDrop'] = (info: any) => {
    console.log('----onDrop', info);
    if(isSelectNodeFn(loockNodes, info.dragNode.key)) {
      messageApi.open({
        type: 'warning',
        content: text.message40,
        style: {
          transform: 'translate(0, 40%)',
        },
      });
      return false;
    }
    if(info.dropToGap && info.node.key === '0-0') return false; // 禁止拖动到最外层
    if (!info.node.children && !info.dropToGap) return false;
    const dropKey = info.node.key;
    const dragKey = info.dragNode.key;
    const dropPos = info.node.pos.split('-');
    const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]); // the drop position relative to the drop node, inside 0, top -1, bottom 1

    const loop = (
      data: TreeDataNode[],
      key: React.Key,
      // eslint-disable-next-line no-unused-vars
      callback: (node: TreeDataNode, i: number, data: TreeDataNode[]) => void,
    ) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].key === key) {
          return callback(data[i], i, data);
        }
        if (data[i].children) {
          loop(data[i].children!, key, callback);
        }
      }
    };
    let data: any = [];

    if (tabActiveKey === '2') data = [...funTabData]
    else data = [...plotTabData]

    // Find dragObject
    let dragObj: TreeDataNode;
    loop(data, dragKey, (item, index, arr) => {
      arr.splice(index, 1);
      dragObj = item;
    });

    if (!info.dropToGap) {
      // Drop on the content
      loop(data, dropKey, (item) => {
        item.children = item.children || [];
        // where to insert. New item was inserted to the start of the array in this example, but can be anywhere
        item.children.unshift(dragObj);
      });
    } else {
      let ar: TreeDataNode[] = [];
      let i: number;
      loop(data, dropKey, (_item, index, arr) => {
        ar = arr;
        i = index;
      });
      if (dropPosition === -1) {
        // Drop on the top of the drop node
        ar.splice(i!, 0, dragObj!);
      } else {
        // Drop on the bottom of the drop node
        ar.splice(i! + 1, 0, dragObj!);
      }
    }
    if (tabActiveKey === '2') {
      editFunTree(data).then(() => {
        setFunTabData(data);
      });
    } else {
      editPlotTree(data).then(() => {
        setPlotTabData(data)
      })
    }
  };

  // UI界面tree 操作
  const handleUIModifyName = (e: React.MouseEvent<HTMLDivElement, MouseEvent>, data: TabData) => {
    if (data.key === '0-0' || data.key === '0-1' || data.key === '0-2' || data.key === '0-3' || findParentNodeByKey(uITabData,data.key)?.key==='0-0') return false;
    
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }
    setRenameUIKey(data.key);
    setRenameUITitle(data.title)
  }
  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRenameUITitle(e.target.value);
  }
  const UINameBlur = (e: React.FocusEvent<HTMLInputElement>, data: TabData) => {
    const parentNode = findParentNodeByKey(uITabData, data.key);
    let currentNameArr: string | string[] = [];
    if (parentNode?.children) {
      currentNameArr = parentNode.children.map(item => {
        if (typeof item.title === 'string' && item.key !== data.key) {
          if (data.children && item.children) {
            return item.title;
          } else if (!data.children && !item.children) {
            return item.title;
          }
        }
        return '';
      });
    }

    console.log('---currentNameArr', currentNameArr, renameUITitle);
    if (currentNameArr.includes(renameUITitle)) {
      messageApi.open({
        type: 'error',
        content: text.controlText2,
        style: {
          transform: 'translate(0, 40%)',
        },
      });
      setRenameUIKey('');
      return false;
    }
    setRenameUIKey('');
    const newList = updateTabData(originUITabData, data, 'title', renameUITitle)

    editUITree(newList).then(() => {
      setUITabData(newList);
    });
  }
  
  const addUIFileOrFolder = async (data: TabData) => {
    if(uIloadingKey) return
    setUIloadingKey(data.key)
    try {
      if (isClick) return false;
      if (data.key !== '0-0' && data.key !== '0-1' && data.key !== '0-2' && data.key !== '0-3') return
      const isFolder=data.key === '0-1' || data.key === '0-0' || data.key === '0-3'
      let baseTitle = data.title
      data.key === '0-1' && (baseTitle = text.configTab4Item4) //高级UI
      data.key === '0-2' && (baseTitle = text.dialogs)//对话框
      data.key === '0-3' && (baseTitle = text.videoBranch_interface)//视频分支界面
      let title = insertUniqueName(data.children?.map(item => item.title) || [], baseTitle)
      if(data.key === '0-0'){
        data.children?.length === 0 && (title = text.configTab4Item5)
      }
      if(data.key === '0-0'){
        data.children?.length === 1 && (title = text.configTab4Item6)
      }
      let key = ''
      if (isFolder) {
        key = insertUniqueName(data.children?.map(item => item.key) || [], data.key + '-')
      } else {
        const addFileRes = await (async()=>{
          //ui为对话框 写入初始数据
          if(data.key === '0-2'){
            return await createUIApi({type: 3 , data: getUiDialogDataStr(getUiDialogInitData())})
          }
          return await createUIApi() 
        })()
        key = addFileRes.data
      }
      setRenameUITitle(title);
      setRenameUIKey(key);
      const addData: TabData = isFolder ? { title, key, children: [] } : { title, key }
      //高级UI界面 / 视频分支界面
      if (data.key === '0-1' || data.key === '0-3') {
        const addFileRes = await createUIApi()
        addData.children = [{ title: text.newUI + 1, key: addFileRes.data }]
      }

      // setUITabData(list => list.map(item => ({ ...item, ...((item.key === data.key && item.children) ? { children: [...item.children, addData] } : null) })));
      const newList = originUITabData.map((item: any) => ({ 
        ...item, 
        ...((item.key === data.key && item.children) ? { children: [...item.children, addData] } : null) 
      }))
      console.log('----addUIFileOrFolder', newList);
      editUITree(newList).then(() => {
        setUITabData(newList);
      })
    } catch (e) {
      console.error(e)
    }
    setUIloadingKey('')
  }

  const findUINodeByKey = (nodes: TabData[], targetKey: string): TabData | undefined => {
    for (const node of nodes) {
      if (node.key === targetKey) {
        return node;
      }
      if (node.children) {
        const parentNode = findUINodeByKey(node.children, targetKey);
        if (parentNode) {
          return parentNode;
        }
      }
    }
    return undefined
  }
  /**UI选择 */
  const uISelect: TreeProps['onSelect'] = async (selectKeys, info: any) => {
    console.log('----uISelect', selectKeys, info);
    if (selectKeys.length === 0) return;

    const canProceed = await isTakeUpModal(loockNodes, info.node.key, myInfo.authority);
    if (!canProceed) return;
    
    console.log('----ui选中', findUINodeByKey(originUITabData,info.node.key))
    setUISelectNode(findUINodeByKey(originUITabData,info.node.key) || {title:'',key:''})
  }

  // UI列表变更 刷新选中的UI节点数据
  useEffect(()=>{
    if (uISelectNode.key){
      setUISelectNode(findUINodeByKey(originUITabData,uISelectNode.key) || {title:'',key:''})
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[originUITabData])
  const uIExpand = (expandedKeys: any) => {
    console.log('-expandedKeys', expandedKeys);
    setUITabExpandedKeys(expandedKeys)
  }
  const showUIDelIcon = (data: TabData) => {
    if (data.key === '0-0' || data.key === '0-1' || data.key === '0-2') return false;
    setIsUIDelIconVis(data.key);
  }
  const delUINode = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>, data: TabData) => {
    console.log('------del', data);
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }

    e.stopPropagation();
    setIsModalDelModalFlag(true);
    setDelNode(data);
  }

  const copyUIDialog = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>, data: TabData) => {
    console.log('------copyUidialog', data);
    e.stopPropagation();
    if (!data.key) return
    const {update} = modal.confirm({
      maskClosable: false,
      title: text.uiText20,
      content: text.uiText21+'【'+data.title+'】',
      centered: true,
      okText: text.confirm,
      cancelText: text.cancel,
      okButtonProps:{},
      cancelButtonProps:{},
      onOk: async () => {
        update({ okButtonProps: { loading: true }, cancelButtonProps: { disabled: true }})
        try{
          const {data:key} = await copyUIApi(data.key)
          if (key){
            const groupData = findUINodeByKey(uITabData, '0-2');
            let title = insertUniqueName(groupData?.children?.map(item => item.title) || [], text.dialogs)
            setUITabData(list => list.map(item => ({ ...item, ...((item.key === '0-2' && item.children) ? { children: [...item.children, {key , title}] } : null) })));
            setRenameUIKey(key)
            message.success(text.personMetaText5)
          }
        }catch(e){
          console.error(e)
        }
      }
    })
  }

  // 函数tree 操作
  const handleModifyFunName = async (e: React.MouseEvent<HTMLDivElement, MouseEvent>, data: TabData) => {
    if (data.key === '0-0') return false;
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }

    setIsFunDelIconVis('')
    setIsFunReadonly(data.key);
    setFunTreeName(data.title);
  }
  const funNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFunTreeName(e.target.value);
  }
  const funNameBlur = async (e: React.FocusEvent<HTMLInputElement>, data: TabData) => {
    const parentNode = findParentNodeByKey(funTabData, data.key);
    let currentNameArr: string | string[] = [];
    if (parentNode?.children) {
      currentNameArr = parentNode.children.map(item => {
        if (typeof item.title === 'string' && item.key !== data.key) {
          if (data.children && item.children) {
            return item.title;
          } else if (!data.children && !item.children) {
            return item.title;
          }
        }
        return '';
      });
    }

    console.log('---currentNameArr', currentNameArr);
    if (currentNameArr.includes(funTreeName)) {
      messageApi.open({
        type: 'error',
        content: text.controlText2,
        style: {
          transform: 'translate(0, 40%)',
        },
      });
      setIsFunReadonly('');
      return false;
    }
    setIsFunReadonly('');
    const newList = updateTabData(myClone(funTabData), data, 'title', funTreeName);

    editFunTree(newList).then(() => {
      setFunTabData(newList);
    });
  }
  const addFunFile = async () => {
    if (isClick) return false;
    setIsClick(true);
    console.log('-----addFunFile', funSelectNode, funTabData);
    let parentNode = funSelectNode.children ? findNodeByKey(funTabData, funSelectNode.key) : findParentNodeByKey(funTabData, funSelectNode.key);
    if (!parentNode) parentNode = funParentNode
    const currentNameArr = parentNode?.children ? parentNode.children.map(item => typeof item.title === 'string' && !item.children ? item.title : '') : [];
    let addFileData: TabData = {
      key: '',
      title: ''
    };
    const baseName = 'function';

    console.log(parentNode);
    console.log('-----currentNameArr', currentNameArr)

    const addFileTitle = insertUniqueName(currentNameArr, baseName);
    console.log(addFileTitle);
    try {
      const addFileRes = await codeCreateApi(addFileTitle);

      setIsClick(false);
      addFileData = {
        key: addFileRes.data,
        title: addFileTitle
      }
      setFunTreeName(addFileTitle);
      setIsFunReadonly(addFileRes.data);
      setFunTabExpandedKeys(data => {
        return [
          ...data,
          parentNode.key
        ]
      })
    } catch (error) {
      setIsClick(false);
      return false;
    }
    console.log('-----updateTabData', parentNode, addFileData);
    setFunTabData(updateTabData(funTabData, parentNode, 'add', addFileData));
  }
  const addFunFolder = async () => {
    if (isClick) return false;
    setIsClick(true);
    console.log('------funSelectNode', funSelectNode);
    let parentNode = funSelectNode.children ? findNodeByKey(funTabData, funSelectNode.key) : findParentNodeByKey(funTabData, funSelectNode.key);
    if (!parentNode) parentNode = funParentNode
    const currentNameArr = parentNode?.children ? parentNode.children.map(item => typeof item.title === 'string' && item.children ? item.title : '') : [];
    const baseName = text.folder;
    const addFolderTitle = insertUniqueName(currentNameArr, baseName);
    console.log('------parentNode', parentNode, '-----currentNameArr', currentNameArr, addFolderTitle);
    const folderKey = `${parentNode.key}-${new Date().getTime()}`;

    let addFolderData: TabData = {
      key: folderKey,
      title: addFolderTitle,
      children: []
    };

    console.log('----addFolderData', addFolderData);
    console.log('-----currentNameArr', currentNameArr);
    const newList = updateTabData(myClone(funTabData), parentNode, 'add', addFolderData);

    console.log('------fun', newList);
    editFunTree(newList).then(() => {
      setIsFunReadonly(folderKey);
      setFunTreeName(addFolderTitle);
      setFunTabExpandedKeys(data => {
        return [
          ...data,
          parentNode.key
        ]
      })
      setFunTabData(newList);
    })
  }
  const funSelect: TreeProps['onSelect'] = async (selectKeys, info: any) => {
    console.log('----FunSelect', selectKeys, info);
    const canProceed = await isTakeUpModal(loockNodes, info.node.key, myInfo.authority);
    if (!canProceed) return;

    setFunSelectedKeys(selectKeys);
    if (selectKeys.length === 0) return false;
    setFunSelectNode(info.node)
  }
  const funExpand = (expandedKeys: any) => {
    console.log('-expandedKeys', expandedKeys);
    setFunTabExpandedKeys(expandedKeys)
  }
  const showFunDelIcon = (data: TabData) => {
    // console.log(1111, data);
    setIsFunDelIconVis(data.key);
  }
  const delFunNode = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>, data: TabData) => {
    console.log('------del', data);
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }
    e.stopPropagation();
    setIsModalDelModalFlag(true);
    setDelNode(data);
  }

  // 剧情tree 操作
  const handleModifyPlotName = async (e: React.MouseEvent<HTMLDivElement, MouseEvent>, data: TabData) => {
    console.log('双击修改名称', e, data);
    if (data.key === '0-0') return false;
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }

    setIsPlotDelIconVis('')
    setIsPlotReadonly(data.key);
    setPlotTreeName(data.title);
  }
  const plotNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlotTreeName(e.target.value);
  }
  const plotNameBlur = async (e: React.FocusEvent<HTMLInputElement>, data: TabData) => {
    const parentNode = findParentNodeByKey(plotTabData, data.key);
    let currentNameArr: string | string[] = [];
    if (parentNode?.children) {
      currentNameArr = parentNode.children.map(item => {
        if (typeof item.title === 'string' && item.key !== data.key) {
          if (data.children && item.children) {
            return item.title;
          } else if (!data.children && !item.children) {
            return item.title;
          }
        }
        return '';
      });
    }

    console.log('---currentNameArr', currentNameArr);
    if (currentNameArr.includes(plotTreeName)) {
      messageApi.open({
        type: 'error',
        content: text.controlText2,
        style: {
          transform: 'translate(0, 40%)',
        },
      });
      setIsPlotReadonly('');
      return false;
    }
    setIsPlotReadonly('');

    const newList = updateTabData(myClone(plotTabData), data, 'title', plotTreeName);

    editPlotTree(newList).then(() => {
      setPlotTabData(newList);
    });
  }
  const addPlotFile = async () => {
    if (isClick) return false;
    setIsClick(true);
    console.log('-----addPlotFile', plotSelectNode, plotTabData);
    let parentNode = plotSelectNode.children ? findNodeByKey(plotTabData, plotSelectNode.key) : findParentNodeByKey(plotTabData, plotSelectNode.key);
    if (!parentNode) parentNode = plotParentNode
    const currentNameArr = parentNode?.children ? parentNode.children.map(item => typeof item.title === 'string' && !item.children ? item.title : '') : [];
    let addFileData: TabData = {
      key: '',
      title: ''
    };
    const baseName = text.plot;

    console.log(parentNode);
    console.log('-----currentNameArr', currentNameArr)

    const addFileTitle = insertUniqueName(currentNameArr, baseName);
    console.log(addFileTitle);
    try {
      const addFileRes = await storyCreateApi();
      setIsClick(false);
      addFileData = {
        key: addFileRes.data,
        title: addFileTitle
      }
      setPlotTreeName(addFileTitle);
      setIsPlotReadonly(addFileRes.data);
      
      dispatch(updatePlotTabExpandedKeys([
        ...plotTabExpandedKeys,
        parentNode.key
      ]))
      // setPlotTabExpandedKeys(data => {
      //   return [
      //     ...data,
      //     parentNode.key
      //   ]
      // })
    } catch (error) {
      setIsClick(false);
      return false;
    }
    console.log('-----updateTabData', parentNode, addFileData);
    setPlotTabData(updateTabData(plotTabData, parentNode, 'add', addFileData));
  }
  const addPlotFolder = async () => {
    if (isClick) return false;
    setIsClick(true);
    console.log('------plotSelectNode', plotSelectNode);
    let parentNode = plotSelectNode.children ? findNodeByKey(plotTabData, plotSelectNode.key) : findParentNodeByKey(plotTabData, plotSelectNode.key);
    if (!parentNode) parentNode = plotParentNode
    const currentNameArr = parentNode?.children ? parentNode.children.map(item => typeof item.title === 'string' && item.children ? item.title : '') : [];
    const baseName = text.folder;
    const addFolderTitle = insertUniqueName(currentNameArr, baseName);
    console.log('------parentNode', parentNode, '-----currentNameArr', currentNameArr, addFolderTitle);
    const folderKey = `${parentNode.key}-${new Date().getTime()}`;

    let addFolderData: TabData = {
      key: folderKey,
      title: addFolderTitle,
      children: []
    };

    console.log('----addFolderData', addFolderData);
    console.log('-----currentNameArr', currentNameArr);
    const newList = updateTabData(myClone(plotTabData), parentNode, 'add', addFolderData);

    editPlotTree(newList).then(() => {
      setIsPlotReadonly(folderKey);
      setPlotTreeName(addFolderTitle);
      dispatch(updatePlotTabExpandedKeys([
        ...plotTabExpandedKeys,
        parentNode.key
      ]))
      setPlotTabData(newList);
    })
  }
  const plotSelect: TreeProps['onSelect'] = async (selectKeys, info: any) => {
    console.log('----plotSelect', selectKeys, info);
    const canProceed = await isTakeUpModal(loockNodes, info.node.key, myInfo.authority);
    if (!canProceed) return;
    
    // setPlotSelectedKeys(selectKeys);
    dispatch(updatePlotSelectedKeys([...selectKeys]))
    if (selectKeys.length === 0) return false;
    // setPlotSelectNode(info.node);
    dispatch(updatePlotSelectNode({...info.node}));
  }
  const plotExpand = (expandedKeys: any) => {
    console.log('-expandedKeys', expandedKeys);
    // setPlotTabExpandedKeys(expandedKeys);
    dispatch(updatePlotTabExpandedKeys(expandedKeys))
  }
  const showPlotDelIcon = (data: TabData) => {
    // console.log(1111, data);
    setIsPlotDelIconVis(data.key);
  }
  const delPlotNode = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>, data: TabData) => {
    console.log('------del', data, plotSelectNode);
    if(isSelectNodeFn(loockNodes, data.key)) {
      message.warning(text.message40);
      return false;
    }
    e.stopPropagation();
    setIsModalDelModalFlag(true);
    setDelNode(data);
    // setPlotTabData(newData);
  }

  useEffect(() => {
    if (tabActiveKey === '1') {
      setSelectNode(uISelectNode)
    } else if (tabActiveKey === '2') {
      setSelectNode(funSelectNode)
    } else if (tabActiveKey === '3') {
      setSelectNode(plotSelectNode);
    }
  }, [funSelectNode, plotSelectNode, setSelectNode, tabActiveKey, uISelectNode])

  // 删除弹窗操作
  const handleDelModalOk = async () => {
    if (delNode) {
      setConfirmLoading(true);
      let apiUrl = '/story/del';

      switch (tabActiveKey) {
        case '1':
          apiUrl = '/ui/del';
          break;
        case '2':
          apiUrl = '/code/del';
          break;
        case '3':
          apiUrl = '/story/del';
          break;
      }
      try {
        await deleteNodeApi(apiUrl, delNode.key);
        setConfirmLoading(false);

        messageApi.open({
          type: 'success',
          content: text.message5,
          style: {
            transform: 'translate(0, 40%)',
          },
        });

        switch (tabActiveKey) {
          case '1':
            {
              if (delNode.key === uISelectNode.key) setUISelectNode({
                key: '',
                title: '',
                children: []
              })
              const newData = removeElementByKey(originUITabData, delNode);

              editUITree(newData).then(() => {
                setUITabData(newData);
              });
            }
            break;
          case '2':
            {
              if (delNode.key === funSelectNode.key) setFunSelectNode({
                key: '',
                title: '',
                children: []
              })
              const newData = removeElementByKey(funTabData, delNode);

              editFunTree(newData).then(() => {
                setFunTabData(newData);
              })
            }
            break;
          case '3':
            {
              if (delNode.key === plotSelectNode.key) {
                dispatch(updatePlotSelectNode({
                  key: '',
                  title: '',
                  children: []
                }));
              }
              const newData = removeElementByKey(plotTabData, delNode);

              editPlotTree(newData).then(() => {
                setPlotTabData(newData)
              })
              break;
            }
        }
      } catch (error) {
        messageApi.open({
          type: 'error',
          content: text.message6,
          style: {
            transform: 'translate(0, 40%)',
          },
        });
        return false;
      }
    }
    setIsModalDelModalFlag(false);
  }
  const handleDelModalCancel = () => {
    setIsModalDelModalFlag(false);
  }


  /**
   * jsx 结构
   */
  const [uIloadingKey,setUIloadingKey]=useState('')

  //获取UI界面tree标题
  const getUItitle=(data:TabData)=>{ 
    return titleRender(uiSearch,data.title)
  }

  // UI界面tree结构
  const UITitleRender = function (data: TabData) {
    const isFolder = data.children
    return <div className={style.treeTr}>
      {
        <div
          onDoubleClick={(e) => { handleUIModifyName(e, data) }}
          onMouseEnter={() => { showUIDelIcon(data) }}
          onMouseLeave={() => setIsUIDelIconVis('')}
        >
          {isFolder && <FolderFilled className={style.treeIcon} />}
          {
            loockNodes.some((item)=>item.id === data.key) 
            && <span className={style.loockIcon}>
              {loockNodes?.find((item) => item.id === data.key)?.userAvatar && (
                <Image src={loockNodes.find((item) => item.id === data.key)!.userAvatar} alt='#' width={20} height={20} />
              )}
            </span>
          }
          {
            data.key === renameUIKey
              ? <Input autoFocus={data.key === renameUIKey} onBlur={(e) => { UINameBlur(e, data) }} onChange={nameChange} type='text' maxLength={15} size='small' defaultValue={data.title}></Input>
              : <span className={style.treeText}>{getUItitle(data)}</span>
          }
          {data.key !== renameUIKey && <>
            {!uIloadingKey && !data.isDefault && (data.key !== '0-0' && data.key !== '0-1' && data.key !== '0-2' && data.key !== '0-3' && !data.key.startsWith('0-0'))
              && <>
                <DeleteOutlined className={`${style.plotTrDel} ${isUIDelIconVis === data.key && renameUIKey !== data.key ? style.active : ''}`} onClick={(e) => {
                  const node = findNodeByKey(originUITabData, data.key);
                  if (node?.children?.some(item => item.isCover)) {
                    modal.warning({
                      title: text.warning,
                      centered: true,
                      okText: text.confirm,
                      content: text.uiText11
                    })
                  } else {
                    delUINode(e, data)
                  }
                }} />
              </>
            }
            {/* ui对话框 复制 */}
            {(data as any).isUiDialog && <CopyOutlined title={text.copy} className={cns(style.uiDialogCopy)} onClick={(e) => {
              copyUIDialog(e, data)
            }} />}
            {/* ui对话框 默认 */}
            {!!data.isDefault && <StarOutlined className={cns(style.plotTrDel, style.active)} />}
          </>}
        </div>
      }
      {isFolder && <div className={style.treeIconGroup}>
        {
          (data.key === '0-1' || data.key === '0-2' || data.key === '0-3') && (uIloadingKey === data.key ?<LoadingOutlined style={{ fontSize: 15 }}/>: <FileAddFilled onClick={() => {!uIloadingKey && addUIFileOrFolder(data) }} title={text.dialogs} className={style.treeAddChild} />)
        }
        {data.key === '0-0' && (originUITabData[0].children?.length || 0) < 2 && <FileAddFilled onClick={() => { addUIFileOrFolder(data) }} title={text.dialogs} className={style.treeAddChild} />}
      </div>}
    </div>
  }
  // 函数tree结构
  const funTitleRender = function (data: any) {
    return <div className={`${style.treeTr} ${style.myTreeTr}`}>
      {
        <div
          onDoubleClick={(e) => { handleModifyFunName(e, data) }}
          onMouseEnter={() => { showFunDelIcon(data) }}
          onMouseLeave={() => setIsFunDelIconVis('')}
        >
          {data.children && <FolderFilled className={style.treeIcon} />}
          {
            loockNodes.some((item: any)=>item.id === data.key) 
            && <span className={style.loockIcon}>
              {loockNodes?.find((item) => item.id === data.key)?.userAvatar && (
                <Image src={loockNodes.find((item) => item.id === data.key)!.userAvatar} alt='#' width={20} height={20} />
              )}
            </span>
          }
          {
            data.key === isFunReadonly
              ? <Input className={style.plotNameInput} autoFocus={isFunReadonly === data.key} onBlur={(e) => { funNameBlur(e, data) }} onChange={(e) => { funNameChange(e) }} type='text' maxLength={15} size='small' defaultValue={data.title}></Input>
              : <span className={style.treeText}>{titleRender(fnSearch,data.title)}</span>
          }
          {data.key !== '0-0' && <DeleteOutlined className={`${style.plotTrDel} ${isFunDelIconVis === data.key && isFunReadonly !== data.key ? style.active : ''}`} onClick={(e) => { delFunNode(e, data) }} ></DeleteOutlined>}
        </div>
      }
    </div>
  }

  const items: MenuProps['items'] = [
    {
      label: text.tabsTree1,
      key: '1',
    },
  ];
  const handleMenuClick = async (_e: any, data: any) => {
    console.log('此剧情开始', data);
    if(data.children) return false;
    try {
      const res: DefaultRes = await gamePublicApi(data.key);
      console.log('-----发布测试接口返回结果', res);
      window.open(`${configUrlData.baseUrlData.editor_cocos_url}?game_id=${gameId}&type=0&isRelease=0&resolution=${resolution}&w=${gameInfo.gameSize.width}&h=${gameInfo.gameSize.height}`);
    } catch (error) {
      console.error('---game test.error', error);
      return false;
    }
  }
  // 剧情tree结构
  const plotTitleRender = function (data: any) {
    return <div className={`${style.treeTr} ${style.myTreeTr}`}>
      {
        <Dropdown key={data.key} menu={{ items, onClick: (e)=> {handleMenuClick(e, data)} }} trigger={['contextMenu']}>
        <div
          onDoubleClick={(e) => { handleModifyPlotName(e, data) }}
          onMouseEnter={() => { showPlotDelIcon(data) }}
          onMouseLeave={() => setIsPlotDelIconVis('')}
        >
          {data.children && <FolderFilled className={style.treeIcon} />}
          {
            loockNodes.some((item)=>item.id === data.key) 
            && <span className={style.loockIcon}>
              {loockNodes?.find((item) => item.id === data.key)?.userAvatar && (
                <Image src={loockNodes.find((item) => item.id === data.key)!.userAvatar} alt='#' width={20} height={20} />
              )}
            </span>
          }
          {
            data.key === isPlotReadonly
              ? <Input className={style.plotNameInput} autoFocus={isPlotReadonly === data.key} onBlur={(e) => { plotNameBlur(e, data) }} onChange={(e) => { plotNameChange(e) }} type='text' maxLength={15} size='small' defaultValue={data.title}></Input>
              : <span className={style.treeText}>{titleRender(plotSearch,data.title)}</span>
          }
          {data.key !== '0-0' && <DeleteOutlined className={`${style.plotTrDel} ${isPlotDelIconVis === data.key && isPlotReadonly !== data.key ? style.active : ''}`} onClick={(e) => { delPlotNode(e, data) }} ></DeleteOutlined>}
        </div>
        </Dropdown>
      }
    </div>
  }

  //ui搜索
  const [uiSearch, setUiSearch] = useState('')

  //ui树平铺
  const uiTileList = useMemo(() => getTileList(uITabData), [uITabData])

  //ui树展开
  useUpdateLayoutEffect(() => {
    setExpandedKeys(uiSearch, uiTileList, setUITabExpandedKeys)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiSearch])

  //函数搜索
  const [fnSearch, setFnSearch] = useState('')

  //函数树平铺
  const fnTileList = useMemo(() => getTileList(funTabData), [funTabData])

  //函数树展开
  useUpdateLayoutEffect(() => {
    setExpandedKeys(fnSearch, fnTileList, setFunTabExpandedKeys)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fnSearch])


  //剧情搜索
  const [plotSearch, setplotSearch] = useState('')

  //剧情树平铺
  const plotTileList = useMemo(() => getTileList(plotTabData), [plotTabData])

  //剧情树展开
  useUpdateLayoutEffect(() => {
    setExpandedKeys(plotSearch, plotTileList, plotExpand)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plotSearch])

  // tab切换
  const tabItems = [
    {
      label: text.UI,
      key: '1',
      children: (
        <div className={style.menuContentBox}>
          <div className={style.menuContent}>
            <Flex align='center' className={style.searchBox}>
              <Input size='small'  value={uiSearch} onChange={({target:{value}})=>{setUiSearch(value)}} allowClear prefix={<SearchOutlined />}/>
            </Flex>
            <Tree
              expandedKeys={uITabExpandedKeys}
              defaultExpandAll={true}
              blockNode
              titleRender={UITitleRender}
              treeData={uITabData}
              onSelect={uISelect}
              selectedKeys={[uISelectNode.key]}
              onExpand={(expandedKeys) => uIExpand(expandedKeys)}
            />
          </div>
        </div>
      )
    },
    {
      label: text.function,
      key: '2',
      children: (
        <div className={style.menuContentBox}>
            <div className={style.menuContent}>
            <Flex align='center' className={style.searchBox}>
              <Input size='small' value={fnSearch} onChange={({target:{value}})=>{setFnSearch(value)}} allowClear prefix={<SearchOutlined />}/>
              <FileAddFilled onClick={addFunFile} title={text.plot} className={style.FileAddFilled} />
              <FolderAddFilled onClick={addFunFolder} title={text.folder}className={style.FolderAddFilled}  />
            </Flex>
            <Tree
              className="draggable-tree"
              showIcon
              expandedKeys={funTabExpandedKeys}
              draggable
              blockNode
              onDrop={onDrop}
              showLine={true}
              selectedKeys={funSelectedKeys}
              titleRender={funTitleRender}
              treeData={funTabData}
              onSelect={funSelect}
              onExpand={(expandedKeys) => funExpand(expandedKeys)}
            />
          </div>
        </div>
      )
    },
    {
      label: text.plot,
      key: '3',
      children: (
        <div className={style.menuContentBox}>
            <div className={style.menuContent}>
            <Flex align='center' className={style.searchBox}>
            <Input size='small' className='flex1' value={plotSearch} onChange={({target:{value}})=>{setplotSearch(value)}} allowClear prefix={<SearchOutlined />}/>
              <FileAddFilled onClick={addPlotFile} title={text.plot} className={style.FileAddFilled} />
              <FolderAddFilled onClick={addPlotFolder} title={text.folder}className={style.FolderAddFilled}  />
            </Flex>
            <Tree
              ref={plotTreeRef}
              className="draggable-tree"
              showIcon
              expandedKeys={plotTabExpandedKeys}
              selectedKeys={plotSelectedKeys}
              draggable
              // blockNode
              showLine={true}
              onDrop={onDrop}
              titleRender={plotTitleRender}
              treeData={plotTabData}
              onSelect={plotSelect}
              onExpand={(expandedKeys) => plotExpand(expandedKeys)}
            />
          </div>
        </div>
      )
    },
  ]

  return (
    <>
      <ConfigProvider theme={theme}>
        <Tabs
          className={`${style.tabsBox} myTabsBox`}
          onChange={onTabsChange}
          type="card"
          items={tabItems}
          activeKey={tabActiveKey}
        />
      </ConfigProvider>
      {isModalDelModalFlag && <DelModal open={isModalDelModalFlag} onOk={handleDelModalOk} onCancel={handleDelModalCancel} confirmLoading={confirmLoading}></DelModal>}
      {contextHolder}
      {modalContextHolder}
    </>
  )
}
TabsTree.displayName = 'TabsTree';

export default TabsTree;

const theme: ThemeConfig  = {
  components: {
    Tabs: {
      cardBg: "rgb(240, 240, 240)",
      algorithm: true,
      colorText: "rgb(54, 54, 54)",
      colorBgContainer: "rgb(255, 36, 83)",
      itemSelectedColor: "rgb(255, 255, 255)",
      cardHeight: 60,
      cardGutter: 0,
      cardPadding: "12px 16px",
      lineWidth: 0
    },
    Tree: {
        colorBgContainer: "rgba(255,255,255,0)",
        nodeSelectedBg: "rgb(255,235,239)",
        nodeHoverBg: "rgb(226,226,226)",
        colorText: "rgb(54,54,54)",
      },
  }
}
