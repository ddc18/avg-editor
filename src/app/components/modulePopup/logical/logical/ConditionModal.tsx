'use client'

import style from '../../page.module.scss';
import { 
  Modal,
  Form,
  Flex,
  Button,
  message,
  Popover
  } from 'antd';
import {
  PlusOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { useContext, useState, useEffect } from 'react';
import _ from 'lodash';
import { LanguageContext } from '@/app/context/languageContext';
import type { ConditionModalProps, ConditionData, BranchData } from '@/types/modalType';
import SetConditionModal from '../../commonModal/SetConditionModal';
import { 
  ConditionDefaultData,
  ConditionIfBranch, 
} from '@/common/defaultData';
import { operatorOptions } from '@/common/config';
import { isNotEmptyObject, initVarOrArr, createUuid } from '@/common/index';

export default function ConditionModal(props: ConditionModalProps<ConditionData | {}>) {
  const { partVarOptions, data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ConditionData>(ConditionDefaultData);
  const [flag, setFlag] = useState(-1);
  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      const nowData = data as ConditionData;

      setMyData(nowData);
    } else {
      setMyData({
        ...ConditionDefaultData,
        key: createUuid(),
        ifBranch: {
          ...ConditionIfBranch,
          key: createUuid()
        },
        elIfBranch: []
      });
    }
  }, [data]);

  const addElIf = () => {
    setMyData(obj => ({
      ...obj,
      elIfBranch: [
        ...obj.elIfBranch,
        {
          key: createUuid(),
          children: [],
          code: '',
          btnText: '',
          conditionType: 1,
          data: [] 
        }
      ]
    }))
  }
  const addEl = () => {
    setMyData(obj => ({
      ...obj,
      elseBranch: {
        data: true,
        children: [],
        code: '',
        key: createUuid()
      }
    }))
  }
  const deleteElIfBranch = (index: number) => {
    console.log('---index', index);
    let newList = [...myData.elIfBranch];

    newList.splice(index, 1);
    setMyData(obj => ({
      ...obj,
      elIfBranch: newList
    }))
  }
  const deleteElse = () => {
    console.log('---------delete', myData);
    setMyData(obj => ({
      ...obj,
      elseBranch: {
        ...obj.elseBranch,
        data: false
      }
    }))
  }

  const showSetConditionModal = (index: number) => {
    setFlag(index);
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
        const itemOperator = operatorOptions.find(findItem => findItem.value === childItem.operator);
        const leftText = initVarOrArr({type: childItem.leftType, varTypeName: childItem.leftVarTypeName, typeGroup: childItem.leftTypeGroup, typeKey: childItem.leftTypeKey});
        const rightText = initVarOrArr({type: childItem.rightType, varTypeName: childItem.rightVarTypeName, typeGroup: childItem.rightTypeGroup, typeKey: childItem.rightTypeKey});
        itemArr.push(`${leftText}${itemOperator?.text}${rightText}`)
      })
      arr.push(`(${itemArr.join(itemJoinType)})`)
    })
    console.log('-----arr', arr);
    data.btnText = `${arr.join(joinType)}`;
    let newData: ConditionData = _.cloneDeep(myData);
    if(flag === -1) {
      newData.ifBranch = data;
    } else {
      newData.elIfBranch[flag] = data;
    }
    console.log('---newData', newData);
    setMyData(newData);
    setIsModalSetConditionFlag(false);
  };
  const handleSetConditionCancel = () => {
    setIsModalSetConditionFlag(false);
  };

  const onMyOk = () => { 
    let msg = '';
    
    if(myData.ifBranch.btnText === '') {
      msg = text.message19;
    } else {
      if(myData.elIfBranch.length > 0) {
        for(let i = 0, len = myData.elIfBranch.length; i < len; i++) {
          let item = myData.elIfBranch[i];
    
          if(item.btnText === '') {
            msg = text.message19;
            break;
          } 
        }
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
        title={text.popupText111}
        centered
        width={500}
        maskClosable={false}
      > 
        <div className={`${style.modalContent} ${style.addConditionContent}`}>
          <Form labelCol={{span: 6}}>
            <Form.Item label={text.popupText104}>
              <Popover content={myData.ifBranch.btnText || ''} trigger="hover">
                <Button className={`${style.defaultBtn} ellipsis`} onClick={() => {showSetConditionModal(-1)}}>
                  {myData.ifBranch.btnText || <span className={`blueSpan`}>{text.popupText113}</span>}
                </Button>
              </Popover>
            </Form.Item>
            {
              myData.elIfBranch.map((item, index) => (
                <Form.Item key={index} label={text.popupText105} required={true}>
                  <Popover content={item.btnText || ''} trigger="hover">
                    <Button className={`${style.defaultBtn} ellipsis`} onClick={() => {showSetConditionModal(index)}}>
                      { item.btnText || <span className={`blueSpan`}>{text.popupText113}</span>}
                    </Button>
                  </Popover>
                  
                  <DeleteOutlined onClick={() => { deleteElIfBranch(index) }} className={style.defaultIcon} />
                </Form.Item>
              ))
            }
            {
              myData.elseBranch.data &&
              <Form.Item label={text.popupText106}>
                <DeleteOutlined onClick={deleteElse} className={style.defaultIcon} />
              </Form.Item>
            }
          </Form>
          <Flex justify='center'>
            <Button icon={<PlusOutlined />} onClick={addElIf} className={`${style.smallBtn}`}>{text.popupText107}elseif</Button>
            <Button disabled={myData.elseBranch.data} icon={<PlusOutlined />} onClick={addEl} className={`${style.smallBtn}`}>{text.popupText108}else</Button>
          </Flex>
        </div>
      </Modal>
      {isModalSetConditionFlag && <SetConditionModal flag={flag} partVarOptions={partVarOptions} open={isModalSetConditionFlag} data={myData} onOk={handleSetConditionOk} onCancel={handleSetConditionCancel} />}
    </>
  )
}