'use client'

import style from '../../page.module.scss';
import { Modal, Select, Form, Button, InputNumber, message } from 'antd';
import type { InputNumberProps } from 'antd';
import { useState, useContext, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { InsertPlotData, InsertPlotProps } from '@/types/modalType';
import { isNotEmptyObject, findPath, createUuid } from '@/common/index';
import { InsertPlotDefaultData, JumpPlotDefaultData } from '@/common/defaultData';
import PlotTreeModal from '../../commonModal/PlotTreeModal';
import type { RootState } from "@/lib/store";
import { useAppSelector } from "@/lib/hooks";

export default function InsertPlotModal(props: InsertPlotProps<InsertPlotData | {myType: string, to_resId: string; }>) {
  const { data, open, onOk, onCancel } = props;
  const [myData, setMyData] = useState(InsertPlotDefaultData);
  const [myPlotPath, setMyPlotPath] = useState('');
  const [isModalPlotTreeFlag, setIsModalPlotTreeFlag] = useState(false);
  const plotTreeListStr = useAppSelector((state:RootState) => state.home.plotTreeList);
  const text = useContext(LanguageContext);
  const options = [
    { value: 'ActionEffectType.none', label: text.popupText2 },
    { value: 'ActionEffectType.opacity', label: text.popupText145 }
  ];

  const plotTreeList = useMemo(() => {
    return JSON.parse(plotTreeListStr)
  }, [plotTreeListStr])

  useEffect(() => {
    if(data && isNotEmptyObject(data) && data.to_resId) {
      const thatData = data as InsertPlotData;

      setMyData({
        ...thatData,
        duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1
      });
      const id = thatData.to_resId.replace('$', '');
      let path = findPath(plotTreeList, id);
      
      if(path){
        path.shift();
        setMyPlotPath(path.join('->'));
      }
    } else {
      setMyData(data.myType === 'as_display' ? {...InsertPlotDefaultData, key: createUuid()} : {...JumpPlotDefaultData, key: createUuid()});
      setMyPlotPath('');
    }
  }, [data])

  const handleChange = (value: string) => {
    setMyData({
      ...myData,
      effectType: value
    })
  }
  const durationChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      duration: myValue
    }))
  }

  const showPlotTreeModal = () => {
    setIsModalPlotTreeFlag(true);
  }
  const handlePlotTreeOk = (data: any) => {
    let path = findPath(plotTreeList, data.selectedKey);

    path.shift();
    console.log('----path', path);
    setMyPlotPath(path.join('->'));
    setMyData(obj => ({
      ...obj,
      to_resId: `$${data.selectedKey}`
    }))
    setIsModalPlotTreeFlag(false);
  }
  const handlePlotTreeCancel = () => {
    setIsModalPlotTreeFlag(false);
  }
  const onMyOk = () => {
    if(myData.to_resId === '') {
      message.error(text.message25)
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
        title={myData.myType === 'as_display' ? text.popupText136 : text.popupText146}
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.insertPlotContent}`}>
          <Form >
            <p className={style.subTitle}><span>{text.popupText138}</span></p>
            <Form.Item
              required={true}
              label={data.myType === 'as_display' ? text.popupText136 : text.popupText137}
            >
              <Button onClick={showPlotTreeModal} className={style.myBtn}>{ myData.to_resId ? myPlotPath : text.popupText140 }</Button>
            </Form.Item>
            <p className={style.subTitle}><span>{text.popupText139}</span></p>
            <Form.Item label={text.popupText139}>
              <Select 
                className={style.defaultSelect}
                value={myData.effectType}
                onChange={handleChange}
                options={options}
              >
              </Select>
            </Form.Item>
            {
              myData.effectType !== 'ActionEffectType.none'
              && <Form.Item label={text.popupText143}>
                <InputNumber 
                  className={style.defaultSelect}
                  value={myData.duration}
                  onChange={durationChange}
                  suffix='s'
                >
                </InputNumber>
              </Form.Item>
            }
          </Form>
        </div>
    </Modal>

    {isModalPlotTreeFlag && <PlotTreeModal plotTreeList={plotTreeList} open={isModalPlotTreeFlag} onOk={handlePlotTreeOk} onCancel={handlePlotTreeCancel} />}
    </>
  )
}