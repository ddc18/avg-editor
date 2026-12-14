'use client'

import { Flex, Modal, Radio, Tabs } from 'antd';
import { Fragment, ReactNode, memo, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { DefaultRes, TabData } from '@/types/modalType';
import { getURLParams } from '@/common';
import { request } from '@/common/request';
import style from './page.module.scss'
import Image from 'next/image';

const gameId = getURLParams().game_id;

interface UIModalProps {
  /**开启 */
  open: boolean;
  /**关闭回调 */
  onClose: Function;
  /**选中UI回调 */
  // eslint-disable-next-line no-unused-vars
  onSelect: (data: {
    /**UI所属文件夹名 */
    from: string,
    /**UI名 */
    name: string,
    /**UIid */
    id: string,
    /**存档UI的类型 */
    recordType?: number
  }) => void,
  /**弹窗标题 */
  title?: ReactNode
}

/**UI选择弹窗 */
function UIModal(props: UIModalProps) {
  const { open, onClose, onSelect, title } = props;
  const text = useContext(LanguageContext);
  const baseUITitle = [text.cover, text.record, text.review, text.setup, text.menu]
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
      key: '0-3',
      title: text.videoBranch_interface,
      children: []
    }
  ];
  const [uIList, setUIList] = useState<TabData[]>([])
  async function init() {
    const uIRes: DefaultRes = await request({
      url: `/ui/queryList`,
      method: 'get',
      params: {
        gameId
      }
    })
    let uIListRes = uIRes.data && uIRes.data !== 'null' ? JSON.parse(uIRes.data) : uIParentNode;
    setUIList(uIListRes)
  }
  useEffect(() => {
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const findUIbyKey = useCallback((list: TabData[], key: string): TabData | null => {
    for (let i = 0; i < list.length; i++) {
      const item = list[i]
      if (item.key === key) {
        return item
      }
      if (item.children) {
        const UI = findUIbyKey(item.children, key)
        if (UI) {
          return UI
        }
      }
    }
    return null
  }, [])
  const selectFn = useCallback((data: { from: string, name: string, id: string, recordType?: number }) => {
    console.log('-----选中UI', data)
    onSelect(data)
    onClose()
  }, [onSelect, onClose])

  const seniorUITabsItem = useMemo(() => findUIbyKey(uIList, '0-1')?.children?.filter(list => !!list.children).map((list, i) => ({
    label: list.title,
    key: String(i + 1),
    children: <div className={style.uiListBox} key={list.key}>{
      list.children?.filter(item => !item.children).map(item => <Flex onClick={() => selectFn({ from: list.title, id: '$' + item.key, name: item.title })} align='center' key={item.key} className={style.baseUIItem}> <div className={style.baseUITitle}>{item.title}</div> <div >ID:<span className={style.uiID}>{item.key}</span></div></Flex>)
    }</div>
  })), [findUIbyKey, uIList, selectFn])

  const videoUITabsItem = useMemo(() => findUIbyKey(uIList, '0-3')?.children?.filter(list => !!list.children).map((list, i) => ({
    label: list.title,
    key: String(i + 1),
    children: <div className={style.uiListBox} key={list.key}>{
      list.children?.filter(item => !item.children).map(item => <Flex onClick={() => selectFn({ from: list.title, id: '$' + item.key, name: item.title })} align='center' key={item.key} className={style.baseUIItem}> <div className={style.baseUITitle}>{item.title}</div> <div >ID:<span className={style.uiID}>{item.key}</span></div></Flex>)
    }</div>
  })), [findUIbyKey, uIList, selectFn])

  const [mode, setMode] = useState(2);
  const items = useMemo(() => {
    if (mode === 1) return [
      {
        label: text.configTab4Item5,
        key: '1',
        children: <div className={style.uiListBox}>{
          findUIbyKey(uIList, '0-0')?.children?.[0]?.children?.slice(0, 5).map((item, i: number) => {
            if (i !== 1) return <Flex key={item.key} onClick={() => selectFn({ from: text.configTab4Item5, id: '$' + item.key, name: baseUITitle[i] })} align='center' className={style.baseUIItem}> {item.bg ? <Image className={style.baseUIImg} src={item.bg} alt='' width={128} height={72} /> : <div className={style.baseUIImg} />}  <div className={style.baseUITitle}>{baseUITitle[i]}</div> <div >ID:<span className={style.uiID}>{item.key}</span></div></Flex>
            return <Fragment key={item.key}>
              {[text.gameSave, text.gameReading].map((str: string, index) => <Flex key={str} onClick={() => selectFn({ from: text.configTab4Item5, id: '$' + item.key, name: baseUITitle[i], recordType: index === 0 ? 1 : 2 })} align='center' className={style.baseUIItem}> {item.bg ? <Image className={style.baseUIImg} src={item.bg} alt='' width={128} height={72} /> : <div className={style.baseUIImg} />}  <div className={style.baseUITitle}>{baseUITitle[i]} - {str}</div> <div >ID:<span className={style.uiID}>{item.key}</span></div></Flex>)}
            </Fragment>
          })
        }</div>
      },
      {
        label: text.configTab4Item6,
        key: '2',
        children: <div className={style.uiListBox}>{
          findUIbyKey(uIList, '0-0')?.children?.[1]?.children?.map(item => <Flex onClick={() => selectFn({ from: text.configTab4Item6, id: '$' + item.key, name: item.title })} align='center' key={item.key} className={style.baseUIItem}> <div className={style.baseUITitle}>{item.title}</div> <div >ID:<span className={style.uiID}>{item.key}</span></div></Flex>)
        }</div>
      }
    ]
    if (mode === 2) return seniorUITabsItem
    if (mode === 3) return videoUITabsItem
  }, [mode, seniorUITabsItem, videoUITabsItem,baseUITitle, findUIbyKey, selectFn, text.configTab4Item5, text.configTab4Item6, text.gameReading, text.gameSave, uIList])
  return (
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      className={style.UIModal}
      onCancel={() => onClose()}
      destroyOnClose
      title={title}
      width={880}
      footer={null}
    >
      <Flex vertical align='center' style={{ width: '100%' }}>
        <Radio.Group onChange={(e) => setMode(e.target.value)} value={mode} style={{ marginBottom: 8 }} buttonStyle="solid">
          <Radio.Button value={1}>{text.configTab4Item3}</Radio.Button>
          <Radio.Button value={2}>{text.configTab4Item4}</Radio.Button>
          <Radio.Button value={3}>{text.videoBranch_interface}</Radio.Button>
        </Radio.Group>
        <div style={{ width: '100%' }}></div>
        <Tabs key={mode} style={{ width: '100%' }} defaultActiveKey='1' items={items} />
      </Flex>
    </Modal>
  )
}
export default memo(UIModal)