import style from '../../page.module.scss';
import { Modal, Flex, message } from 'antd';
import type { InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { DelAudioData, DelAudioProps, AudioData } from '@/types/modalType';
import { delAudioDefaultData, audioDefaultData } from '@/common/defaultData';
import { isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import AudioInfo from '../../commonComponent/AudioInfo';
import EffectInfo from '../../commonComponent/EffectInfo';
import { createUuid } from '@/common/index';

export default function DelAudioModal(props: DelAudioProps<DelAudioData | {}>) {
  const { audioArr, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState({
    myType: 'audio_stopAudio',
    key: createUuid(),
  })
  const [effectType, setEffectType] = useState('');
  const [duration, setDuration] = useState(1);
  const [selectItem, setSelectItem] = useState<AudioData>({
    ...audioDefaultData,
    name: ''
  });

  const effectOptions = useMemo(() => [
    { value: 'ActionEffectType.none', label: text.popupText200 },
    { value: 'ActionEffectType.fadeout', label: text.popupText3 }
  ], [text]);

  useEffect(() => {
    console.log('-----data 变化', data, '----audioArr:', audioArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as DelAudioData;
      let thatItem;

      if(thatData.name) {
        thatItem = audioArr.find((item: { name: string; }) => thatData.name === item.name);

      } else {
        thatItem = audioArr.find((item: any) => item.myType === 'audio_playBGM');
      }
      setEffectType(thatData.effectType || '');
      setMyData(obj => ({ ...obj, key: thatData.key }))
      setDuration(thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1);
      setSelectItem(thatItem);
    } else {
      setMyData({
        myType: 'audio_stopAudio',
        key: createUuid(),
      })
      setEffectType(delAudioDefaultData.effectType);
      setDuration(delAudioDefaultData.duration);
      setSelectItem({
        ...audioDefaultData,
        name: ''
      });
    }
  }, [data, audioArr]);

  const handleChange = useCallback((value: string) => {
    setEffectType(value);
  }, []);

  const durationChange: InputNumberProps['onChange'] = useCallback((value: string | number | null) => {
    const myValue = value ? +value : 0;
    setDuration(myValue);
  }, []);

  const selectObj = useCallback((item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
  }, []);

  const onMyOk = () => {
    if (!selectItem?.res_id) {
      message.error(text.popupText135);
      return false;
    }

    onOk({
      ...myData,
      name: selectItem.name,
      effectType,
      duration: Math.round(duration * 1000)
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
            <HandleObjName name={selectItem?.name}></HandleObjName>
            <SelectHandleObj arr={audioArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
          </div>
          <div className={`${style.right} flexChild`}>
            <p className={style.subTitle}><span>{text.popupText9}</span></p>
            <AudioInfo id={selectItem?.res_id} />
            <p className={style.subTitle}><span>{text.popupText10}</span></p>
            <EffectInfo handleChange={handleChange} myData={{ effectType, duration }} effectOptions={effectOptions} durationChange={durationChange} />
          </div>
        </Flex>
      </Modal>
    </>
  );
}