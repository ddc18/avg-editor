'use client'

import style from '../../page.module.scss';
import { Modal, Form, Select, message } from 'antd';
import { useContext, useState, useEffect, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { LogicalLockData, GameModalProps } from '@/types/modalType';
import { LogicalLockDefaultData } from '@/common/defaultData';
import { isNotEmptyObject, getURLParams, createUuid } from '@/common';
// import type { RootState } from "@/lib/store";
import { request } from '@/common/request/index';
// import { useAppDispatch } from "@/lib/hooks";
// import { updateGoodsList } from "@/lib/features/home/homeSlice";

const gameId = getURLParams().game_id;

export default function RestartGameModal(props: GameModalProps<LogicalLockData | {}>) {
  const { data, open, onOk, onCancel } = props;
  // const goodsListStr = useAppSelector((state:RootState) => state.home.goodsList);
  const [myData, setMyData] = useState(LogicalLockDefaultData);
  const [goodsList, setGoodsList] = useState();
  const [form] = Form.useForm();
  const text = useContext(LanguageContext);
  // const dispatch = useAppDispatch();

  const getList = useCallback(async() => {
    try {
      const res = await request({
        url: "/commodity/queryList",
        method: 'get',
        params: {
          gameId,
          type: 0
        }
      })

      // dispatch(updateGoodsList(res.data));
      return res.data;
    } catch (error) {
      message.error(text.message3)
    }
  }, [text.message3]);

  const init = useCallback(async () => {
    let list = [];
    const listStr = await getList();

    list = listStr ? JSON.parse(listStr) : [];
    console.log('----init.goodslist', list);
    const options = list.filter((item: { type: number; }) => item.type === 1).map((item: { id: string; name: string; }) => {
      return {
        value: item.id,
        label: item.name
      }
    })

    setGoodsList(options);
  }, [getList])

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as LogicalLockData;

      setMyData(thatData);
      form.setFieldsValue(thatData);
    } else {
      setMyData({
        ...LogicalLockDefaultData,
        key: createUuid()
      });
    }
    init()
  }, [data, form, init]);

  const onChange = (value: string) => {
    setMyData(obj => ({
      ...obj, 
      name: value,
      productId: value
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
      centered
      onCancel={onCancel}
      title={text.popupText150}
      width={400}
      maskClosable={false}
    > 
      <div className={style.modalContent}>
        <Form initialValues={myData} form={form} labelCol={{span: 6}}>
          <Form.Item
            label={text.popupText154}
            required={true}
            name='productId'
            validateTrigger='onBlur'
            rules={[
              {required: true, message: text.message13},
            ]}
          >
            <Select
              value={myData.productId}
              onChange={onChange}
              options={goodsList}
            >
            </Select>
          </Form.Item>
        </Form>
      </div>
    </Modal>
    </>

  )
}