'use client'

import style from '../../page.module.scss';
import { Modal, Form, Radio, Input } from 'antd';
import type { RadioChangeEvent } from 'antd';
import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { AddPartVarData, AddPartVarProps } from '@/types/modalType';
import { AddPartVarDefaultData } from '@/common/defaultData';
import { checkVarNameAble, createUuid, isNotEmptyObject } from '@/common/index';
import AppInputNumber from '@/app/components/appInputNumber';

export default function AddPartVarModal(props: AddPartVarProps<AddPartVarData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<AddPartVarData>(AddPartVarDefaultData);
  const [form] = Form.useForm();
  const flagOptions = [
    { label: text.numericalValue, value: 1 },
    { label: text.chart, value: 2 },
  ];

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      let nowData = data as AddPartVarData;
      setMyData(nowData);
      form.setFieldsValue(nowData);
    } else {
      setMyData({
        ...AddPartVarDefaultData,
        key: createUuid()
      });
    }
  }, [data])

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData(obj => ({
      ...obj,
      name: e.target.value
    }))
  }
  const typeOnChange = ({ target: { value } }: RadioChangeEvent) => {
    setMyData(obj => ({
      ...obj,
      type: value
    }))
  }
  const valueOnChange = (value: any) => {
    console.log('==-----',value)
    setMyData(obj => ({
      ...obj,
      value: myData.type === 1 ? value : value.target.value
    }))
  }
  const onMyOk = async () => {
    try {
      await form.validateFields();
      
      onOk(myData);
    } catch (errorInfo) {
      console.error('Failed:', errorInfo);
    }
    
  }

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.popupText69}
        centered={true}
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.addPartVarContent}`}>
          <Form initialValues={myData} labelCol={{span: 6}} form={form}>
            <Form.Item
              hasFeedback
              label={text.name}
              required={true}
              name='name'
              rules={[
                {required: true, message: ''},
                () => ({
                  validator(_, value) {
                    if (value && checkVarNameAble(value)) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error(text.message17));
                  },
                })
              ]}
            >
              <Input onChange={nameChange} className={style.defaultInput} maxLength={20}></Input>
            </Form.Item>
            <Form.Item 
              label={text.type}
              required={true}
              rules={[{required: true, message: text.message16}]}
            >
              <Radio.Group
                options={flagOptions}
                onChange={typeOnChange}
                value={myData.type}
                optionType="button"
                buttonStyle="solid"
              />
            </Form.Item>
            <Form.Item
              label={text.dataBtn11}
            >
              {
                myData.type === 1
                ? <AppInputNumber precision={undefined} maxLength={10} className={style.defaultInput} value={myData.value} onChange={valueOnChange}></AppInputNumber>
                : <Input maxLength={100} className={style.defaultInput} value={myData.value} onChange={valueOnChange} />
              }
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </>
  )
}