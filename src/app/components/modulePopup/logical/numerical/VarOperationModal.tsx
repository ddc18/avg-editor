'use client'

import style from '../../page.module.scss';
import { 
  Modal,
  Flex,
  Select,
  Button,
  message,
  Popover
  } from 'antd';
import { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { VarOperationProps, VarOperationData } from '@/types/modalType';
import { VarOperationDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common/index';
import SelectVarModal from '../../commonModal/SelectVarModal';
import SelectArrModal from '../../commonModal/SelectArrModal';
import AppInputNumber from '@/app/components/appInputNumber';
import _ from 'lodash';

export default function VarOperation(props: VarOperationProps<VarOperationData | {}>) {
  const { partVarOptions, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<VarOperationData>(VarOperationDefaultData);
  const [selectIndex, setSelectIndex] = useState(0);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const typeOptions = [
    { value: 1, label: text.dataBtn1},
    { value: 2, label: text.dataBtn2},
    { value: 3, label: text.popupText79},
  ];
  const opreationOptions = [
    { value: '', label: text.not},
    { value: '+', label: '+'},
    { value: '-', label: '-'},
    { value: '*', label: '*'},
    { value: '/', label: '/'},
    { value: '%', label: '%'},
  ]

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as VarOperationData;

      setMyData(_.cloneDeep(nowData));
    } else {
      setMyData({
        ...VarOperationDefaultData,
        key: createUuid(),
        data: [{
          type: 1,
          typeKey: '',
          operation: '=',
          typeGroup: '',
          // valueType: 1,
          varTypeName: '1'
        },
        {
          type: 3,
          typeKey: '',
          operation: '',
          typeGroup: '',
          // valueType: 1,
          varTypeName: '1'
        },]
      });
    }
  }, [data])

  const typeChange = (value: number, index: number) => {
    const newList = myData.data.map((item, mapIndex) => (index === mapIndex ? { ...item, type: value, typeKey: '' } : { ...item }))
    setMyData({
      ...myData,
      data: newList
    })
  }
  const valueChange = (value: string | number | null, index: number) => {
    const myValue = value ? +value : 0;
    const newList = myData.data.map((item, mapIndex) => {
      if(index === mapIndex) item.typeKey = myValue
      
      return item;
    })

    setMyData({
      ...myData,
      data: newList
    })
  }
  const operationChange = (value: string, index: number) => {
    const newList = myData.data.map((item, mapIndex) => {
      if(index === mapIndex) item.operation = value
      
      return item;
    })
  
    if(value) {
      if(newList.length - 1 <= index)
      newList.push({
        type: 3,
        typeKey: '',
        operation: '',
        typeGroup: '',
        // valueType: 1,
        varTypeName: '1'
      });
    } else {
      newList.splice(index + 1);
    }
    setMyData({
      ...myData,
      data: newList
    })
  }

  const showSelect = (index: number) => {
    setSelectIndex(index);
    if(myData.data[index].type === 1) {
      showSelectVar()
    } else {
      showSelectArr()
    }
  }
  const showSelectVar = () => {
    setIsModalSelectVarFlag(true);
  }
  const handleSelectVarOk = () => {
    setIsModalSelectVarFlag(false);
  }
  const handleSelectVarCancel = () => {
    setIsModalSelectVarFlag(false);
  }
  const showSelectArr = () => {
    setIsModalSelectArrFlag(true);
  }
  const handleSelectArrOk = () => {
    setIsModalSelectArrFlag(false);
  }
  const handleSelectArrCancel = () => {
    setIsModalSelectArrFlag(false);
  }
  const selectVarItem = (params: {varTypeName: any;valueType: number, typeGroup: string, typeKey: string}) => {
    console.log('-------selectVarItem', params);

    const newList = myData.data.map((item, index) => {
      if(index === selectIndex) {
        item = {
          ...item,
          typeGroup: params.typeGroup,
          typeKey: params.typeKey,
          varTypeName: params.varTypeName
        }
      }
      return item;
    })
    setMyData({
      ...myData,
      data: newList
    })
    // setMyData(newInputData)
    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);
    
    const newList = myData.data.map((item, index) => {
      if(index === selectIndex) {
        item = {
          ...item,
          typeGroup: params.typeGroup,
          typeKey: params.typeKey,
          varTypeName: params.varTypeName
        }
      }
      return item;
    })
    setMyData({
      ...myData,
      data: newList
    })
    setIsModalSelectArrFlag(false);
  }

  const onMyOk = () =>{ 
    let msg = '';
    for(let i = 0, len = myData.data.length; i < len; i++) {
      let item = myData.data[i];

      if(item.typeKey === '') {
        msg = text.message19
        break;
      }
    }
    if(msg) {
      message.error(msg);
      return false;
    }
    onOk(myData)
  }
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.popupText78}
        centered
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.varOperationContent}`}>
          <ul>
            { myData.data.map((item, index) => (
              <li key={index} className={style.item}>
                <Flex justify='center'>
                  <Select
                    className={style.valueTypeSelect}
                    options={index === 0 ? typeOptions.filter(childItem=>childItem.value !== 3) : typeOptions}
                    value={item.type}
                    onChange={(e) => {typeChange(e, index)}}
                  ></Select>
                  { 
                    item.type !== 3 
                    ? <>
                      <Popover content={item.typeKey || ''} trigger="hover">
                        <Button onClick={() => {showSelect(index)}} className={style.valueText}>{ item.typeKey!=='' ? item.typeKey : (<span className={style.placeholderBtn}>{text.popupText62}</span>) }</Button>
                      </Popover>
                    </>
                    : <AppInputNumber precision={undefined} placeholder={text.message18} value={item.typeKey} onChange={(e) => { valueChange(e, index) }} className={style.valueText}></AppInputNumber>
                  }
                  {
                    index === 0
                    ? <Button className={style.operation}>{ item.operation }</Button>
                    : <Select
                        className={style.operation}
                        options={opreationOptions}
                        value={item.operation}
                        onChange={(e) => { operationChange(e, index) }}
                      ></Select>
                  }
                </Flex>
              </li>
            )) }
          </ul>
        </div>
      </Modal>
      
      {isModalSelectVarFlag && <SelectVarModal partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />}
      {isModalSelectArrFlag && <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />}
    </>
  )
}