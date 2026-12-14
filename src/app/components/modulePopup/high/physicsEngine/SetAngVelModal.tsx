import { FC, memo, useContext, useEffect, useMemo } from 'react';
import { Form, Modal, Select, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { SetAngVelData, ModalProps } from '@/types/modalType';
import { useForm } from 'antd/es/form/Form';
import { setAngVelDefaultData } from '@/common/defaultData';
import AppInputNumber from '@/app/components/appInputNumber';
import { createUuid } from '@/common';

interface SetAngVelModalProps extends ModalProps {
    bodyArr: { label: string; value: string }[];
    data: SetAngVelData;
}

/**改变角速度弹窗 */
const ApplyForceModal: FC<SetAngVelModalProps> = (props) => {
    const { data, open, onOk, onCancel, bodyArr } = props;
    const text = useContext(LanguageContext);
    const [form] = useForm<SetAngVelData>();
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
            title={text.highText8}
        >
            <Form form={form} initialValues={setAngVelDefaultData}>
                <Form.Item required label={text.popupText359} name='name'><Select options={bodySelectOption} /></Form.Item>
                <Form.Item label={text.angleSpeed} name='angVel'>
                    <AppInputNumber className='w100p' />
                </Form.Item>
                {formHolder}
            </Form>
        </Modal>
    );
};

export default memo(ApplyForceModal);