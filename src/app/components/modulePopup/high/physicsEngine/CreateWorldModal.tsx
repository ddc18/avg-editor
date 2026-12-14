import style from '../../page.module.scss';
import { useContext, useState, useEffect } from 'react';
import { Modal, Form, Flex } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { CreateWorldDefaultData} from '@/common/defaultData';
import type { CreateWorldData, CreatePhysicsEngineModalProps } from '@/types/modalType';
import { createUuid, isNotEmptyObject } from '@/common';
import AppInputNumber from '@/app/components/appInputNumber';

const CreateWorldModal = (props: CreatePhysicsEngineModalProps<CreateWorldData>) => {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState(CreateWorldDefaultData);

  useEffect(() => {
    if (isNotEmptyObject(data)) {
      setMyData(data);
    } else {
      setMyData({
        ...CreateWorldDefaultData,
        key: createUuid()
      });
    }
  } , [data]);

  const gravityXChange = (value: number) => {
    setMyData({
      ...myData,
      gravity: {
        ...myData.gravity,
        x: value
      }
    });
  }
  const gravityYChange = (value: number) => { 
    setMyData({
      ...myData,
      gravity: {
        ...myData.gravity,
        y: value
      }
    });
  }
  const dampingChange = (value: number) => { 
    setMyData({
      ...myData,
      damping: value
    });
  }

  const onMyOk = () => {
    onOk(myData);
  }
  return (
    <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        onCancel={onCancel}
        title={text.highText2}
        centered
        width={400}
        maskClosable={false}
    >
      <Form className={`${style.modalContent} ${style.flexContent} ${style.createWorldContent}`} labelCol={{ span: 4 }}>
      <Form.Item label={text.highText11}>
        <Flex gap={10}>
          <AppInputNumber onChange={gravityXChange} value={myData.gravity.x} className='flexChild' max={99999} min={-9999}></AppInputNumber>
          <AppInputNumber onChange={gravityYChange} value={myData.gravity.y} className='flexChild' max={99999} min={-9999}></AppInputNumber>
        </Flex>
        <Flex className={style.groupTip}>
          <div className={`${style.tip}`}>X</div>
          <div className={`${style.tip}`}>Y</div>
        </Flex>
      </Form.Item>
        <Form.Item label={text.highText12}>
          <AppInputNumber onChange={dampingChange} value={myData.damping} precision={2} step={0.1} min={0} max={1} style={{ width: '100%' }}></AppInputNumber>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CreateWorldModal;