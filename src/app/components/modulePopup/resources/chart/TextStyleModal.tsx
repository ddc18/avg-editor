'use client'

import style from '../../page.module.scss';
import { Modal, Form, Input } from 'antd';
import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { TextStyleProps, TextStyleData } from '@/types/modalType';
import FontControl from '@/app/components/fontControl/FontControl';
import { textStyleDefaultData } from '@/common/defaultData';
import { createUuid, deepMerge, isNotEmptyObject } from '@/common/index';

export default function TextStyleModal(props: TextStyleProps<TextStyleData | { name: string; key: string; }>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<TextStyleData>(textStyleDefaultData)
  
  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // dispatch(textStyleDataUpdate({name: e.target.value}));
    setMyData(obj => ({
      ...obj,
      name: e.target.value
    }))
  }

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      let nowData = data as TextStyleData;

      setMyData(deepMerge({...textStyleDefaultData}, nowData));
    } else {
      setMyData({
        ...textStyleDefaultData,
        name: data?.name || 'style',
        key: createUuid()
      });
    }
  }, [data])

  const onMyOk = () =>{ 
    onOk(myData)
  }
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        centered
        title={text.chartBtn4}
        width={880}
        maskClosable={false}
      > 
        <div className={style.modalContent}>
          <Form>
            <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
            <Form.Item
              label={text.popupText26}
              required={true}
              rules={[{required: true, message: ''}]}
            >
              <Input 
                className={style.defaultInput}
                value={myData.name}
                onChange={nameChange}
                maxLength={20}
              ></Input>
            </Form.Item>
            <p className={style.subTitle}><span>{ text.popupText5 }</span></p>
            <FontControl
              data={myData}
              setData={setMyData}
              viewFlag={true}
              noTextAlign={true}
              noLineHeight={true}
            ></FontControl>
          </Form>
        </div>
      </Modal>
    </>
  )
}