'use client'

import style from '../page.module.scss';
import { 
  Modal,
  Flex,
  Button,
  Select,
  message,
  Popover
  } from 'antd';
import {
  PlusOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { useContext, useEffect, useState } from 'react';
import _ from 'lodash';
import { LanguageContext } from '@/app/context/languageContext';
import { ConditionItemDefaultData } from '@/common/defaultData';
import { operatorOptions } from '@/common/config';
import SelectVarModal from './SelectVarModal';
import SelectArrModal from './SelectArrModal';
import type { SetConditionModalProps, ConditionData, BranchData, WhileData } from '@/types/modalType';
import AppInputNumber from '../../appInputNumber';

export default function SetConditionModal(props: SetConditionModalProps<ConditionData | WhileData | {ifBranch: BranchData}>) {
  const { partVarOptions, data, flag, open, onOk, onCancel } = props;
  const [conditionList, setConditionList] = useState<BranchData>(
    { 
      key: '',
      children: [],
      code: '',
      btnText: '',
      conditionType: 1,
      data: [
      { 
        conditionType: 1,
        children: [{
          leftType: 1,
          leftTypeGroup: '',
          leftTypeKey: '',
          leftVarTypeName: '',
          operator: 1,
          rightType: 3,
          rightTypeGroup: '',
          rightTypeKey: '', 
          rightVarTypeName: '',
        }]
      }
    ]}
  );
  const [indexGroup, setIndexGroup] = useState({
    index: 0,
    childIndex: 0,
    flag: 'left'
  })
  const text = useContext(LanguageContext);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const typeOptions = [
    { value: 1, label: text.dataBtn1},
    { value: 2, label: text.dataBtn2},
    { value: 3, label: text.popupText79},
  ];
  const conditionTypeOptions = [
    { value: 1, label: text.popupText109 },
    { value: 2, label: text.popupText110 }
  ];

  useEffect(() => {
    console.log('----变化了')
    if(flag === -1) {
      console.log('-----重新设置', data)
      setConditionList(_.cloneDeepWith(data.ifBranch));
    } else {
      const thatData = data as ConditionData;

      setConditionList(thatData.elIfBranch[flag])
    }
  }, [flag, data]);

  const updateChildrenItem = (index: number, childIndex: number, target: any, value: any, flag?: boolean) => {
    const newData = [...conditionList.data];
    const targetKey = target === 'leftType' ? 'leftTypeKey' : 'rightTypeKey';

    newData[index].children = newData[index].children.map((child, childIdx) => {
      if (childIdx === childIndex) {
        let obj = {
          ...child, 
          [target]: value
        }
        if(flag) obj[targetKey] = '';
        return obj;
      }
      return child;
    });
    console.log('----newData', newData);
    return newData;
  }

  const branchConditionTypeChange = (value: number) => {
    console.log('-----value: ', value);
    setConditionList((obj: any) => ({
      ...obj,
      conditionType: value
    }))
  }
  const itemConditionTypeChange = (value: number, index: number) => {
    console.log('------', value, index);
    const newList = conditionList.data.map((item, childIndex) => {
      if(childIndex === index) item.conditionType = value;
      return item;
    });

    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
  }
  const itemLeftTypeChange = (value: number, index: number, childIndex: number) => {
    const newData = updateChildrenItem(index, childIndex, 'leftType', value, true);

    setConditionList(obj => ({
      ...obj,
      data: newData
    }));
  }
  const itemOperatorChange = (value: number, index: number, childIndex: number) => {
    const newData = updateChildrenItem(index, childIndex, 'operator', value);

    setConditionList(obj => ({
      ...obj,
      data: newData
    }));
  }
  const itemRightTypeChange = (value: number, index: number, childIndex: number) => {
    const newData = updateChildrenItem(index, childIndex, 'rightType', value, true);

    setConditionList(obj => ({
      ...obj,
      data: newData
    }));
  }
  const itemRightTypeKeyChange = (value: any, index: number, childIndex: number) => {
    const myValue = value ? +value : 0;
    const newData = updateChildrenItem(index, childIndex, 'rightTypeKey', myValue);

    setConditionList(obj => ({
      ...obj,
      data: newData
    }));
  }
  const addData = () => {
    setConditionList(obj => ({
      ...obj,
      data: [
        ...obj.data,
        {
          conditionType: 1,
          children: [
            {...ConditionItemDefaultData}
          ]
        }
      ]
    }));
  }
  const addChildData = (childIndex: number) => {
    const newList = [...conditionList.data].map((item, index) => {
      if(index === childIndex) {
        item.children = [
          ...item.children,
          {...ConditionItemDefaultData}
        ]
      }
      return item
    })
    console.log('-----newList', newList);
    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
  }
  const deleteData = (index: number) => {
    const newList = [...conditionList.data];

    newList.splice(index, 1);

    console.log('----deleteData.newList', newList);
    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
  }
  const deleteChildData = (index: number, childIndex: number) => {
    const newList = [...conditionList.data];

    newList[index].children.splice(childIndex, 1);

    console.log('----newList', newList);
    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
  }

  const showSelect = (index: number, childIndex: number, flag: string) => {
    console.log('----index', index, '----childIndex', childIndex, '----flag', flag);
    setIndexGroup({
      index,
      childIndex,
      flag
    })
    
    if(flag === 'left') {
      console.log(111);
      if(conditionList.data[index].children[childIndex].leftType === 1) {
        showSelectVar()
      } else {
        showSelectArr()
      }
    } else {
      if(conditionList.data[index].children[childIndex].rightType === 1) {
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
    let newList = [];
    if(indexGroup.flag === 'left') {
      newList = [...conditionList.data].map((item, index) => {
        if(index === indexGroup.index) {
          item.children = item.children.map((childItem, childIndex) => {
            console.log('------childItem---', childItem);
            if(childIndex === indexGroup.childIndex) {
              childItem.leftVarTypeName = params.varTypeName
              childItem.leftTypeGroup = params.typeGroup
              childItem.leftTypeKey = params.typeKey
            }
            return childItem;
          })
        }
        return item;
      });
    } else {
      newList = [...conditionList.data].map((item, index) => {
        if(index === indexGroup.index) {
          item.children = item.children.map((childItem, childIndex) => {
            if(childIndex === indexGroup.childIndex) {
              childItem.rightVarTypeName = params.varTypeName
              childItem.rightTypeGroup = params.typeGroup
              childItem.rightTypeKey = params.typeKey
            }
            return childItem;
          })
        }
        return item;
      });
    }
    console.log('------selectvar', newList);
    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);
    let newList = [];
    if(indexGroup.flag === 'left') {
      newList = [...conditionList.data].map((item, index) => {
        if(index === indexGroup.index) {
          item.children = item.children.map((childItem, childIndex) => {
            if(childIndex === indexGroup.childIndex) {
              childItem.leftVarTypeName = params.varTypeName
              childItem.leftTypeGroup = params.typeGroup
              childItem.leftTypeKey = params.typeKey
            }
            return childItem;
          })
        }
        return item;
      });
    } else {
      newList = [...conditionList.data].map((item, index) => {
        if(index === indexGroup.index) {
          item.children = item.children.map((childItem, childIndex) => {
            if(childIndex === indexGroup.childIndex) {
              childItem.rightVarTypeName = params.varTypeName
              childItem.rightTypeGroup = params.typeGroup
              childItem.rightTypeKey = params.typeKey
            }
            return childItem;
          })
        }
        return item;
      });
    }
    console.log('------selectarr', newList);
    setConditionList(obj => ({
      ...obj,
      data: newList
    }))
    setIsModalSelectArrFlag(false);
  }

  const onMyOk = () => {
    let msg = '';
    for(let i = 0, len = conditionList.data.length; i < len; i++) {
      let item = conditionList.data[i];

      for(let j = 0, len = item.children.length; j < len; j++) {
        let childItem = item.children[j];
        console.log('----childItem', childItem);
        if(childItem.leftTypeKey === '' || childItem.rightTypeKey === '') {
          msg = text.message19
        break;
        }
      }
    }
    if(msg) {
      message.error(msg);
      return false;
    }

    onOk(conditionList);
  }
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.popupText114}
        centered
        width={700}
      > 
        <div className={`${style.setConditionContent}`}>
          <Flex className={style.top} justify='space-between'>
            <Select value={conditionList.conditionType} onChange={branchConditionTypeChange} className={style.defaultSelect} options={conditionTypeOptions}></Select>
            <Button onClick={addData} icon={<PlusOutlined />}>{text.popupText111}</Button>
          </Flex>
          <div className={style.conditionListBox}>
            {
              conditionList?.data?.map((item, index) => (
                <div key={index} className={style.conditionList}>
                  <Flex justify='space-between'>
                    <div>
                      <span className={style.subTitle}>{text.condition}{index+1}</span>
                      <Select value={item.conditionType} onChange={(value) => {itemConditionTypeChange(value, index)}} className={style.defaultSelect} options={conditionTypeOptions}></Select>
                      <DeleteOutlined onClick={() => {deleteData(index)}} className={style.deleteIcon} />
                    </div>
                    <Button icon={<PlusOutlined />} onClick={() => {addChildData(index)}}>{text.popupText112}</Button>
                  </Flex>
                  {
                    item.children.map((childItem, childIndex) => (
                      <Flex key={childIndex} className={style.childItem}>
                        <Select value={childItem.leftType} onChange={(value) => {itemLeftTypeChange(value, index, childIndex)}} className={style.smallSelect} options={typeOptions.filter(item => item.value!== 3)}></Select>
                        <Popover content={childItem.leftTypeKey || ''} trigger="hover">
                          <Button onClick={() => {showSelect(index, childIndex, 'left')}} className={`${style.defaultValue} ellipsis`}>
                            { (childItem.leftTypeKey || childItem.leftTypeKey === 0) ? childItem.leftTypeKey : text.popupText62}
                          </Button>
                        </Popover>
                        
                        <Select value={childItem.operator} onChange={(value) => {itemOperatorChange(value, index, childIndex)}} className={style.operatorSelect} options={operatorOptions}></Select>
                        <Select value={childItem.rightType} onChange={(value) => {itemRightTypeChange(value, index, childIndex)}} className={style.smallSelect} options={typeOptions}></Select>
                        {
                          childItem.rightType === 3
                          ? <AppInputNumber precision={undefined} value={childItem.rightTypeKey} onChange={(e) => {itemRightTypeKeyChange(e, index, childIndex)}} className={style.defaultValue}></AppInputNumber>
                          : <Popover content={childItem.rightTypeKey || ''} trigger="hover">
                            <Button onClick={() => {showSelect(index, childIndex, 'right')}} className={`${style.defaultValue} ellipsis`}>
                              { (childItem.rightTypeKey || childItem.rightTypeKey === 0) ? childItem.rightTypeKey : text.popupText62}
                            </Button>
                          </Popover>
                          
                        }
                        <DeleteOutlined onClick={() => {deleteChildData(index, childIndex)}} className={style.deleteIcon} />
                      </Flex>
                    ))
                  }
                </div>
              ))
            }
          </div>
        </div>
      </Modal>
      <SelectVarModal partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />
      <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />
    </>
  )
}