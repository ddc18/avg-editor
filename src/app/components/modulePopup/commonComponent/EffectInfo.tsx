import style from './page.module.scss';
import { Form, Select, InputNumber } from 'antd';
import React, { useContext } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { SelectOption } from '../../../../types/modalType';

function EffectInfo({ 
  effectOptions,
  myData,
  handleChange,
  durationChange,
  span
}: {
  effectOptions: SelectOption<string>[];
  myData: { effectType: string; duration: number };
  handleChange: any;
  durationChange: any;
  span?: number
}) {
  const text = useContext(LanguageContext);
  const effectTypeArr = ['ActionEffectType.fadein', 'ActionEffectType.fadeout']
  
  return (
    <>
      <Form className={style.audioInfo} labelCol={{span: span || 6}}>
        <Form.Item label={text.effect}>
          <Select value={myData.effectType} onChange={handleChange} options={effectOptions}></Select>
        </Form.Item>
        {
          effectTypeArr.includes(myData.effectType)
          && <Form.Item label={text.popupText143}>
            <InputNumber value={myData.duration || 1} onChange={durationChange} suffix='s' className={style.durationInput}></InputNumber>
          </Form.Item>
        }
      </Form>
    </>
  )
}

export default React.memo(EffectInfo);