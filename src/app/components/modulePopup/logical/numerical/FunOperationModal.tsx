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
import type { InputNumberProps } from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { VarOperationProps, FunOperationData } from '@/types/modalType';
import { FunOperationDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common/index';
import SelectVarModal from '../../commonModal/SelectVarModal';
import SelectArrModal from '../../commonModal/SelectArrModal';
import AppInputNumber from '@/app/components/appInputNumber';

export default function FunOperation(props: VarOperationProps<FunOperationData | {}>) {
  const { partVarOptions, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<FunOperationData>(FunOperationDefaultData);
  const [selectIndex, setSelectIndex] = useState(-1);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const handleTypeOptions = [
    { value: 'random', label: text.popupText82},
    { value: 'countMax', label: text.popupText83},
    { value: 'countMin', label: text.popupText84},
    // { value: 'countLength', label: text.popupText85},
    // { value: 'concat', label: text.popupText86},
  ]
  const typeOptions = [
    { value: 1, label: text.dataBtn1},
    { value: 2, label: text.dataBtn2},
    { value: 3, label: text.popupText79},
  ];

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as FunOperationData;
      
      setMyData(nowData);
    } else {
      setMyData({
        ...FunOperationDefaultData,
        key: createUuid()
      });
    }
  }, [data])

  const handleTypeChange = (value: string) => {
    setMyData({
      ...myData,
      handleType: value,
      myType: value
    })
  }
  const typeChange = (value: number) => {
    setMyData({
      ...myData,
      type: value
    })
  }
  const minValueChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData({
      ...myData,
      minValue: myValue
    })
  }
  const maxValueChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData({
      ...myData,
      maxValue: myValue
    })
  }

  const showSelect = (index: number) => {
    setSelectIndex(index)
    if(index === -1) {
      if(myData.type === 1) {
        showSelectVar()
      } else {
        showSelectArr()
      }
    } else {
      if(myData.countArr[index].type === 1) {
        showSelectVar()
      } else {
        showSelectArr()
      }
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

    if(selectIndex === -1) {
      setMyData({
        ...myData,
        typeGroup: params.typeGroup,
        typeKey: params.typeKey,
        varTypeName: params.varTypeName
      })
    } else {
      const newList = myData.countArr.map((item, index) => {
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
        countArr: newList
      })
    }
    
    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);
    
    if(selectIndex === -1) {
      setMyData({
        ...myData,
        typeGroup: params.typeGroup,
        typeKey: params.typeKey,
        varTypeName: params.varTypeName
      })
    } else {
      const newList = myData.countArr.map((item, index) => {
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
        countArr: newList
      })
    }

    setIsModalSelectArrFlag(false);
  }
  const addCountArr = () => {
    setMyData({
      ...myData,
      countArr: [
        ...myData.countArr,
        {
          type: 3,
          typeGroup: '',
          typeKey: '',
          varTypeName: ''
        }
      ]
    })
  }
  const deleteCountArr = (index: number) => {
    const newList = [...myData.countArr];

    newList.splice(index, 1);
    setMyData({
      ...myData,
      countArr: newList
    })
  }
  const typeKeyChange = (value: any, index: number) => {
    const myValue = value ? +value : 0;
    const newList = myData.countArr.map((item, childIndex) => {
      if(childIndex === index) item.typeKey = myValue;
      return item;
    })
    setMyData({
      ...myData,
      countArr: newList
    })
  }
  const itemTypeChange = (value: number, index: number) => {
    const newList = myData.countArr.map((item, childIndex) => {
      if(childIndex === index) item.type = value;
      return item;
    })
    setMyData({
      ...myData,
      countArr: newList
    })
  }

  const onMyOk = () =>{ 
    if(!myData.typeKey) {
      message.error(text.message19);
      return false;
    }
    if(myData.handleType !== 'random') {
      let msg = '';
      for(let i = 0, len = myData.countArr.length; i < len; i++) {
        let item = myData.countArr[i];

        if(!item.typeKey) {
          msg = text.message19
          break;
        }
      }
      if(msg) {
        message.error(msg);
        return false;
      }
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
        title={text.popupText80}
        centered
        width={550}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.varOperationContent} ${style.funOperationContent}`}>
          <Flex className={style.myFormItem}>
            <div className={style.label}>{text.popupText81}：</div>
            <div className={style.content}>
              <Select
                className={style.defaultSelect}
                options={handleTypeOptions}
                value={myData.handleType}
                onChange={handleTypeChange}
              ></Select>
            </div>
          </Flex>
          <ul className={style.itemList}>
            <li className={style.item}>
              <Flex justify='center'>
                <Select
                  className={style.valueTypeSelect}
                  options={typeOptions.filter(item => item.value!==3)}
                  value={myData.type}
                  onChange={typeChange}
                ></Select>
                <Popover content={myData.typeKey || ''} trigger="hover">
                  <Button onClick={() => {showSelect(-1)}} className={style.valueText}>{ myData.typeKey ? myData.typeKey : (<span className={style.placeholderBtn}>{text.popupText62}</span>) }</Button>
                </Popover>
                <Button className={style.operation}>=</Button>
              </Flex>
            </li>
            <li className={`${style.conditionItem} ${myData.handleType === 'random' ? style.itemActive : ''}`}>
              <p>{text.popupText87}</p>
              <AppInputNumber
                max={10000000}
                value={myData.minValue}
                onChange={minValueChange}
              ></AppInputNumber>
              <span className={style.go}>{ text.go }</span>
              <AppInputNumber
                max={10000000}
                value={myData.maxValue}
                onChange={maxValueChange}
              ></AppInputNumber>
            </li>
            <li className={`${style.item} ${style.conditionItem} ${myData.handleType === 'countMax' || myData.handleType === 'countMin' ? style.itemActive : ''}`}>
              <p>{text.popupText88}</p>
              {  
                myData.countArr.map((item, index) => (
                  <Flex className={style.countArrItem} key={index}>
                    <Select
                      className={style.valueTypeSelect}
                      options={typeOptions}
                      value={item.type}
                      onChange={(e) => {itemTypeChange(e, index)}}
                    ></Select>
                    {
                      item.type !== 3
                      ? <>
                          <Popover content={item.typeKey || ''} trigger="hover">
                            <Button onClick={() => {showSelect(index)}} className={style.valueText}>{ item.typeKey ? item.typeKey : (<span className={style.placeholderBtn}>{text.popupText62}</span>) }</Button>
                          </Popover>
                        </>
                      : <AppInputNumber
                          precision={undefined}
                          max={10000000}
                          className={style.valueText}
                          value={item.typeKey}
                          onChange={(e) => {typeKeyChange(e, index)}}
                        ></AppInputNumber>
                    }
                    {
                      index === myData.countArr.length - 1 && (
                        <div className={style.iconGroup}>
                          <PlusOutlined onClick={addCountArr} className={style.icon} />
                          {index > 0 && <DeleteOutlined onClick={() => {deleteCountArr(index)}} />}
                        </div>
                      )
                    }
                  </Flex>
                ))
              }
            </li>
          </ul>
        </div>
      </Modal>
      
      <SelectVarModal partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />
      <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />
    </>
  )
}