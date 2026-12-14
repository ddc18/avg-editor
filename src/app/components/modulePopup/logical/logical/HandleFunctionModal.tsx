'use client'

import style from '../../page.module.scss';
import { 
  Modal,
  Form,
  Input,
  Flex,
  Button,
  Select,
  Radio,
} from 'antd';
import type { RadioChangeEvent } from 'antd';
import {
  InfoCircleOutlined,
  DeleteOutlined,
  PlusOutlined
} from '@ant-design/icons';
import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { HandleFunctionProps, HandleFunctionData } from '@/types/modalType';
import { HandleFunctionDefaultData } from '@/common/defaultData';
import { checkVarNameAble, createUuid, isNotEmptyObject } from '@/common/index';
import AppInputNumber from '@/app/components/appInputNumber';

export default function HandleFunctionModal(props: HandleFunctionProps<HandleFunctionData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<HandleFunctionData>(HandleFunctionDefaultData);
  const [form] = Form.useForm();
  const options = [
    { value: 1, label: text.numericalValue },
    { value: 2, label: text.chart }
  ]

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as HandleFunctionData;

      setMyData(thatData);
      form.setFieldsValue({myName: thatData.name});
    } else {
      setMyData({
        ...HandleFunctionDefaultData,
        key: createUuid()
      });
    }
  }, [data]);

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData({
      ...myData,
      name: e.target.value
    })
  }
  const handleTypeChange = (e: RadioChangeEvent) => {
    setMyData(obj => ({
      ...obj,
      handleType: e.target.value
    }));
  };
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
        title={text.popupText179}
        centered
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.functionContent}`}>
          <Form 
            initialValues={{ myName: myData.name }} 
            form={form} 
            labelCol={{span: 5}}
          >
            <Form.Item 
              hasFeedback
              label={text.dataBtn25}
              name='myName'
              required={true}
              rules={[
                {required: true, validator(_, value) {
                  if (!value) return Promise.reject(text.versionMsg1)
                  if (!checkVarNameAble(value)) return Promise.reject(text.message17)
                  return Promise.resolve();
                }}
              ]}
            >
              <Input onChange={nameChange} maxLength={10} className={style.defaultInput}></Input>
            </Form.Item>
            <Form.Item label={text.popupText193}>
              <div className={style.handleTypeBox}>
                <Radio.Group onChange={handleTypeChange} value={myData.handleType}>
                  <Radio value={1}>{ text.sync }</Radio>
                  <Radio value={2}>{ text.async }</Radio>
                </Radio.Group>
              </div>
              <p className='greySpan'><InfoCircleOutlined />{ myData.handleType === 1 ? text.popupText194 : text.popupText195 }</p>
            </Form.Item>
            <Form.Item className={style.formItem} label={text.popupText196}>
              <p className='greySpan'><InfoCircleOutlined />{text.popupText119}</p>
              <div className={style.paramsBox}>
                <Flex className={style.th}>
                  <div className={style.thTitle}><i className='redSpan'>*</i>{text.params}</div>
                  <div className={style.thTitle}>{text.dataBtn11}</div>
                </Flex>
                <ul className={style.itemList}>
                  {
                    myData.params.map((item, index) => (
                      <li key={index} className={style.item}>
                        { text.params + (index+1) }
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