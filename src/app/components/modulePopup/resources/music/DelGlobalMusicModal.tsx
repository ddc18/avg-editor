'use client'

import style from '../../page.module.scss';
import { Modal } from 'antd';
import type { InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { DelGlobalMusicData, DelGlobalMusicProps } from '@/types/modalType';
import { delGlobalMusicDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common';
import EffectInfo from '../../commonComponent/EffectInfo';

export default function DelGlobalMusicModal(props: DelGlobalMusicProps<DelGlobalMusicData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState(delGlobalMusicDefaultData);
  const effectOptions = useMemo(() => [
    { value: 'ActionEffectType.none', label: text.popupText200 },
    { value: 'ActionEffectType.fadeout', label: text.popupText3 }
  ], [text]);

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as DelGlobalMusicData;
      
      setMyData({
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      });
    } else {
      setMyData({
        ...delGlobalMusicDefaultData,
        key: createUuid()
      });
    }
  }, [data]);
  
  const handleChange = (value: string) => {
    setMyData(obj => ({
      ...obj,
      effectType: value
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
      onCancel={onCancel}
      title={text.popupText8}
      centered
      width={400}
      maskClosable={false}
    > 
      <div className={`${style.modalContent}`}>
        <EffectInfo handleChange={handleChange} myData={myData} effectOptions={effectOptions} durationChange={durationChange}/>
      </div>
    </Modal>
    </>

  )
}