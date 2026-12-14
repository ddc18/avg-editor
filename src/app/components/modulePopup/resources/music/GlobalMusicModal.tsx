'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Slider, Button, message } from 'antd';
import type { InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { GlobalMusicData, GlobalMusicProps, ImgSelectProps } from '@/types/modalType';
import { resourceDefaultData, globalMusicDefaultData } from '@/common/defaultData';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import EffectInfo from '../../commonComponent/EffectInfo';
import { isNotEmptyObject, formatTime, createUuid, getResourcebyIds } from '@/common';
import AppInputNumber from '@/app/components/appInputNumber';


export default function GlobalMusicModal(props: GlobalMusicProps<GlobalMusicData | {}>) {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState(globalMusicDefaultData)
  const [myResourceItem, setMyResourceItem] = useState(resourceDefaultData);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);

  const effectOptions = useMemo(() => [
    { value: 'ActionEffectType.none', label: text.popupText198 },
    { value: 'ActionEffectType.fadein', label: text.popupText199 },
  ], [text]);
  const durationText = useMemo(() => {
    return formatTime(myResourceItem.size);
  }, [myResourceItem.size]);
  const initImage = useCallback(async (ids: string[]) => {
    try {
      let imageRes = await getResourcebyIds(ids)
      imageRes[ids[0]] && setAudio(imageRes[ids[0]])
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3])

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as GlobalMusicData;
      
      initImage([thatData?.res_id?.replace('$', '')]);
      setMyData({
        ...globalMusicDefaultData,
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      });
    } else {
      setMyData({
        ...globalMusicDefaultData,
        key: createUuid()
      });
    }
  }, [data]);

  const setAudio = (data: ImgSelectProps) => {
    const audio = new Audio(data.url);

    // 当音频元数据加载完成后，获取音频时长
    audio.addEventListener('loadedmetadata', () => {
      const duration = +Math.ceil(audio.duration);

      setMyResourceItem({
        ...data,
        size: duration
      })
    });
  }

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
  const effectChange = (value: string) => {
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

  // 选择素材弹窗操作
  const showUITemplateModal = () => {
    setIsModalUITemplateFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplateFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplateFlag(false);
  };
  const selectImg = (data: ImgSelectProps) => {
    console.log('----data', data);
    setIsModalUITemplateFlag(false);
    setMyData(obj => ({
      ...obj,
      res_id: `$${data.id}`
    }))
    setAudio(data);
  }
  const onMyOk = () => {
    if(myData.res_id === '') {
      message.error(text.popupText135)
      return false;
    }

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
      centered
      onCancel={onCancel}
      title={text.musicBtn1}
      width={400}
      maskClosable={false}
    > 
      <div className={`${style.modalContent} ${style.globalMusicContent}`}>
        <Form labelCol={{span: 5}}>
          <Form.Item label={text.musicBtn3} required={true}>
            <Flex>
              <Button onClick={showUITemplateModal}>{ text.UIDemoBtn4 }</Button>
              <p className={`ellipsis ${style.resourceName}`}>{ myResourceItem.name }</p>
            </Flex>
          </Form.Item>
          <Form.Item label={text.duration}>
            { durationText }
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
        </Form>
        <EffectInfo span={5} handleChange={effectChange} myData={myData} effectOptions={effectOptions} durationChange={durationChange} />
      </div>

      {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={5} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
    </Modal>
    </>

  )
}