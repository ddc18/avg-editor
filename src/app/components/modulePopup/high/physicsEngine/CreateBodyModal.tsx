import style from '../../page.module.scss';
import { useContext, useEffect, useReducer } from 'react';
import { Modal, Form, Input, Radio, Select, Flex, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { CreateBodyData, CreatePhysicsEngineModalProps, PhysicsEngineAction } from '@/types/modalType';
import { CreateBodyDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject, updateNestedField } from '@/common';
import AppInputNumber from '@/app/components/appInputNumber';
import { shapeOptions } from '@/common/config';

const initialState = {...CreateBodyDefaultData};
function reducer(state: CreateBodyData, action: PhysicsEngineAction): CreateBodyData {
  switch (action.type) {
    case "SET_FIELD": {
      const { field, value } = action;
      return {
        ...state,
        [field]: value,
      };
    }
    case "SET_NESTED_FIELD": {
      const { path, value } = action;
      
      return updateNestedField(state, path, value);
    }
    case "SET_ALL_FIELDS":
      return {
        ...CreateBodyDefaultData,
        ...state,
        ...action.payload,
      };
    default:
      throw new Error("Unhandled action type");
  }
}

const CreateBodyModal = (props: CreatePhysicsEngineModalProps<CreateBodyData>) => {
  const { data, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [myData, myDataDispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    if (data && isNotEmptyObject(data) && data.key) {
      myDataDispatch({ type: "SET_ALL_FIELDS", payload: data });
    } else {
      myDataDispatch({ type: "SET_ALL_FIELDS", payload: {
        ...CreateBodyDefaultData,
        key: createUuid(),
        tab: { name: data.tab?.name || CreateBodyDefaultData.tab.name },
      } });
    }
  } , [data]);

  const handleChange = (field: string | string[], value: any) => {
    if (Array.isArray(field)) {
      // 处理嵌套字段
      myDataDispatch({ type: "SET_NESTED_FIELD", path: field, value });
    } else {
      // 处理顶级字段
      myDataDispatch({ type: "SET_FIELD", field, value });
    }
  };

  const onMyOk = () => {
    if(!myData.tab.name) {
      message.error(text.message16);
      return false;
    }
    onOk(myData);
  }
  return (
    <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        onCancel={onCancel}
        title={text.highText3}
        centered
        width={420}
        maskClosable={false}
    >
      <Form className={`${style.modalContent} ${style.flexContent} ${style.createBodyContent}`} labelCol={{ span: 5 }}>
        <Form.Item label={text.popupText26} required>
          <Input value={myData.tab.name} onChange={(e) => handleChange(['tab', 'name'], e.target.value)} maxLength={20}></Input>
        </Form.Item>
        <Form.Item label={text.highText13}>
          <Radio.Group value={myData.type} onChange={(e) => handleChange('type', e.target.value)}>
            <Radio value='dynamic'>{text.highText14}</Radio>
            <Radio value='static'>{text.highText15}</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item label={text.highText16}>
          <Form.Item label={text.highText17}>
            <Select value={myData.model} onChange={(value) => handleChange('model', value)} options={shapeOptions}></Select>
          </Form.Item>
          {
            myData.model === 'circle' 
            && <>
              <Form.Item label={text.highText18}>
                <AppInputNumber value={myData.radius} onChange={(value) => handleChange('radius', value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
              </Form.Item>
            </>
          }
          {
            myData.model === 'box'
            && <>
              <Form.Item label={text.width}>
                <AppInputNumber value={myData.width} onChange={(value) => handleChange('width', value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
              </Form.Item>
              <Form.Item label={text.height}>
                <AppInputNumber value={myData.height} onChange={(value) => handleChange('height', value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
              </Form.Item>
            </>
          }
          {
            myData.model === 'segment'
            && <>
              <Form.Item label={text.highText34}>
                <Flex gap={10}>
                  <AppInputNumber value={myData.start.x} onChange={(value) => handleChange(['start', 'x'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
                  <AppInputNumber value={myData.start.y} onChange={(value) => handleChange(['start','y'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
                </Flex>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              <Form.Item label={text.highText35}>
                <Flex gap={10}>
                  <AppInputNumber value={myData.end.x} onChange={(value) => handleChange(['end', 'x'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
                  <AppInputNumber value={myData.end.y} onChange={(value) => handleChange(['end', 'y'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
                </Flex>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item> 
            </>
          }
        </Form.Item>
        <Form.Item label={text.highText20}>
          <AppInputNumber value={myData.mass} onChange={(value) => handleChange('mass', value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
        </Form.Item>
        <Form.Item label={text.highText21}>
          <Flex gap={10}>
            <AppInputNumber value={myData.linearVelocity.x} onChange={(value) => handleChange(['linearVelocity', 'x'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
            <AppInputNumber value={myData.linearVelocity.y} onChange={(value) => handleChange(['linearVelocity', 'y'], value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
          </Flex>
          <Flex className={style.groupTip}>
            <div className={`${style.tip}`}>X</div>
            <div className={`${style.tip}`}>Y</div>
          </Flex>
        </Form.Item>
        <Form.Item label={text.highText22}>
          <AppInputNumber  value={myData.angularVelocity} onChange={(value) => handleChange('angularVelocity', value)} style={{width: '100%'}} min={0} max={10000000}></AppInputNumber>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CreateBodyModal;