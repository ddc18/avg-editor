'use client'

import style from '../page.module.scss';
import { message, Flex, Modal, Tabs, Radio } from 'antd';
import type { TabsProps, RadioChangeEvent } from 'antd';
import {
  InfoCircleOutlined
} from '@ant-design/icons';
import { useContext, useState, useCallback, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { SelectVarOrArrProps, GroupItem, VarTableDataType, ArrayTableDataType } from '@/types/modalType';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';

const gameId = getURLParams().game_id;

export default function SelectVarOrArrModal(props: SelectVarOrArrProps) {
  const { selectArr, selectVar, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [selectRadio, setSelectRadio] = useState(1);
  const [messageApi, contextHolder] = message.useMessage();
  const [tabActiveValue, setTabActiveValue] = useState('1');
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
  const [arrGroupList, setArrGroupList] = useState<GroupItem<ArrayTableDataType>[]>([
    {
      id: '',
      label: text.all,
      children: [
        {
          catalogId: '',
          id: '',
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
  ])
  const [groupActive, setGroupActive] = useState(0);
  const [groupArrActive, setGroupArrActive] = useState(0);
  
  const [varList, setVarList] =  useState<GroupItem<VarTableDataType>[]>([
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

  const init = useCallback(async () => {
    try {
      let requestUrl: string = '/var/queryList';
      let type: string = tabActiveValue;

      if(tabActiveValue === '4' || tabActiveValue === '5') {
        requestUrl = '/array/queryList';
        type = tabActiveValue === '4' ? '1' : '2';
      }
      
      const { data } = await request({
        url: requestUrl,
        method: 'get',
        params: {
          gameId,
          type: type
        }
      });
      const list = JSON.parse(data);
      const defaultObj = list.find((obj: { label: string; }) => obj.label === "default");

      if (defaultObj) {
        // 遍历arr，将非"default"标签的children合并到"default"标签对象的children中
        list.forEach((obj: { label: string; children: any; }) => {
          if (obj.label !== "default" && tabActiveValue !== '4' && tabActiveValue !== '5') {
            defaultObj.children = defaultObj.children.concat(obj.children);
          }
        });
      }

      console.log('----selectVar or arr',list);
      tabActiveValue === '1' && setVarList([...list]);
      if(tabActiveValue === '4' || tabActiveValue === '5') {
        setArrGroupList(list)
      } else {
        setGroupList([
          ...list
        ]);
      }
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
  }, [messageApi, tabActiveValue, text.message3]);

  useEffect(() => {
    if(open) init();
  }, [init, open, tabActiveValue])
  useEffect(() => {
    init();
  }, [init, tabActiveValue])

  const tabOnChange = (key: string) => {
    setTabActiveValue(key);
    setGroupActive(0);
    setGroupArrActive(0);
  }
  const toggleGroup = (index: number) => {
    setGroupActive(index);
  }
  const toggleArrGroup = (index: number) => {
    setGroupArrActive(index);
  }
  const radioOnChange = (e: RadioChangeEvent) => {
    setSelectRadio(e.target.value);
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
      typeKey: data.key || data.name,
      valueType: data.valueType || ''
    })
  }
  const mySelectArr = (data: any, index: number) => {
    console.log('-----mySelectVar', data)
    if(!arrGroupList[groupArrActive])return;
    let typeGroup = arrGroupList[groupArrActive].label;
    let typeKey;

    if(index === -1) {
      let groupName = varList.filter(item => item.id === data.catalogId)[0].label;
      console.log('----groupName', groupName)
      typeKey = `win.var_sample.${groupName}.${data.key}`;
    } else {
      typeKey = index;
    }
    selectArr({
      varTypeName: tabActiveValue,
      typeGroup: typeGroup,
      typeKey: typeKey,
      valueType: data.valueType
    })
  }

  const TabItemEl = (<Flex>
      <div className={style.left}>
        <ul className={style.groupList}>
          {groupList.map((item, index) => 
            <li 
              onClick={() => {toggleGroup(index)}}
              key={item.id || item.label}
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
          { groupList[groupActive].children.map((item) => 
            <li 
              onClick={() => mySelectVar(item)}
              key={item.id}
              className={`${style.item} ellipsis`}
            >
              {item.key}
            </li>)
          }
        </ul>
      </div>
    </Flex>);

  const TabArrItemEl = (<Flex>
    <div className={style.left}>
      <ul className={style.groupList}>
        {arrGroupList.map((item, index) => 
          <li 
            onClick={() => {toggleArrGroup(index)}}
            key={item.id}
            className={`${style.item} ${groupArrActive === index ? style.groupActive : ''} ellipsis`}
          >
            {item.label}
          </li>)
        }
      </ul>
    </div>
    <div className={style.right}>
      <div className={style.controlBox}>
        { text.select }ID：
        <Radio.Group onChange={radioOnChange} value={selectRadio}>
          <Radio value={1}>{text.fixed}ID</Radio>
          <Radio value={2}>{text.popupText73}</Radio>
        </Radio.Group>
        <div className={style.tipInfo}>
          {
            selectRadio === 1 
            ? <p><InfoCircleOutlined />{text.popupText74}</p>
            : <p><InfoCircleOutlined />{text.popupText75}</p>
          }
        </div>
      </div>
      <ul className={style.itemList}>
        { selectRadio === 1 
          ? arrGroupList[groupArrActive]?.children.map((item, index) => 
          <li 
            onClick={() => mySelectArr(item, index)}
            key={item.id}
            className={`${style.item} ellipsis`}
          >
            { index }
          </li>)
          : varList[0].children.map((item) => (
            <li
              key={item.id}
              onClick={() => mySelectArr(item, -1)}
              className={`${style.item} ellipsis`}
            >{ item.key }</li>
          ))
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
      label: text.popupText129,
      children: TabItemEl,
    },
    {
      key: '4',
      label: text.popupText130,
      children: TabArrItemEl,
    },
    {
      key: '5',
      label: text.popupText131,
      children: TabArrItemEl,
    }
  ];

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
        // getContainer={()=> document.getElementById('modal-control')}
      > 
        <div className={`${style.modalContent} ${style.selectVarContent}`}>
          <Tabs
            centered
            defaultActiveKey={tabActiveValue} 
            items={items} 
            onChange={tabOnChange}
          >
          </Tabs>
        </div>
      </Modal>
      {contextHolder}
    </>
  )
}