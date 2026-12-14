'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Checkbox } from 'antd';
import type { InputNumberProps } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeLayerData, ChangeLayerProps } from '@/types/modalType';
import { ChangeLayerDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import AppInputNumber from '@/app/components/appInputNumber';

export default function ChangeLayerModal(props: ChangeLayerProps<ChangeLayerData | {}> & {textStyleOptions:any[];parentLayerOptions:any[];previewList:any[]}) {
  const { data, handlecomArr, open, onOk, onCancel,textStyleOptions ,previewList,parentLayerOptions, } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ChangeLayerData>(ChangeLayerDefaultData);
  const [selectItem, setSelectItem] = useState({
    ...handlecomArr[0]
  });

  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if(data && isNotEmptyObject(data)) {
      const thatData = data as ChangeLayerData;
      const thatItem = handlecomArr.find((item: { tab: { name: string; }; }) => thatData.target_name === item.tab.name);
      
      setMyData(thatData);
      setSelectItem(thatItem);
    } else {
      handlecomArr.length > 0 && selectObj(handlecomArr[0], 'init');
    }
  }, [data]);

  const indexToChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({...obj, indexTo: myValue}));
  }
  const selectObj = (item: any, flag?: string) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
    setMyData(obj => ({
      ...obj,
      key: flag === 'init' ? createUuid() : obj.key,
      target_name: item.tab?.name || item?.name,
      indexTo: item.node.index,
    }))
  }

  const onMyOk = () => {
    if(!myData.target_name) {
      message.error(text.message29)
      return false;
    }
    onOk(myData);
  }

  const gameSize = useAppSelector(state => state.info.gameSize)
  const previewRef = useRef<HTMLDivElement>(null)
  const previewSize = useSize(previewRef)
  const [hiddenOther,setHiddenOther]=useState(false)
  const previewDom = useMemo(() => {
    const scale = (gameSize && previewSize)?getScale(gameSize,previewSize) : 0 ;
    return <div style={{...gameSize, position:'absolute', top:'50%',left:'50%',transform:`translate(-50%,-50%) scale(${scale})`}}>
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} actControl={{name: [myData?.target_name], hiddenOther}}/>
    </div>
  }, [gameSize, previewSize,myData?.target_name, parentLayerOptions, previewList, textStyleOptions,hiddenOther])
  
  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText164}
      width={1000}
      maskClosable={false}
    > 
      <Flex className={`${style.modalContent} ${style.chagneLayerContent}`}>
        <div className={style.left}>
          <HandleObjName name={selectItem?.tab?.name}></HandleObjName>
          <SelectHandleObj arr={handlecomArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
        </div>
        <div className={style.right}>
          <div className={style1.view} ref={previewRef} style={{ '--viewbg-scale': (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0 } as CSSProperties}>
            {previewDom}
          </div>
          <Flex align='center' justify='flex-end' className={style.actControlPreview}>
            <Checkbox className={style.myCheckbox} onChange={({target:{checked}})=>{setHiddenOther(checked)}}/>
            { text.message32 }
          </Flex>
          <Flex className={style.formBox}>
            <div className={style.formItem}>
              <span className={style.label}>{ text.popupText28 }</span>
              <span>{ selectItem?.in_node_name || 'window' }</span>
            </div>
            <Flex className={style.formItem}>
              <span className={style.label}>{ text.popupText27 }</span>
              <AppInputNumber value={myData.indexTo} onChange={indexToChange} className={style.defaultInput}></AppInputNumber>
            </Flex>
          </Flex>
        </div>
      </Flex>
    </Modal>
    </>

  )
}