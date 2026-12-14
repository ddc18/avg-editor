'use client'

import style from '../../page.module.scss';
import { 
  Modal,
  Form,
  Input,
  Flex,
  Button,
  Select,
  message,
} from 'antd';
import {
  InfoCircleOutlined,
  DeleteOutlined,
  PlusOutlined
} from '@ant-design/icons';
import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { FunctionProps, FunctionData } from '@/types/modalType';
import { FunctionDefaultData } from '@/common/defaultData';
import { checkVarNameAble, createUuid, isNotEmptyObject } from '@/common/index';
import AppInputNumber from '@/app/components/appInputNumber';

export default function FunctionModal(props: FunctionProps<FunctionData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<FunctionData>(FunctionDefaultData);
  const [inputIndex, setInputIndex] = useState(-1);
  const [errorTipText, setErrorTipText] = useState(text.message20);
  const [form] = Form.useForm();
  const options = [
    { value: 1, label: text.numericalValue },
    { value: 2, label: text.chart }
  ]

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as FunctionData;

      setMyData(nowData);
      form.setFieldsValue({myName: nowData.name});
    } else {
      setMyData({
        ...FunctionDefaultData,
        key: createUuid()
      });
    }
  }, [data]);

  const validateParamKey = (value: string) => {
    const regex = /^(?!\d)[\w\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af\u0e00-\u0e7f]+$/;

    if (value && !regex.test(value)) {
      return false;
    }
    return true;
  }

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log(e);
    setMyData({
      ...myData,
      name: e.target.value
    })
  }
  const paramKeyChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const newList = [...myData.params].map((item, itemIndex) => {
      if(itemIndex === index) {
        item.key = e.target.value;
      }
      return item;
    })
    setMyData({
      ...myData,
      params: newList
    })
  }
  const paramValueChange = (e: any, index: number) => {
    const myValue = myData.params[index].type === 1 ? e : e.target.value
    const newList = [...myData.params].map((item, itemIndex) => {
      if(itemIndex === index) {
        item.value = myValue;
      }
      return item;
    })
    setMyData({
      ...myData,
      params: newList
    })
  }
  const paramTypeChange = (value: number, index: number) => {
    const newList = [...myData.params].map((item, itemIndex) => {
      if(itemIndex === index) {
        item.type = value;
      }
      return item;
    })
    setMyData({
      ...myData,
      params: newList
    })
  }
  const paramKeyBlur = (e: React.FocusEvent<HTMLInputElement>, index: number) => {
    const value = e.target.value;
    
    if(!validateParamKey(value)) {
      setInputIndex(index);
      message.error(text.message20);
      return;
    } else {
      setInputIndex(-1);
    }
  }
  const addFunParam = () => {
    setMyData(obj => ({
      ...obj,
      params: [
        ...obj.params,
        {
          value: '',
          key: '',
          type: 1,
        }
      ]
    }))
  }
  const deleteFunParam = (index: number) => {
    const newList = [...myData.params];

    newList.splice(index, 1);
    setMyData(obj => ({
      ...obj,
      params: newList
    }))
  }
  const onMyOk = async () =>{ 
    try {
      const res = await form.validateFields();
      console.log('-----res', res)
    } catch (errorInfo) {
      console.error('Failed:', errorInfo);
      return;
    }
    // 检查参数
    if(myData.params.length > 0) {
      for(let i = 0, len = myData.params.length; i < len; i++) {
        const item = myData.params[i];
        console.log('---item', item);
        if(!item.key) {
          setInputIndex(i);
          setErrorTipText(text.message22);
          message.error(text.message22);
          return;
        } else {
          setInputIndex(-1);
        }
        if(!validateParamKey(item.key)) {
          setInputIndex(i);
          setErrorTipText(text.message20);
          message.error(text.message20);
          return;
        } else {
          setInputIndex(-1);
        }
      }
      const keyNameArr = myData.params.map(item => item.key);

      if(keyNameArr.length !== new Set(keyNameArr).size) {
        setInputIndex(-2);
        setErrorTipText(text.message21);
        message.error(text.message21)
        return;
      }
    }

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
        title={text.dataBtn24}
        centered
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.functionContent}`}>
          <Form initialValues={{
            myName: myData.name }} form={form} labelCol={{span: 4}}>
            <Form.Item 
              hasFeedback
              label={text.dataBtn25}
              name='myName'
              required={true}
              rules={[
                {required: true, validator(_, value) {
                  if (!value) return Promise.reject(text.versionMsg1)
                  if (!checkVarNameAble(value)) return Promise.reject(text.message17)
                  return Promise.resolve()
                }},
              ]}
            >
              <Input value={myData.name} onChange={nameChange} maxLength={20} className={style.defaultInput}></Input>
            </Form.Item>
            <Form.Item className={style.formItem} label={text.params}>
              <p className='greySpan'><InfoCircleOutlined />{text.popupText119}</p>
              <div className={style.paramsBox}>
                <Flex className={style.th}>
                  <div className={style.thTitle}><i className='redSpan'>*</i>{text.params}</div>
                  <div className={style.thTitle}>{text.dataBtn11}</div>
                </Flex>
                <div className={`${style.errorTip} ${inputIndex !== -1 && myData.params.length > 0 ? style.errorTipShow : ''}`}>{errorTipText}</div>
                <ul className={style.itemList}>
                  {
                    myData.params.map((item, index) => (
                      <li key={index} className={style.item}>
                        <Input 
                          value={item.key}
                          onChange={(e) => {paramKeyChange(e, index)}}
                          maxLength={10}
                          onBlur={(e) => {paramKeyBlur(e, index)}} 
                          className={`${style.smallInput} ${inputIndex === index ? style.errorInput : ''}`}
                        >
                        </Input>
                        <span className={style.operator}>=</span>
                        <Select 
                          value={item.type}
                          onChange={(e) => {paramTypeChange(e, index)}}
                          className={style.smallSelect}
                          options={options}>
                        </Select>
                        {
                          item.type === 1 
                          ? <AppInputNumber
                            precision={undefined}
                            value={item.value}
                            onChange={(e) => {paramValueChange(e, index)}}
                            maxLength={10}
                            className={style.smallInput}
                          ></AppInputNumber>
                          : <Input 
                            value={item.value}
                            onChange={(e) => {paramValueChange(e, index)}}
                            maxLength={10}
                            className={style.smallInput}
                          ></Input>
                        }
                        <DeleteOutlined onClick={() => {deleteFunParam(index)}} className={style.deleteIcon} />
                      </li>
                    ))
                  }
                </ul>
                <Button onClick={addFunParam} icon={<PlusOutlined />}>{text.popupText120}</Button>
              </div>
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </>
  )
}