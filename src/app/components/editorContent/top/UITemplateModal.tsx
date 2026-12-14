'use client'

import style from './page.module.scss';
import { Modal, Button, Flex, ThemeConfig, ConfigProvider, Select } from 'antd';
import { 
  SwapOutlined,
  VerticalAlignBottomOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import React, { useContext, useState, useEffect, useCallback, useMemo, useLayoutEffect, ReactNode } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { 
  UploadModalProps,
  GroupItem,
  GroupChildrenItem
} from '@/types/modalType';
import LocalUpload from './LocalUpload';
import BatchManagement from './BatchManagement';
import SaveUITemplate from './commonComponents/SaveUITemplate';
import UITabs from './commonComponents/UITabs';
import UIImageList from './commonComponents/UIImageList';
import SpineUpload from './SpineUpload';
import MultiControlResourceModal from './MultiControlResourceModal';
import StompService, { eventBus } from '@/common/stompService';
import { getCookie } from '@/common/index';
import { topic } from '@/common/variable';
import { useAppSelector } from '@/lib/hooks';
import { getResourceListApi } from '@/app/api/resource';

const UITemplateModal = React.memo((props: UploadModalProps) => {
  const { selectImg, setFlag, flag, open, onOk, onCancel, selectSpine} = props;
  const text = useContext(LanguageContext);
  const myInfo = useAppSelector(state => state.info.teamData);
  const configUrlData = useAppSelector(state => state.baseUrl);
  const [isModalSaveUITemplateFlag, setIsModalSaveUITemplateFlag] = useState(false);
  const [isMultiControl,setIsMultiControl]=useState(false);
  const [isModalLocalUploadFlag, setIsModalLocalUploadFlag] = useState(false);
  const [isModalBatchManagementFlag, setIsModalBatchManagementFlag] = useState(false);
  const [isModalSpineFlag, setIsModalSpineFlag] = useState(false);//spine动画上传弹窗
  const [editSpineId, setEditSpineId]= useState('');//编辑的spineId
  const [activeFlag, setActiveFlag] = useState(0);      // 当前选中的分组index
  
  // const [imgMoveItems, setImgMoveItems] = useState<MenuProps['items']>([]);
  const [bgGroupList, setBgGroupList] = useState<GroupItem<GroupChildrenItem>[]>([
    {
      label: text.all,
      children: []
    }
  ]);
  const tabsList = [
    {
      value: 2,
      label: text.vp
    },
    {
      value: 3,
      label: text.header
    },
    {
      value: 1,
      label: text.bg
    },
    {
      value: 4,
      label: text.pic
    },
    {
      value: 7,
      label: text.gif
    },
    ...selectSpine ? [{
      value: 8,
      label: text.spineAnimate
    }]: [],
    {
      value: 9,
      label: text.personMetaText10
    }
  ];
  const [tabItemActive, setTabItemActive] = useState(-1);
  const modalTitle = useMemo(() => {
    let title = '';

    if(setFlag) {
      // setTabItemActive(1);
      title = text.UIDemoBtn4
    } else {
      switch (flag) {
        case 1:
          title = text.bg;
          break;
        case 2:
          title = text.vp;
          break;
        case 3:
          title = text.header;
          break;
        case 4:
          title = text.pic;
          break;
        case 5:
          title = text.music;
          break;
        case 6:
          title = text.video;
          break;
        case 7:
          title = text.gif;
          break;
        case 8:
          title = text.spineAnimate;
          break;
        case 9:
          title = text.popupText373
          break;
        default:
          title = text.UIDemoBtn1;
      }
    }
    return title;
  }, [setFlag, text.UIDemoBtn4, text.bg, text.vp, text.header, text.pic, text.music, text.video, text.gif, text.spineAnimate, text.popupText373, text.UIDemoBtn1, flag]);

  const setListFn = useCallback((data: string) => {
    let list: GroupItem<GroupChildrenItem>[] = [];
    
    try {
      list = JSON.parse(data);
    } catch (error) {
      console.error('JSON 解析失败:', error);
      return;
    }
  
    if (flag === 9) {
      setBgGroupList(list);
      return;
    }
  
    const all: GroupItem<GroupChildrenItem> = {
      label: text.all,
      children: list.flatMap(item => item.children)
    };
  
    setBgGroupList([all, ...list]);
  
  }, [flag, text.all]);

  const init = useCallback(async () => {
    try {
      const { data } = await getResourceListApi(flag);

      setListFn(data);
    } catch (error) {
      console.error('-----error', error);
    }
  }, [flag, setListFn]);

  const groupSelectNameProps = useMemo(() => {
    return bgGroupList[activeFlag]?.label || bgGroupList[0]?.label || ''
  }, [bgGroupList, activeFlag])
  const groupNameListProps = useMemo(() => {
    return bgGroupList.map(item => item.label)
  }, [bgGroupList])

  const [canInit,setCanInit]= useState(!setFlag || flag === 5 || flag === 6);
  
  useEffect(() => {
    if(!canInit)return
    
    setActiveFlag(0);
    flag && init();

    // 多人协作订阅频道
    const userId = getCookie('u_id');
    const handleMessage = (data: any) => {
      console.log("🎯 个人素材中收到消息:", data, userId);
      if (data.userId === userId) return;
      if (data.topic === 'resource' && flag === Number(data.subTopic)) {
        console.log('------action个人素材渲染数据：',JSON.parse(data.data));
        setListFn(data.data);
      }
    };

    // 组件只监听 EventEmitter，不直接订阅 STOMP
    eventBus.on(topic, handleMessage);

    // 只让 `StompService` 订阅一次
    if(myInfo.team && configUrlData.isInitBaseURL) StompService.getInstance(configUrlData.baseUrlData.editor_server_url as string).subscribe(topic);

    return () => {
      eventBus.off(topic, handleMessage);
    };

  }, [flag, init, canInit, setListFn, myInfo.team, configUrlData.isInitBaseURL, configUrlData.baseUrlData.editor_server_url]);

  useLayoutEffect(() => {
    if(setFlag && flag !== 5 && flag !== 6){
      let index = 0
      const findIndex = tabsList.findIndex((item)=>item.value === flag)
      if(findIndex === -1){
        setFlag(tabsList[0].value)
      }else{
        index = findIndex
      }
      setTabItemActive(index);
      setCanInit(true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 当前UI存为模板弹窗操作
  const showSaveUITemplateModal = () => {
    setIsModalSaveUITemplateFlag(true);
  }
  const handleSaveUITemplateOk = () => {
    setIsModalSaveUITemplateFlag(false);
  };
  const handleSaveUITemplateCancel = () => {
    setIsModalSaveUITemplateFlag(false);
  };

  // 本地上传素材弹窗操作
  const showLocalUploadModal = () => {

    setIsModalLocalUploadFlag(true);
  }
  const handleLocalUploadOk = async (uploadCallbackFlag: any) => {
    handleLocalUploadCancel()
    if(uploadCallbackFlag.type === flag) {
      init()
      // // 前端上传的素材分组存储
      // const newData = [...bgGroupList].map((item) => {
      //   if(item.label === catalog) {
      //     item.children = [
      //       ...item.children,
      //       ...addList
      //     ];
      //   }
      //   console.log('-----item', item);
      //   return item
      // })
      // console.log('------上传的素材分组存储', newData);
      // setBgGroupList(newData);
    }
    
  };
  const handleLocalUploadCancel = () => {
    setIsModalLocalUploadFlag(false);
  };

  // 批量管理弹窗操作
  // const showBatchManagementModal = () => {
  //   setIsModalBatchManagementFlag(true);
  // }
  const handleBatchManagementOk = () => {
    setIsModalBatchManagementFlag(false);
  };
  const handleBatchManagementCancel = () => {
    setIsModalBatchManagementFlag(false);
  };

  const setSortTypeFn = (value: number) => {
    setSortType(value)
    window.localStorage.setItem(resourceSortTypeKey, `${value}`)
  }

  // tab 切换操作
  const tabToggle = (index: number) => {
    console.log('----index', index);
    if(index === tabItemActive) return false;
    setTabItemActive(index);
    setFlag(tabsList[index].value);
  }
  const resourceSortTypeKey = 'resource-sort-type'
  const [sortType,setSortType] = useState(Number(window.localStorage.getItem(resourceSortTypeKey)) || 0); // 排序类型 0:默认 1:名称正序 2:名称倒序
  const sortOptions = useMemo(()=>[{value:0,label:text.myDefault},{value:1,label:text.nameAscending},{value:2,label:text.nameDescending}],[text.myDefault,text.nameDescending,text.nameAscending])
  
  /**
   * jsx 结构
   */
  // UI模板配置右侧按钮群
  const BtnGroup = useMemo(()=> {
    const rightdom = <Flex align='center' style={{marginRight:20}}><Select style={{minWidth:150}} labelRender={(data)=><><SwapOutlined style={{transform:'rotate(90deg)'}} />{data.label}</>} options={sortOptions} onChange={setSortTypeFn} value={sortType} size='small'/><Button size='small' className={style.btn} onClick={() => { setIsMultiControl(true) }} type="primary">{text.UIDemoBtn15}</Button></Flex>
    let leftdom: ReactNode = null
    switch (flag) {
      case 1:
      case 2:
      case 3:
      case 4: {
        leftdom = <Button className={style.btn} onClick={showLocalUploadModal} type="primary">+{text.UIDemoBtn7}</Button>
        break;
      }
      case 5: {
        leftdom = <Button className={style.btn} onClick={showLocalUploadModal} type="primary">+{text.UIDemoBtn12}</Button>
        break;
      }
      case 6: {
        leftdom = <Button className={style.btn} onClick={showLocalUploadModal} type="primary">+{text.UIDemoBtn13}</Button>
        break;
      }
      case 7: {
        leftdom = <Button className={style.btn} onClick={showLocalUploadModal} type="primary">+{text.UIDemoBtn14}</Button>
        break;
      }
      case 8: {
        leftdom = <Button className={style.btn} onClick={() => { setIsModalSpineFlag(true) }} type="primary">+{text.addSpineAnimate}</Button>
        break;
      }
      case 9: {
        leftdom = <Button className={style.btn} onClick={showLocalUploadModal} type="primary">+{text.UIDemoBtn7}</Button>
        break;
      }
      default: {
        leftdom = <>
          <Button className={style.btn} onClick={showSaveUITemplateModal} size="small" type="primary">+{text.UIDemoBtn2}</Button>
          <Button icon={<VerticalAlignBottomOutlined />} className={style.btn} size="small">{text.UIDemoBtn6}</Button>
        </>
      }
    }
    return <ConfigProvider theme={theme}><Flex align='center' justify='space-between' style={{width: '100%'}}><Flex align='center'>{leftdom}</Flex>{rightdom}</Flex></ConfigProvider>
  },[flag, text.UIDemoBtn12, text.UIDemoBtn13, text.UIDemoBtn14, text.UIDemoBtn15, text.UIDemoBtn2, text.UIDemoBtn6, text.UIDemoBtn7, text.addSpineAnimate,sortType,sortOptions])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onOk} 
        onCancel={onCancel}
        title={modalTitle}
        width={1024}
      >
        <Flex className={`${style.templateModal}`}>
          {
            (setFlag && flag !== 5 && flag !== 6)
            && <div className={style.tabGroup}>
              <span className={style.tabTitle}>{ text.userMaterial }：</span>
              {
                tabsList.map((item, index) => 
                  <span 
                    key={item.value} 
                    className={`${style.tabItem} ${tabItemActive === index ? style.tabItemActive : ''}`}
                    onClick={() => { tabToggle(index) }}
                  >
                    { item.label }
                  </span>)
              }
            </div>
          }
          <div className={style.left}>
            <UITabs 
              bgGroupList={bgGroupList} 
              setBgGroupList={setBgGroupList} 
              activeFlag={activeFlag} 
              setActiveFlag={setActiveFlag} 
              flag={flag} 
            />
          </div>
          <Flex vertical align='flex-start' className={style.right}>
            {BtnGroup}
            <div className={style.btnGroupRight}>
              {/* <Button size="small">{ text.personMetaText2 }</Button> */}
              {/* <Button onClick={showBatchManagementModal} className={style.btn} size="small">{ text.UIDemoBtn9 }</Button> */}
            </div>
            <UIImageList 
              sortType={sortType}
              list={bgGroupList[activeFlag]} 
              flag={flag} 
              setFlag={setFlag}
              selectImg={selectImg}
              init={init}
              bgGroupList={bgGroupList}
              activeFlag={activeFlag}
              setBgGroupList={setBgGroupList}
              onSelectEdit={(id)=>{
                if(!id)return
                console.log(flag)
                if(flag === 8){setEditSpineId(id);setIsModalSpineFlag(true)} 
              }}
            />
          </Flex>
        </Flex>
        {flag === 9 && <div className={style.tips}><ExclamationCircleOutlined />{ text.personMetaText11 }</div>}
      </Modal>
      {isModalSaveUITemplateFlag && <SaveUITemplate isModalSaveUITemplateFlag={isModalSaveUITemplateFlag} onOk={handleSaveUITemplateOk} onCancel={handleSaveUITemplateCancel} />}
      
      {isModalLocalUploadFlag && <LocalUpload flag={flag} groupSelectName={groupSelectNameProps} groupNameList={groupNameListProps} open={isModalLocalUploadFlag} onOk={handleLocalUploadOk} onCancel={handleLocalUploadCancel}/> }
      {isModalBatchManagementFlag && <BatchManagement open={isModalBatchManagementFlag} onOk={handleBatchManagementOk} onCancel={handleBatchManagementCancel}/>}
      {/* Spine动画上传弹窗 */}
      {isModalSpineFlag && <SpineUpload editSpineId={editSpineId} onOk={()=>{init();setIsModalSpineFlag(false);setEditSpineId('')}} defaultIndex={activeFlag>=1 ? activeFlag -1 : 0} list={bgGroupList.slice(1)} onCancel={()=>{ setIsModalSpineFlag(false);setEditSpineId('');}}/> }
      {/* 批量管理弹窗 */}
      {isMultiControl && <MultiControlResourceModal groupSelectName={groupSelectNameProps} flag={flag} onCancel={(hasChange) => { setIsMultiControl(false); hasChange && init() }} />}
    </>
    
  )
})

UITemplateModal.displayName = 'UITemplateModal';

export default UITemplateModal

const theme: ThemeConfig  = {
  components: {
    Button: {
      controlHeight: 32,
      paddingInline:16,
    },
  }
}
