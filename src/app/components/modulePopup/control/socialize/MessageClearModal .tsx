import style from '../../page.module.scss';
import { Modal, Flex, Form } from 'antd';
import React, { useContext, useState, useEffect, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { MessageClearData, MessageClearModalProps } from '@/types/modalType';
import { CreateMessageDefaultData, MessageClearDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';

const MessageClearModal = (props: MessageClearModalProps<MessageClearData>) => {
  const { messageArr, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState({...MessageClearDefaultData});
  const [selectItem, setSelectItem] = useState({ ...CreateMessageDefaultData, tab: { name: '' } });

  useEffect(() => {
    console.log('-----data 变化', data, '----messageArr:', messageArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as MessageClearData;
      const thatItem = messageArr.find((item) => thatData.id === item.tab?.name) || { ...CreateMessageDefaultData, tab: { name: '' } };

      setMyData({
        ...MessageClearDefaultData,
        ...thatData
      })
      setSelectItem(thatItem);
    } else {
      setMyData({
        ...MessageClearDefaultData,
        key: createUuid()
      });
      setSelectItem({ ...CreateMessageDefaultData, tab: { name: '' } });
    }
  }, [data]);

  const selectObj = useCallback((item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
    setMyData(prev => ({
      ...prev,
      name: item.in_node_name,
      id: item.tab?.name
    }))
  }, []);

  const onMyOk = () => {
    if(!selectItem?.tab?.name) return false;
    onOk(myData);
  };

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.musicBtn4}
        width={630}
        maskClosable={false}
      >
        <Flex gap='middle' className={`${style.modalContent} ${style.delAudioContent}`}>
          <div className={style.left}>
            <HandleObjName name={selectItem?.tab?.name}></HandleObjName>
            <SelectHandleObj arr={messageArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
          </div>
          <div className={`${style.right} flexChild`}>
            <p className={style.subTitle}><span>{text.popupText81}</span></p>
            <Form labelCol={{span: 6}}>
              <Form.Item label={text.popupText81}>
                {text.socializeText16}
              </Form.Item>
              <Form.Item label={text.socializeText12}>
                {selectItem?.in_node_name || ''}
              </Form.Item>
              <Form.Item label={text.message + 'ID'}>
                {selectItem.tab?.name || ''}
              </Form.Item>
            </Form>
          </div>
        </Flex>
      </Modal>
    </>
  );
}

export default React.memo(MessageClearModal);