'use client'

import style from '../page.module.scss';
import { message, Flex, Modal, Tabs, Radio } from 'antd';
import type { TabsProps, RadioChangeEvent } from 'antd';
import {
  InfoCircleOutlined
} from '@ant-design/icons';
import { useContext, useState, useCallback, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { SelectArrayProps, GroupItem, VarTableDataType } from '@/types/modalType';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';

const gameId = getURLParams().game_id;

export default function SelectArrModal(props: SelectArrayProps) {
  const { selectArr, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [messageApi, contextHolder] = message.useMessage();
  const [tabActiveValue, setTabActiveValue] = useState('1');
  const [selectRadio, setSelectRadio] = useState(1);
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

  const getVarList = useCallback(async () => {
    try {
      const { data } = await request({
        url: '/var/queryList',
        method: 'get',
        params: {
          gameId,
          type: 1
        }
      });
      let list = JSON.parse(data);
      const defaultObj = list.find((obj: { label: string; }) => obj.label === "default");

      if (defaultObj) {
        // 遍历arr，将非"default"标签的children合并到"default"标签对象的children中
        list.forEach((obj: { label: string; children: any; }) => {
          if (obj.label !== "default") {
            defaultObj.children = defaultObj.children.concat(obj.children);
          }
        });
      }
      
      list = list.map((item: { children: any[]; }) => {
        item.children = item.children.filter(childItem => childItem.valueType === 1);

        return item;
      })

      console.log('----arr变量列表',list);
      setVarList([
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
  }, [messageApi, text.message3]);

  const init = useCallback(async () => {
    try {
      const { data } = await request({
        url: '/array/queryList',
        method: 'get',
        params: {
          gameId,
          type: tabActiveValue
        }
      });
      const list = JSON.parse(data);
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
  }, [messageApi, tabActiveValue, text.message3]);

  useEffect(() => {
    if(open) {
      init();
      getVarList();
    }
  }, [getVarList, init, open])
  useEffect(() => {
    init();
  }, [init, tabActiveValue])

  const tabOnChange = (key: string) => {
    setTabActiveValue(key);
    setGroupActive(0);
  }
  const toggleGroup = (index: number) => {
    setGroupActive(index)
  }
  const radioOnChange = (e: RadioChangeEvent) => {
    setSelectRadio(e.target.value);
  }
  const mySelectVar = (data: any, index: number) => {
    console.log('-----mySelectVar', data)
    let typeGroup = groupList[groupActive].label;
    let typeKey;

    if(index === -1) {
      let groupName = varList.filter(item => item.id === data.catalogId)[0].label;
      console.log('----groupName', groupName)
      typeKey = `win.var_sample.${groupName}.${data.key}`;
    } else {
      typeKey = index;
    }
    selectArr({
      varTypeName: tabActiveValue,    // 1普通 2永久 3局部变量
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
              key={item.id}
              className={`${style.item} ${groupActive === index ? style.groupActive : ''} ellipsis`}
              title={item.label}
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
          { (selectRadio === 1 && groupList.length > 0)
            && groupList[groupActive].children.map((item, index) => 
            <li 
              onClick={() => mySelectVar(item, index)}
              key={item.id}
              className={`${style.item} ellipsis`}
            >
              { index }
            </li>)
          }
          {
            (selectRadio === 2 && varList.length > 0)
            && varList.find(item => item.label === 'default')?.children.map((item) => 
              <li
                key={item.id}
                onClick={() => mySelectVar(item, -1)}
                className={`${style.item} ellipsis`}
              >{ item.key }</li>)
          }
        </ul>
      </div>
    </Flex>);
  const items: TabsProps['items'] = [
    {
      key: '1',
      label: text.popupText130,
      children: TabItemEl,
    },
    {
      key: '2',
      label: text.popupText131,
      children: TabItemEl,
    },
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
      > 
        <div className={`${style.modalContent} ${style.selectVarContent} ${style.selectArrContent}`}>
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