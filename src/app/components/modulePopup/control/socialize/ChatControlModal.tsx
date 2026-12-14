import style from '../../page.module.scss';
import { Modal, Flex, message, Form, Select } from 'antd';
import type { InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChatControlData, ChatControlModalProps } from '@/types/modalType';
import { ChatControlDefaultData, CreateChatDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import AppInputNumber from '@/app/components/appInputNumber';

export default function ChatControlModal(props: ChatControlModalProps<ChatControlData | {}>) {
  const { chatArr, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState({...ChatControlDefaultData})
  const [selectItem, setSelectItem] = useState({ ...CreateChatDefaultData, tab: { name: '' } });

  const typeOptions = [
    { value: 'chatOn', label: text.socializeText13 },
    { value: 'chatOff', label: text.socializeText14 },
    { value: 'chatClear', label: text.socializeText15 },
  ]
  const effectOptions = [
    { value: 'ActionEffectType.none', label: 'none' },
    { value: 'ActionEffectType.opacity', label: text.popupText145 }
  ];

  useEffect(() => {
    console.log('-----data 变化', data, '----chatArr:', chatArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as ChatControlData;
      const thatItem = chatArr.find((item) => thatData.name === item.tab?.name) || { ...CreateChatDefaultData, tab: { name: '' } };

      setMyData({
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      })
      setSelectItem(thatItem);
    } else {
      setMyData({
        ...ChatControlDefaultData,
        key: createUuid()
      })
      setSelectItem({ ...CreateChatDefaultData, tab: { name: '' } });
    }
  }, [chatArr, data]);

  const myTypeChange = (value: string) => {
    setMyData(prev => ({
      ...prev,
      myType: value
    }))
  }
  const effectChange = (value: string) => {
    setMyData(prev => ({
      ...prev,
      effect: value
    }))
  }

  const durationChange: InputNumberProps['onChange'] = (value) => {
    const myValue: number = value ? +value : 0;

    setMyData(prev => ({
      ...prev,
      duration: myValue
    }))
  }

  const selectObj = useCallback((item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
    setMyData(prev => ({
      ...prev,
      name: item.tab?.name
    }))
  }, []);

  const onMyOk = () => {
    if (!selectItem?.tab?.name) {
      message.error(text.popupText135);
      return false;
    }

    onOk({
      ...myData,
      duration: Math.round(myData.duration * 1000)
    });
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
            <SelectHandleObj arr={chatArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
          </div>
          <div className={`${style.right} flexChild`}>
            <p className={style.subTitle}><span>{text.popupText81}</span></p>
            <Form labelCol={{span: 6}}>
              <Form.Item label={text.popupText81}>
                <Select onChange={myTypeChange} value={myData.myType} options={typeOptions}></Select>
              </Form.Item>
              {
                myData.myType !== 'chatClear'
                && <>
                  <Form.Item label={text.effect}>
                    <Select onChange={effectChange} value={myData.effect} options={effectOptions}></Select>
                  </Form.Item>
                  {
                    myData.effect === 'ActionEffectType.opacity'
                    && <Form.Item label={text.effect}>
                      <AppInputNumber onChange={durationChange} value={myData.duration} max={9999} suffix={text.second} />
                    </Form.Item>
                  }
                </>
              }
            </Form>
          </div>
        </Flex>
      </Modal>
    </>
  );
}