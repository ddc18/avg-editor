'use client'

import style from '../../page.module.scss';
import { 
  Modal,
  Flex,
  Select,
  Button,
  message,
  Checkbox,
  Popover
  } from 'antd';
import type { CheckboxProps } from 'antd';
import { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { VarOperationProps, GetValueData } from '@/types/modalType';
import { GetValueDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common/index';
import SelectVarModal from '../../commonModal/SelectVarModal';
import SelectArrModal from '../../commonModal/SelectArrModal';

export default function GetValue(props: VarOperationProps<GetValueData | {}>) {
  const { partVarOptions, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<GetValueData>(GetValueDefaultData);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const typeOptions = [
    { value: 1, label: text.dataBtn1},
    { value: 2, label: text.dataBtn2},
  ];
  const timeTypeOptions = [
    { value: 'stamp', label: text.popupText95},
    { value: 'year', label: text.popupText96},
    { value: 'month', label: text.popupText97},
    { value: 'week', label: text.popupText98},
    { value: 'day', label: text.popupText99},
    { value: 'hour', label: text.popupText100},
    { value: 'minute', label: text.popupText101},
    { value: 'second', label: text.popupText102},
  ];
  const handleTypeOptions = [
    { value: 'getServerTime', label: text.popupText93}
  ];

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as GetValueData;

      setMyData(nowData);
    } else {
      setMyData({
        ...GetValueDefaultData,
        key: createUuid()
      });
    }
  }, [data]);

  const typeChange = (value: number) => {
    setMyData({
      ...myData,
      type: value
    })
  }
  const isReturnLocalTimeChange: CheckboxProps['onChange'] = (e) => {
    console.log(`checked = ${e.target.checked}`);
    setMyData({
      ...myData,
      isReturnLocal: e.target.checked
    })
  };
  const valueTypeChange = (value: string) => {
    setMyData({
      ...myData,
      valueType: value
    })
  }

  const showSelect = () => {
    if(myData.type === 1) {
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

    setMyData({
      ...myData,
      typeGroup: params.typeGroup,
      typeKey: params.typeKey,
      varTypeName: params.varTypeName
    })
    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);
    
    setMyData({
      ...myData,
      typeGroup: params.typeGroup,
      typeKey: params.typeKey,
      varTypeName: params.varTypeName
    })

    setIsModalSelectArrFlag(false);
  }

  const onMyOk = () =>{ 
    if(!myData.typeKey) {
      message.error(text.message19);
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
        <div className={`${style.modalContent} ${style.varOperationContent} ${style.funOperationContent}`}>
          <Flex className={style.myFormItem}>
            <div className={style.label}>{text.popupText81}：</div>
            <div className={style.content}>
              <Select
                className={style.defaultSelect}
                options={handleTypeOptions}
                value={myData.handleType}
                // onChange={handleTypeChange}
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
                  <Button onClick={showSelect} className={style.valueText}>{ myData.typeKey ? myData.typeKey : (<span className={style.placeholderBtn}>{text.popupText62}</span>) }</Button>
                </Popover>
                <Button className={style.operation}>=</Button>
              </Flex>
            </li>
            <li className={style.item}>
              <p>{text.popupText94}</p>
              <Select
                className={style.defaultSelect}
                options={timeTypeOptions}
                value={myData.valueType}
                onChange={valueTypeChange}
              ></Select>
              <Checkbox className={style.defaultCheckbox} onChange={isReturnLocalTimeChange} checked={myData.isReturnLocal}>{text.popupText103}</Checkbox>
            </li>
          </ul>
        </div>
      </Modal>
      
      <SelectVarModal partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />
      <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />
    </>
  )
}