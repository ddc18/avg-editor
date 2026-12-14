'use client'

import style from '../../page.module.scss';
import { Modal, Form, Button, message, Popover } from 'antd';
import { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { WhileProps, WhileData, BranchData } from '@/types/modalType';
import { WhileDefaultData } from '@/common/defaultData';
import { operatorOptions } from '@/common/config';
import SetConditionModal from '../../commonModal/SetConditionModal';
import { createUuid, initVarOrArr, isNotEmptyObject } from '@/common';

export default function WhileModal(props: WhileProps<WhileData | {}>) {
  const { partVarOptions, data, open, onOk, onCancel } = props;
  console.log('-----partVarOptions', partVarOptions);
  const [myData, setMyData] = useState<WhileData>(WhileDefaultData);
  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
  const text = useContext(LanguageContext);

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as WhileData;

      setMyData(nowData);
    } else {
      setMyData({
        ...WhileDefaultData,
        key: createUuid()
      });
    }
  }, [data]);

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };
  const handleSetConditionOk = (data: BranchData) => {
    console.log('----ok data', data);
    console.log('----operatorOptions', operatorOptions);
    let arr: string[] = [];
    const joinType = data.conditionType === 1 ? '&&' : '||';
    data.data.forEach(item => {
      const itemArr: string[] = [];
      const itemJoinType = item.conditionType === 1 ? '&&' : '||';
      
      item.children.forEach(childItem => {
        console.log('----childItem', childItem);
        const itemOperator = operatorOptions.find(findItem => findItem.value === childItem.operator);
        const leftText = initVarOrArr({type: childItem.leftType, varTypeName: childItem.leftVarTypeName, typeGroup: childItem.leftTypeGroup, typeKey: childItem.leftTypeKey});
        const rightText = initVarOrArr({type: childItem.rightType, varTypeName: childItem.rightVarTypeName, typeGroup: childItem.rightTypeGroup, typeKey: childItem.rightTypeKey});
        itemArr.push(`${leftText}${itemOperator?.text}${rightText}`)
      })
      arr.push(`(${itemArr.join(itemJoinType)})`)
    })
    data.btnText = `${arr.join(joinType)}`;
    console.log('-------data', data);
    setMyData(obj => ({
      ...obj,
      ifBranch: data
    }));
    setIsModalSetConditionFlag(false);
  };
  const handleSetConditionCancel = () => {
    setIsModalSetConditionFlag(false);
  };

  const onMyOk = () => {
    if(!myData.ifBranch.btnText) {
      message.error(text.message13);
      return false;
    }
    onOk(myData);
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
      title={text.popupText155}
      width={400}
      maskClosable={false}
    > 
      <div className={`${style.modalContent} ${style.whileContent}`}>
        <Form labelCol={{span: 6}}>
          <Form.Item
            label={text.popupText156}
            required={true}
          >
            <Popover content={myData.ifBranch.btnText || ''} trigger="hover">
              <Button onClick={showSetConditionModal} className={`${style.defaultBtn} ellipsis`}>{ myData.ifBranch.btnText || text.popupText113}</Button>
            </Popover>
          </Form.Item>
        </Form>
      </div>
    </Modal>

    {isModalSetConditionFlag && <SetConditionModal flag={-1} partVarOptions={partVarOptions} open={isModalSetConditionFlag} data={myData} onOk={handleSetConditionOk} onCancel={handleSetConditionCancel} />}
    </>

  )
}