import style from './page.module.scss';
import { Form, message } from 'antd';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { ImgSelectProps } from '../../../../types/modalType';
import { resourceDefaultData } from '@/common/defaultData';
import { formatTime, getResourcebyIds } from '@/common';

function AudioInfo({ id }: { id: string }) {
  const text = useContext(LanguageContext);
  const [resource, setResource] = useState<ImgSelectProps>(resourceDefaultData);
  const durationText = useMemo(() => {
    return formatTime(resource.size);
  }, [resource.size]);
  const initImage = useCallback(async (ids: string) => {
    try {
      let imageRes = await getResourcebyIds([ids])

      if(imageRes[ids]) {
        const data = imageRes[ids];
        const audio = new Audio(data.url);

        // 当音频元数据加载完成后，获取音频时长
        audio.addEventListener('loadedmetadata', () => {
          const duration = +Math.ceil(audio.duration);

          setResource({
            ...data,
            size: duration
          })
        });
      }
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3])
  console.log('-----重复----AudioInfo---')
  useEffect(() => {
    id && initImage(id.replace('$', ''));
  }, [id, initImage]);
  
  return (
    <>
      <Form className={style.audioInfo} labelCol={{span: 6}}>
        <Form.Item label={text.resource}>
          <p className={`${style.name} ellipsis`}>{ resource.name }</p>
        </Form.Item>
        <Form.Item label={text.duration}>
          { durationText }
        </Form.Item>
      </Form>
    </>
  )
}

export default React.memo(AudioInfo);