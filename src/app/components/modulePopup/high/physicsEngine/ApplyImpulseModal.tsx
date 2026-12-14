import { FC, memo, useContext, useEffect, useMemo } from 'react';
import { Flex, Form, Modal, Select, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { ApplyImpulseData, ModalProps } from '@/types/modalType';
import { useForm } from 'antd/es/form/Form';
import { applyImpulseDefaultData } from '@/common/defaultData';
import AppInputNumber from '@/app/components/appInputNumber';
import { createUuid } from '@/common';

interface ApplyImpulseModalProps extends ModalProps {
  bodyArr: { label: string; value: string }[];
  data: ApplyImpulseData;
}
/**施加冲量弹窗 */
const ApplyImpulseModal: FC<ApplyImpulseModalProps> = (props) => {
  const { data, open, onOk, onCancel, bodyArr } = props;
  const text = useContext(LanguageContext);
  const [form] = useForm<ApplyImpulseData>();
  const { setFieldsValue, validateFields } = form
  useEffect(() => {
    setFieldsValue({ ...data, key: data?.key || createUuid() })
  }, [data, setFieldsValue])

  const bodySelectOption = useMemo(() => {
    let arr = bodyArr?.map(item => item?.value)?.filter(Boolean) || []
    arr = [...new Set(arr)]
    return arr.map(item => ({ value: item, label: item }))
  }, [bodyArr])

  const myOk = () => {
    validateFields({ validateOnly: true }).then(values => {
      if (!values.name) return message.error(text.message29)
      onOk(values)
    })
  }
  const formHolder = useMemo(() => ['key', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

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
      title={text.highText6}
    >
      <Form form={form} initialValues={applyImpulseDefaultData}>
        <Form.Item required label={text.popupText359} name='name'><Select options={bodySelectOption} /></Form.Item>
        <Form.Item label={text.popupText360}>
          <Flex className='w100p' gap={5}>
            <Flex className='flex1' vertical align='center' >
              <Form.Item noStyle name={['force', 'x']}>
                <AppInputNumber className='w100p' />
              </Form.Item>
              X
            </Flex>
            <Flex className='flex1' vertical align='center' >
              <Form.Item noStyle name={['force', 'y']}>
                <AppInputNumber className='w100p' />
              </Form.Item>
              Y
            </Flex>
          </Flex>
        </Form.Item>
        <Form.Item label={text.popupText361}>
          <Flex className='w100p' gap={5}>
            <Flex className='flex1' vertical align='center' >
              <Form.Item noStyle name={['offset', 'x']}>
                <AppInputNumber className='w100p' />
              </Form.Item>
              X
            </Flex>
            <Flex className='flex1' vertical align='center' >
              <Form.Item noStyle name={['offset', 'y']}>
                <AppInputNumber className='w100p' />
              </Form.Item>
              Y
            </Flex>
          </Flex>
        </Form.Item>
        <Form.Item label={text.popupText362} name='angularDamping'>
          <AppInputNumber className='w100p' />
        </Form.Item>
        {formHolder}
      </Form>
    </Modal>
  );
};

export default memo(ApplyImpulseModal);