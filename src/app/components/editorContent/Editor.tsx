'use client'

import style from './page.module.scss';
import Top from './top/Top';
import PersonMate from './left/PersonMate';
import Right from './right/Code';
import UIView from './right/UIView';
import {
  Flex,
} from 'antd';
import { useState, useCallback } from 'react';
import TabsTree from './left/TabsTree';
import type { TabData } from '@/types/modalType';
import { getURLParams } from '@/common/index';
import { uiTabContext } from '@/app/context/uiTabContext'
import { setUiListApi } from '@/app/api/tree';

const mode = getURLParams().mode;
export default function Edior() {
  const [testList, setTestList] = useState<TabData[]>([])
  const [selectNode, setSelectNode] = useState<TabData | null>(null);
  const [tabActiveKey, setTabActiveKey] = useState('3');

  const editUITree = useCallback(async (data: any) => {
    try {
      await setUiListApi(JSON.stringify(data));
    } catch (error) {

      return false;
    }
  }, [])
  return (
    <uiTabContext.Provider value={{ list: testList, setList: setTestList, selectNode, setSelectNode, editUITree }}>
      <div className={style.container}>
        <Top tabActiveKey={tabActiveKey}></Top>
        <Flex className={style.content}>
          <Flex className={`${style.leftBox} ediorLeftBox`}>
            <Flex style={{ flex: 1, flexDirection: 'column',width:0 }}>
              <PersonMate></PersonMate>
              <TabsTree editUITree={editUITree} tabActiveKey={tabActiveKey} setTabActiveKey={setTabActiveKey} ></TabsTree>
            </Flex>
          </Flex>
          <div className={style.rightBox}>
            {
              tabActiveKey !== '1' || mode === '1'
                ? (selectNode && !selectNode.children) && <Right tabActiveKey={tabActiveKey} selectNode={selectNode}></Right>
                : <UIView />
            }
          </div>
        </Flex>
      </div>
    </uiTabContext.Provider>
  );
}