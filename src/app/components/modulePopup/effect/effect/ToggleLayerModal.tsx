'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, Switch, Space, Radio, message, Checkbox } from 'antd';
import type { InputNumberProps, RadioChangeEvent } from 'antd';
import { useContext, useState, useEffect, useRef, useMemo, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ToggleLayerData, ToggleLayerProps } from '@/types/modalType';
import { ToggleLayerDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';

export default function ToggleLayerModal(props: ToggleLayerProps<ToggleLayerData | {}>) {
  const { data, handlecomArr, open, onOk, onCancel ,textStyleOptions ,previewList,parentLayerOptions, } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ToggleLayerData>(ToggleLayerDefaultData);
  const [handleFlag, setHandleFlag] = useState(1);
  const [selectItem, setSelectItem] = useState({
    ...handlecomArr[0]
  });
  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as ToggleLayerData;
      const thatItem = handlecomArr.find((item: { tab: { name: string; }; }) => thatData.target1 === item.tab.name);
      
      setMyData({
        ...thatData,
        duration: thatData.duration ? Number((thatData.duration / 1000).toFixed(3)) : 1
      });
      setSelectItem(thatItem);
    } else {
      // selectObj(handlecomArr[0]);
      setMyData({
        ...ToggleLayerDefaultData, 
        key: createUuid()
      });
    }
  }, [data]);

  const handleFlagChange = (e: RadioChangeEvent) => {
    console.log('radio checked', e.target.value);
    setHandleFlag(e.target.value);
  };
  const selectObj = (item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
    let newObj: any = {};
    if(handleFlag === 1) {
      newObj.target1 = item.tab.name
    } else {
      newObj.target2 = item.tab.name
    }
    setMyData(obj => ({
      ...obj,
      ...newObj
    }))
  }
  const canskipChange = (checked: boolean) => {
    setMyData((obj) => ({...obj, canskip: checked}));
  }
  const durationChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({...obj, duration: myValue}));
  }

  const onMyOk = () => {
    if(!myData.target1 || !myData.target2) {
      message.error(text.popupText170);
      return false;
    }
    onOk({
      ...myData,
      duration: Math.round(myData.duration * 1000)
    });
  }


  const gameSize = useAppSelector(state => state.info.gameSize)
  const previewRef = useRef<HTMLDivElement>(null)
  const previewSize = useSize(previewRef)
  const [hiddenOther,setHiddenOther]=useState(false)
  const previewDom = useMemo(() => {
    const scale = (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0;
    return <div style={{ ...gameSize, position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%,-50%) scale(${scale})` }}>
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} actControl={{ name: [myData?.target1, myData?.target2].filter(item=>!!item), hiddenOther }} />
    </div>
  }, [gameSize, previewSize, myData?.target1, myData?.target2, parentLayerOptions, previewList, textStyleOptions, hiddenOther])


  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText167}
      width={1000}
      maskClosable={false}
    > 
      <Flex className={`${style.modalContent} ${style.chagneLayerContent}`}>
        <div className={style.left}>
          <div className={style.title}>
            <Radio.Group onChange={handleFlagChange} value={handleFlag}>
              <Space direction="vertical">
                <Radio value={1}>
                  <span className='redSpan'>*</span>
                  { text.popupText168 }：
                  <span className='blueSpan'>{ myData.target1 }</span>
                </Radio>
                <Radio value={2}>
                  <span className='redSpan'>*</span>
                  { text.popupText169 }：
                  <span className='blueSpan'>{ myData.target2 }</span>
                </Radio>
              </Space>
            </Radio.Group>
          </div>
          <SelectHandleObj arr={handlecomArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
        </div>
        <div className={style.right}>
          <div className={style1.view} ref={previewRef} style={{ '--viewbg-scale': (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0 } as CSSProperties}>
            {previewDom}
            <div className={style.tips}>{ text.popupText171 }</div>
          </div>
          <Flex align='center' justify='flex-end' className={style.actControlPreview}>
            <Checkbox className={style.myCheckbox} onChange={({target:{checked}})=>{setHiddenOther(checked)}}/>
            { text.message32 }
          </Flex>
          <Flex className={style.formBox}>
            <div className={style.formItem}>
              <span className={style.label}>{ text.popupText172 }</span>
              <Switch checked={myData.canskip} onChange={canskipChange} />
            </div>
            <Flex className={style.formItem}>
              <span className={style.label}>{ text.popupText143 }</span>
              <AppInputNumber value={myData.duration} onChange={durationChange} suffix='s' className={style.defaultInput}></AppInputNumber>
            </Flex>
          </Flex>
        </div>
      </Flex>
    </Modal>
    </>

  )
}