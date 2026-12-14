import style from '../../page.module.scss';
import { Modal, Flex, message, Form, Radio } from 'antd';
import { RadioChangeEvent } from 'antd';
import { useContext, useState, useEffect, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { HandleAudioData, HandleAudioProps } from '@/types/modalType';
import { audioDefaultData } from '@/common/defaultData';
import { isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import AudioInfo from '../../commonComponent/AudioInfo';
import { createUuid } from '@/common/index';

export default function HandleAudioModal(props: HandleAudioProps<HandleAudioData | {}>) {
  const { audioArr, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState({
    myType: 'audio_pauseAudio',
    key: createUuid(),
  });
  const [selectItem, setSelectItem] = useState({
    ...audioDefaultData,
    name: '',
    label: ''
  });

  useEffect(() => {
    console.log('-----data 变化', data, '----audioArr:', audioArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as HandleAudioData;
      let thatItem;

      if(thatData.name) {
        thatItem = audioArr.find((item: { name: string; }) => thatData.name === item.name);
      } else {
        thatItem = audioArr.find((item: any) => item.myType === 'audio_playBGM');
      }
      
      setMyData(thatData)
      setSelectItem(thatItem);
    } else {
      setMyData({
        myType: 'audio_pauseAudio',
        key: createUuid(),
      })
      setSelectItem({
        ...audioDefaultData,
        name: '',
        label: ''
      });
    }
  }, [data, audioArr]);

  const selectObj = useCallback((item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
  }, []);
  const radioChange = useCallback((e: RadioChangeEvent) => {
    setMyData(obj => ({
      ...obj,
      myType: e.target.value
    }));
  }, []);

  const onMyOk = () => {
    if (!selectItem?.res_id) {
      message.error(text.popupText135);
      return false;
    }

    onOk({
      ...myData,
      name: selectItem.name || '',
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
        title={text.musicBtn6}
        width={630}
        maskClosable={false}
      >
        <Flex gap='middle' className={`${style.modalContent} ${style.delAudioContent}`}>
          <div className={style.left}>
            <HandleObjName name={selectItem?.name || selectItem?.label}></HandleObjName>
            <SelectHandleObj arr={audioArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
          </div>
          <div className={`${style.right} flexChild`}>
            <p className={style.subTitle}><span>{text.popupText9}</span></p>
            <AudioInfo id={selectItem?.res_id} />
            <Form labelCol={{span: 6}}>
              <Form.Item label={text.dataBtn14}>
                <Radio.Group onChange={radioChange} value={myData.myType}>
                  <Radio value={'audio_pauseAudio'}>{ text.musicBtn8 }</Radio>
                  <Radio value={'audio_resumeAudio'}>{ text.musicBtn9 }</Radio>
                </Radio.Group>
              </Form.Item>
            </Form>
          </div>
        </Flex>
      </Modal>
    </>
  );
}