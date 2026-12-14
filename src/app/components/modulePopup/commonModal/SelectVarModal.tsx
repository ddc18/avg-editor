'use client'

import style from '../page.module.scss';
import { message, Flex, Modal, Tabs } from 'antd';
import type { TabsProps } from 'antd';
import { useContext, useState, useCallback, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { SelectVarProps, GroupItem, VarTableDataType } from '@/types/modalType';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';

const gameId = getURLParams().game_id;

export default function SelectVarModal(props: SelectVarProps) {
  const { flag, partVarOptions, selectVar, open, onOk, onCancel, designateVarType ,valueType} = props;
  const text = useContext(LanguageContext);
  const [messageApi, contextHolder] = message.useMessage();
  const [tabActiveValue, setTabActiveValue] = useState(designateVarType || '1');
  const [groupList, setGroupList] = useState<GroupItem<VarTableDataType>[]>([
    {
      id: '',
      label: text.all,
      children: [
        {
          catalogId: '',
          id: '',
          key: 'test',
          flag: 0,
          valueType: 0,
          numberValue: 0,
          randMax: 0,
          randMin: 0,
          stringValue: '',
          comment: '',
        }
      ]
    }
  ]);
  const [groupActive, setGroupActive] = useState(0);

  const init = useCallback(async () => {
    const type = tabActiveValue === '4' ? '3' : tabActiveValue;
    try {
      const { data } = await request({
        url: '/var/queryList',
        method: 'get',
        params: {
          gameId,
          type: type
        }
      });
      let list = data ? JSON.parse(data) : [];
      if(type !== '3') {
        const defaultObj = list.find((obj: { label: string; }) => obj.label === "default");

        if (defaultObj) {
          // 遍历arr，将非"default"标签的children合并到"default"标签对象的children中
          list.forEach((obj: { label: string; children: any; }) => {
            if (obj.label === "default") return;
            
            // 合并非 "default" 标签的 children
            defaultObj.children = defaultObj.children.concat(obj.children);
          });
        }

        if(flag !== 'all') {
          list = list.map((item: { children: any[]; }) => {
            item.children = item.children.filter(childItem => childItem.valueType === 1);
    
            return item;
          })
        }
      }
      console.log('----format',list);
      setGroupList([
        ...list
      ]);
    } catch (error) {
      messageApi.open({
        type: 'error',
        content: text.message3,
        style: {
          transform: 'translate(0, 40%)',
        },
      });
      console.error('-----error', error);
    }
  }, [flag, messageApi, tabActiveValue, text.message3]);

  useEffect(() => {
    if(tabActiveValue !== '3' && open) init();
  }, [init, open, tabActiveValue])
  useEffect(() => {
    tabActiveValue !== '3' && init();
  }, [init, tabActiveValue])

  const tabOnChange = (key: string) => {
    setTabActiveValue(key);
    setGroupActive(0);
  }
  const toggleGroup = (index: number) => {
    setGroupActive(index)
  }
  const mySelectVar = (data: any) => {
    console.log('-----mySelectVar', data)
    let typeGroup = '';

    if(tabActiveValue !== '3') {
      typeGroup = groupList.filter(item => item.id === data.catalogId)[0].label
    } else {
      typeGroup = '';
    }
    selectVar({
      varTypeName: tabActiveValue,
      typeGroup: typeGroup,
      typeKey: data.key || data.value,
      valueType: data.valueType || 3
    })
  }

  const TabItemEl = (<Flex>
      <div className={style.left}>
        <ul className={style.groupList}>
          {groupList.map((item, index) => 
            <li 
              onClick={() => {toggleGroup(index)}}
              key={item.id || index}
              className={`${style.item} ${groupActive === index ? style.groupActive : ''} ellipsis`}
              title={item.label}
            >
              {item.label === 'default' ? text.all : item.label}
            </li>)
          }
        </ul>
      </div>
      <div className={style.right}>
        <ul className={style.itemList}>
        {/* (groupActive || groupActive === 0 ) && */}
          { groupList[groupActive].children.map((item) => {
            const canShow=valueType?item.valueType === valueType:true;
              return canShow ? <li 
              onClick={() => mySelectVar(item)}
              key={item.id}
              className={`${style.item} ellipsis`}
          >
            {item.key}
          </li>:null
          }
            )
          }
        </ul>
      </div>
    </Flex>);
  const items: TabsProps['items'] = [
    {
      key: '1',
      label: text.popupText65,
      children: TabItemEl,
    },
    {
      key: '2',
      label: text.popupText66,
      children: TabItemEl,
    },
    {
      key: '3',
      label: text.popupText67,
      children: <div className={style.right}>
      <ul className={style.itemList}>
        { partVarOptions.map((item: any) => 
          <li 
            onClick={() => mySelectVar(item)}
            key={item.value}
            className={`${style.item} ellipsis`}
          >
            {item.label}
          </li>)
        }
      </ul>
    </div>,
    },
    {
      key: '4',
      label: text.dataBtn28,
      children: TabItemEl,
    }
  ];

  const nItems: TabsProps['items']  = items.map((item) => ({
    ...item,disabled:!!designateVarType && item.key !== designateVarType
  }))

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onOk} 
        onCancel={onCancel}
        title={`${text.select}`}
        centered={true}
        width={460}
      > 
        <div className={`${style.modalContent} ${style.selectVarContent}`}>
          <Tabs
            centered
            defaultActiveKey={tabActiveValue} 
            items={nItems} 
            onChange={tabOnChange}
          >
          </Tabs>
        </div>
      </Modal>
      {contextHolder}
    </>
  )
}