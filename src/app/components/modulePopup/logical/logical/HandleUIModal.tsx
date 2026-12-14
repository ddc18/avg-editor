'use client'

import style from '../../page.module.scss';
import { Modal, Form, Select, Input, Button, Flex, message } from 'antd';
import React, { useContext, useState, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { HandleUIProps, HandleUIData } from '@/types/modalType';
import { HandleUIDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common';
import UIModal from '@/app/components/editorContent/top/UIModal';
import type { RootState } from "@/lib/store";
import { useAppSelector } from "@/lib/hooks";

export default function HandleUIModal(props: HandleUIProps<HandleUIData | {name: string; key: string;}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState(HandleUIDefaultData);
  const [isUIModalOpen, setIsUIModalOpen] = useState<boolean>(false);//打开UI选择弹窗
  const tabsActive = useAppSelector((state:RootState) => state.home.tabsActive);
  const handleTypeOptions = useMemo(() => {
    console.log(tabsActive);
    return [
      { value: 'ui_callUI', label: text.insert + 'UI'},
      { value: 'ui_repalceUI', label: text.replace + 'UI', disabled: tabsActive === 3},
      { value: 'ui_removeCurrentUI', label: text.close + 'UI', disabled: tabsActive === 3 }
    ]
  }, [tabsActive, text.close, text.insert, text.replace])

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = data as HandleUIData;

      setMyData(thatData);
    } else {
      setMyData({
        ...HandleUIDefaultData,
        key: createUuid(),
        name: data?.name || 'callUI'
      });
    }
  }, [data]);

  const handleTypeChange = (value: string) => {
    setMyData(obj => ({
      ...obj,
      myType: value
    }))
  }
  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({
      ...obj, 
      name: e.target.value
    }));
  }
  const onSelect = (data: any) => {
    console.log('----data', data);
    if(data.recordType) setMyData(prev => ({
      ...prev,
      showData: { type: data.recordType }
    }));
    setMyData(obj => ({
      ...obj,
      uiId: data.id
    }))
  }

  const onMyOk = () => {
    if(!myData.name && myData.myType !== 'ui_removeCurrentUI') {
      message.error(text.message16);
      return false;
    }
    if(!myData.uiId && myData.myType !== 'ui_removeCurrentUI') {
      message.error(text.popupText62 + 'UI');
      return false;
    }
    onOk({
      ...myData
    });
  }
  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText197}
      width={400}
      maskClosable={false}
    > 
      <div className={`${style.modalContent} ${style.handleUIContent}`}>
        <Form labelCol={{span: 6}}>
          <Form.Item label={text.dataBtn14}>
            <Select value={myData.myType} onChange={handleTypeChange} options={handleTypeOptions}></Select>
          </Form.Item>
          {
            myData.myType !== 'ui_removeCurrentUI'
            && <>
              <Form.Item required={true} label={text.popupText26}>
                <Input value={myData.name} onChange={nameChange} maxLength={20}></Input>
              </Form.Item>
              <Form.Item required={true} label='ID'>
                <Flex>
                  <Button onClick={() => setIsUIModalOpen(true)}>{ text.select + 'UI' }</Button>
                  <p className={`${style.uiId} ellipsis`}>{ myData.uiId }</p>
                </Flex>
              </Form.Item>
              {/* <Form.Item label={text.name}>
                <p></p>
              </Form.Item> */}
            </>
          }
        </Form>
      </div>
    </Modal>

    {isUIModalOpen && <UIModal title={text.insert+'UI'} open onClose={() => setIsUIModalOpen(false)} onSelect={onSelect} />}
    </>

  )
}