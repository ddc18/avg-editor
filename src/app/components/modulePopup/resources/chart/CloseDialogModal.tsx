'use client'

import style from '../../page.module.scss';
import { Modal, Select, Form, InputNumber } from 'antd';
import type { InputNumberProps } from 'antd';
import { useState, useContext, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { FunctionProps, CloseDialogData } from '@/types/modalType';
import { createUuid, isNotEmptyObject } from '@/common/index';
import { CloseDialogDefaultData } from '@/common/defaultData';

export default function CloseDialogModal(props: FunctionProps<CloseDialogData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const [myData, setMyData] = useState(CloseDialogDefaultData);
  const text = useContext(LanguageContext);
  const options = [
    { value: 'ActionEffectType.none', label: text.popupText2 },
    { value: 'ActionEffectType.opacity', label: text.popupText3 }
  ];

  useEffect(() => {
    if(data && isNotEmptyObject(data)) {
      const thatData = data as CloseDialogData;

      setMyData({
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      })
    } else {
      setMyData({
        ...CloseDialogDefaultData,
        key: createUuid()
      })
    }
  }, [data])
  
  const handleChange = (value: string) => {
    setMyData({
      ...myData,
      effectType: value
    })
  }
  const durationChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      duration: myValue
    }))
  }

  const onMyOk = () => {
    onOk({
      ...myData,
      duration: Math.round(myData.duration * 1000)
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
      title={text.chartBtn2}
      width={400}
      maskClosable={false}
    > 
      <div className={style.modalContent}>
        <Form labelCol={{span: 6}}>
          <Form.Item label={text.popupText1}>
            <Select 
              className={style.defaultSelect}
              value={myData.effectType}
              onChange={handleChange}
              options={options}
            ></Select>
          </Form.Item>
          {
            myData.effectType !== 'ActionEffectType.none'
            && <Form.Item label={text.popupText143}>
              <InputNumber 
                className={style.defaultSelect}
                value={myData.duration}
                onChange={durationChange}
                suffix='s'
              >
              </InputNumber>
            </Form.Item>
          }
        </Form>
        
      </div>
    </Modal>
    </>

  )
}