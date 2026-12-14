import { FC, memo, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Button, Flex, Form, Modal, Select, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { CreateCollisionHandlerData, ModalProps } from '@/types/modalType';
import { useForm } from 'antd/es/form/Form';
import { createCollisionHandlerDefaultData } from '@/common/defaultData';
import { createUuid } from '@/common';
import style from '@/app/components/modulePopup/page.module.scss'
import { PlusOutlined } from '@ant-design/icons';
interface CreateCollisionHandlerModalProps extends ModalProps {
  shapeObjArr: any[];
  data: CreateCollisionHandlerData;
  addFunction: Function;
  functionOptions: { label: string, value: string }[];

}
/**创建碰撞回调弹窗 */
const ApplyForceModal: FC<CreateCollisionHandlerModalProps> = (props) => {
  const { data, open, onOk, onCancel, shapeObjArr, addFunction, functionOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = useForm<CreateCollisionHandlerData>();
  const { setFieldsValue, validateFields } = form
  useEffect(() => {
    setFieldsValue({ ...data, key: data?.key || createUuid() })
  }, [data, setFieldsValue])

  const shapeSelectOption = useMemo(() => {
    let arr = shapeObjArr?.map(item => item?.collisionType)?.filter(Boolean) || []
    arr = [...new Set(arr)]
    return arr.map(item => ({ value: item, label: item }))
  }, [shapeObjArr])

  const myOk = () => {
    validateFields({ validateOnly: true }).then(values => {
      if (!values.type1 || !values.type2) return message.error(text.message29)
      onOk(values)
    })
  }
  const formHolder = useMemo(() => ['key', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  const fnList = useMemo(() => [
    { label: text.popupText367, name: 'beginFunc' },
    { label: text.popupText368, name: 'preSolveFunc' },
    { label: text.popupText369, name: 'postSolveFunc' },
    { label: text.popupText370, name: 'endFunc' },
  ], [
    text.popupText367,
    text.popupText368,
    text.popupText369,
    text.popupText370,
  ])
  return (
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={myOk}
      onCancel={onCancel}
      centered
      width={500}
      maskClosable={false}
      title={text.highText10}
      className={style.modalContent}
    >
      <Form form={form} initialValues={createCollisionHandlerDefaultData}>
        <p className={style.subTitle}><span>{text.popupText364}</span></p>

        {[1, 2].map(num => <Form.Item key={'type' + num} required label={text.highText30 + num} name={'type' + num}>
          <Select options={shapeSelectOption} />
        </Form.Item>)}

        <p className={style.subTitle}><span>{text.popupText366}</span></p>

        {fnList.map(item => <FnSelect key={item.name} {...item} addFunction={addFunction} functionOptions={functionOptions} />)}
        {formHolder}
      </Form>
    </Modal>
  );
};

export default memo(ApplyForceModal);

const FnSelect = (props: {
  label: string;
  name: string;
  addFunction: Function;
  functionOptions: { label: string, value: string }[];
}) => {
  const { addFunction, functionOptions, name, label } = props
  const text = useContext(LanguageContext);
  const [listenSelectOpen, setListenSelectOpen] = useState(false)
  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? <span title={props.label}>{props.label}</span> : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])

  return <div>
    <Form.Item label={label} name={name}>
      <Select open={listenSelectOpen} onDropdownVisibleChange={(open) => setListenSelectOpen(open)} labelRender={labelRender} options={functionOptions} dropdownRender={(menu) => <>{menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button></>} />
    </Form.Item>
  </div>
}