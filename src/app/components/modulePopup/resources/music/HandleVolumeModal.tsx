import style from '../../page.module.scss';
import { Modal, Flex, message, Radio, Form, Slider } from 'antd';
import type { RadioChangeEvent, InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { HandleVolumeProps, AudioData, HandleVolumeData } from '@/types/modalType';
import { audioDefaultData, handleVolumeDefaultData } from '@/common/defaultData';
import { isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import AudioInfo from '../../commonComponent/AudioInfo';
import { createUuid } from '@/common/index';
import AppInputNumber from '@/app/components/appInputNumber';

export default function HandleVolumeModal(props: HandleVolumeProps<HandleVolumeData | {}>) {
  const { audioArr, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState({
    myType: 'audio_volumeTo',
    key: createUuid(),
    volume: 80,
    duration: 1
  });
  const [radioType, setRadioType] = useState(1);
  const [selectItem, setSelectItem] = useState<AudioData>({
    ...audioDefaultData,
    name: ''
  });

  const myAudioArr = useMemo(() => {
    return audioArr.filter((item: { myType: string; }) => item.myType !== 'audio_playBGM')
  }, [])

  useEffect(() => {
    console.log('-----data 变化', data, '----myAudioArr:', myAudioArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as HandleVolumeData;

      if(thatData.name) {
        // 有名称 音频
        const thatItem = myAudioArr.find((item: { name: string; }) => thatData.name === item.name);

        setSelectItem(thatItem);
        setRadioType(1);
      } else {
        setSelectItem({
          ...audioDefaultData,
          name: ''
        });
        setRadioType(2);
      }
      setMyData({
        ...handleVolumeDefaultData,
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      });
    } else {
      setMyData({
        myType: 'audio_volumeTo',
        key: createUuid(),
        volume: 80,
        duration: 1
      })
      setSelectItem({
        ...audioDefaultData,
        name: ''
      });
    }
  }, [data, myAudioArr]);

  const radioChange = useCallback((e: RadioChangeEvent) => {
    setSelectItem({
      ...audioDefaultData,
      name: ''
    });
    setRadioType(e.target.value);
  }, []);
  const selectObj = useCallback((item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
  }, []);
  const volumeChange = (value: number) => {
    setMyData(obj => ({
      ...obj, 
      volume: value
    }))
  }
  const volumeInputChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      volume: myValue
    }))
  }
  const durationChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      duration: myValue
    }))
  }

  const onMyOk = () => {
    if (radioType === 1 && !selectItem?.res_id) {
      message.error(text.popupText135);
      return false;
    }

    onOk({
      ...myData,
      radioType,
      name: selectItem.name,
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
        title={text.musicBtn5}
        width={630}
        maskClosable={false}
      >
        <Flex gap='middle' className={`${style.modalContent} ${style.handleVolumeContent}`}>
          <div className={style.left}>
            <HandleObjName name={selectItem?.name}></HandleObjName>
            <div className={style.radioBox}>
              <Radio.Group onChange={radioChange} value={radioType}>
                <Radio value={1}>{ text.musicBtn3 }</Radio>
                <Radio value={2}>{ text.musicBtn1 }</Radio>
              </Radio.Group>
            </div>
            {
              radioType === 1
              && <SelectHandleObj arr={myAudioArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
            }
          </div>
          <div className={`${style.right} flexChild`}>
            <p className={style.subTitle}><span>{text.popupText9}</span></p>
            { radioType === 1 && <AudioInfo id={selectItem?.res_id} />}
            <Form labelCol={{span: 6}}>
              <Form.Item label={text.dataBtn14}>
                { text.popupText202 }
              </Form.Item>
              <Form.Item label={text.volume}>  
                <Flex gap='middle'>
                  <Slider
                    value={myData.volume}
                    onChange={volumeChange}
                    min={0}
                    max={100}
                    className={`flexChild`}
                  />
                  <AppInputNumber value={myData.volume} onChange={volumeInputChange} className={`flexChild`} min={0} max={100}></AppInputNumber>
                </Flex>
              </Form.Item>
              <Form.Item label={text.popupText143}>
                <AppInputNumber value={myData.duration || 1} onChange={durationChange} suffix='s' className={style.durationInput}></AppInputNumber>
              </Form.Item>
            </Form>
          </div>
        </Flex>
      </Modal>
    </>
  );
}