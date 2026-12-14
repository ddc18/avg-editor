'use client'

import style from '../page.module.scss';
import Image from 'next/image';
import { Flex } from 'antd';
import { CaretLeftOutlined, CaretRightOutlined, FileAddOutlined } from '@ant-design/icons';
import { useContext, useMemo, useState } from 'react';
import bg from '@/../public/images/bg.jpeg'
import { LanguageContext } from '../../../context/languageContext';
import Cover from './UIEditor/Cover';
import Menu from './UIEditor/Menu';
import Setup from './UIEditor/Setup';
import Review from './UIEditor/Review';
import Record from './UIEditor/Record';
import { type TabData } from '@/types/modalType';
import DialogBox from './UIEditor/DialogBox';
import { useUITabContext } from '@/app/context/uiTabContext';
import cns from 'classNames';
import { createUIApi, setCoverApi } from '@/app/api/UI';
import UISenior from './UISenior';
import { useAppSelector } from '@/lib/hooks';
import { isTakeUpModal } from '@/common/index';

const UIView = () => {
  const { list: uITabData, setList: setUITabData, selectNode, setSelectNode, editUITree } = useUITabContext();
  const gameSize = useAppSelector(state => state.info.gameSize);
  const loockNodes = useAppSelector((state) => state.action.loockNodes);
  const myInfo = useAppSelector((state) => state.info.teamData);

  const uiPreviewSize = useMemo<{ width: number, height: number }>(() => {
    if (gameSize.width >= gameSize.height) {
      const width = 128
      return { width, height: width / gameSize.width * gameSize.height }
    } else {
      const height = 72
      return { height, width: height / gameSize.height * gameSize.width }
    }
  }, [gameSize])
  /**基本UI列表 */
  const uiList = useMemo(() => {
    let list: TabData[] = []
    if (uITabData?.[0]?.children?.[0]?.children) {
      list = uITabData[0].children[0].children.filter((item: any) => !item?.children)
    }
    return list
  }, [uITabData])
  async function testaddUI() {
    try {
      if (uiList.length >= 5) return
      const { data: key } = await createUIApi()
      let title = ''
      uiList.length === 0 && (title = text.cover)
      uiList.length === 1 && (title = text.record)
      uiList.length === 2 && (title = text.review)
      uiList.length === 3 && (title = text.setup)
      uiList.length === 4 && (title = text.menu)
      
      console.log('---uITabData', uITabData);
      // const newList = uITabData.map((list: any) => list[0]?.children?.[0].children ? [{ ...list[0], children: [{ ...list[0].children[0], children: [...list[0].children[0].children, { key, title }] }, ...list[0].children.slice(1)] }, ...list.slice(1)] : list);
      const newList = uITabData.map((item:any, index: number) => {
        if(index === 0) {
          return {
            ...item,
            children: item.children.map((item2: any, index2: number) => {
              if(index2 === 0) {
                return {
                  ...item2,
                  children: [
                    ...item2.children,
                    { key, title }
                  ]
                }
              } else return item2
            })
          }
        } else return item
      })
      console.log('----newList', newList);
      editUITree(newList).then(() => {
        setUITabData(newList);
      })
      // setUITabData(list => list[0]?.children?.[0].children ? [{ ...list[0], children: [{ ...list[0].children[0], children: [...list[0].children[0].children, { key, title }] }, ...list[0].children.slice(1)] }, ...list.slice(1)] : list)
    } catch (e) { console.error(e) }
  }
  /**UI编辑最外层key */
  const hostKey = useMemo(() => {
    let keyString = ''
    function findHostKey(targetKey: string, data: TabData, hostKey: string) {
      if (keyString) return
      if (data.key === targetKey) {
        keyString = hostKey
        return
      }
      if (data.children) {
        data.children.forEach(item => findHostKey(targetKey, item, hostKey))
      }
    }
    if (selectNode?.key && uITabData.length) {
      uITabData.forEach(item => findHostKey(selectNode!.key, item, item.key))
    }
    return keyString
  }, [selectNode, uITabData])

  const text = useContext(LanguageContext);
  const basicUiList = [
    {
      key: 0,
      label: text.cover,
      id: uiList[0]?.key || '',
      bg: uiList[0]?.bg || '',
    },
    {
      key: 1,
      label: text.record,
      id: uiList[1]?.key || '',
      bg: uiList[1]?.bg || '',
    },
    {
      key: 2,
      label: text.review,
      id: uiList[2]?.key || '',
      bg: uiList[2]?.bg || '',
    },
    {
      key: 3,
      label: text.setup,
      id: uiList[3]?.key || '',
      bg: uiList[3]?.bg || '',
    },
    {
      key: 4,
      label: text.menu,
      id: uiList[4]?.key || '',
      bg: uiList[4]?.bg || '',
    },
  ];

  const [openList, setOpenList] = useState(true);
  const [select, setSelect] = useState(basicUiList[0].key);

  /**设为封面 */
  async function setCover(enterId: string) {
    try {
      await setCoverApi(enterId)
      //请求成功后更改目录
      const getCoverList = (list: TabData[], id: string): TabData[] => {
        return list.map(item => {
          let nItem: TabData = { ...item }
          delete nItem.isCover
          if (id && item.key === id) { nItem.isCover = true }
          if (nItem.children) { nItem.children = getCoverList(nItem.children, id) }
          return nItem
        })
      }
      setUITabData(list => getCoverList(list, enterId))
    } catch (e) {
      console.error(e)
    }
  }

  /**基本UI背景图更改 */
  function baseUIBGChange(url: string, key: string) {
    let findItem = false;
    let hasSameBg = false;
    if (!uITabData[0]?.children) return
    const getUIList = (list: TabData[], key: string): TabData[] => {
      return list.map(item => {
        let nItem: TabData = { ...item }
        if (nItem.key === key) {
          if (nItem.bg === url) { hasSameBg = true }
          findItem = true;
          nItem.bg = url
        }
        if (nItem.children) {
          nItem.children = getUIList(nItem.children, key)
        }
        return nItem
      })
    }
    const nList: TabData[] = [{ ...uITabData[0], children: getUIList(uITabData[0].children, key) }, ...uITabData.slice(1)]
    if (findItem && !hasSameBg) {
      setUITabData(nList)
    }
  }

  /**设置默认对话框UI */
  function setDefaultDiaglog(id: string) {
    const getDialogList = (list: TabData[], id: string): TabData[] => {
      return list.map(item => {
        let nItem: TabData = { ...item }
        delete nItem.isDefault
        if (item.key === id) { nItem.isDefault = true }
        if (nItem.children) { nItem.children = getDialogList(nItem.children, id) }
        return nItem
      })
    }
    setUITabData(list => getDialogList(list, id))
    setSelectNode(val => val?.key === id ? ({ ...val, isDefault: true }) : val)
  }

  /**高级UI列表变更 */
  function updateSeniorUI(id: string, children: TabData[]) {
    const getUIList = (list: TabData[], id: string): TabData[] => {
      return list.map(item => {
        const nItem: TabData = { ...item }
        if (nItem.key === id) { nItem.children = children; return nItem }
        if (nItem.children) { nItem.children = getUIList(nItem.children, id) }
        return nItem
      })
    }
    
    // 增加ui后的请求
    const newList = getUIList(uITabData, id);
    console.log('----更新uitree', newList);
    editUITree(newList).then(() => {
      setUITabData(newList);
    })
    // setUITabData(list => getUIList(list, id))
  }
  /**选中节点 */
  const handleSelectNode = async (item: any) => {
    console.log('-----选中的节点', item);

    const canProceed = await isTakeUpModal(loockNodes, item.key, myInfo.authority);
        
    if (!canProceed) return;

    setSelect(item.key)
  }

  return (
    <Flex className={style.basicUIContent}>
      {selectNode && <>
        {hostKey === '0-0' && uITabData[0].children?.[0]?.children && uITabData[0].children[0].key === selectNode.key && <>
          {!openList && <Flex className={style.controllerShowBtn} align='center' justify='center' onClick={() => { setOpenList(true) }} ><CaretRightOutlined /></Flex>}
          <Flex vertical className={cns(style.left, { [style.active]: openList })}>
            <div className={style.controller}>
              <div className={style.controllerLeft} style={{ paddingLeft: 20 }}>{text.catalog}</div>
              <Flex className={style.controllerRight} align='center'>
                <Flex className={style.controllerHiddenBtn} onClick={() => { setOpenList(false) }} justify='center'>
                  <CaretLeftOutlined />
                </Flex>
                {uiList.length < 5 && openList && <FileAddOutlined onClick={() => testaddUI()} />}
              </Flex>
            </div>
            <ul className={style.itemList}>
              {basicUiList.map((item, i) => uiList.length >= i + 1 ? <li className={cns(style.item, { [style.active]: select === item.key })} key={item.key} onClick={() => handleSelectNode(item)}>
                {
                  loockNodes.some((child)=> child.id === item.id) 
                  && <span className={style.loockIcon}>
                  {loockNodes?.find((child) => child.id === item.id)?.userAvatar && (
                      <Image className={style.shareAvatar} src={loockNodes.find((child) => child.id === item.id)!.userAvatar} alt='#' width={20} height={20} />
                  )}
                  </span>
                }
                <Image width={uiPreviewSize.width} height={uiPreviewSize.height} src={item.bg || bg.src} alt="#" className={style.uiCoverPreview} />
                <p>{item.label}</p>
              </li> : null
              )}
            </ul>
          </Flex>

          <div className={style.middle}>
            {!!uiList.length && select === 0 && <Cover key={basicUiList[0].id} id={basicUiList[0].id} loadId={basicUiList[1].id} optionId={basicUiList[3].id} onBgChange={(url) => baseUIBGChange(url, basicUiList[0].id)} isCover={!!uiList[0]?.isCover} onSetCover={setCover} />}
            {!!uiList.length && select === 1 && <Record key={basicUiList[1].id} id={basicUiList[1].id} onBgChange={(url) => baseUIBGChange(url, basicUiList[1].id)} />}
            {!!uiList.length && select === 2 && <Review key={basicUiList[2].id} id={basicUiList[2].id} onBgChange={(url) => baseUIBGChange(url, basicUiList[2].id)} />}
            {!!uiList.length && select === 3 && <Setup key={basicUiList[3].id} id={basicUiList[3].id} onBgChange={(url) => baseUIBGChange(url, basicUiList[3].id)} />}
            {!!uiList.length && select === 4 && <Menu key={basicUiList[4].id} id={basicUiList[4].id} loadId={basicUiList[1].id} reviewId={basicUiList[2].id} optionId={basicUiList[3].id} onBgChange={(url) => baseUIBGChange(url, basicUiList[4].id)} />}
          </div>
        </>}
        {hostKey === '0-0' && uITabData[0].children?.[1]?.children && uITabData[0].children[1].key === selectNode.key && selectNode.children && <UISenior isGoodsList setCover={setCover} key={selectNode.key} list={selectNode.children} updateList={(list) => updateSeniorUI(selectNode.key, list)} />}
        {hostKey === '0-1' && selectNode.key !== '0-1' && selectNode.children && <UISenior setCover={setCover} key={selectNode.key} list={selectNode.children} updateList={(list) => updateSeniorUI(selectNode.key, list)} />}
        {hostKey === '0-2' && !selectNode.children && <div className={style.uiDialogBox}><DialogBox isDefault={!!selectNode.isDefault} onSetDefault={() => setDefaultDiaglog(selectNode.key)} key={selectNode.key} id={selectNode.key} /></div>}
        {hostKey === '0-3' && selectNode.key !== '0-3' && selectNode.children && <UISenior setCover={setCover} key={selectNode.key} list={selectNode.children} updateList={(list) => updateSeniorUI(selectNode.key, list)} isVideoBranchList/>}
      </>}
    </Flex>)

}
UIView.displayName = 'UIView';

export default UIView;


