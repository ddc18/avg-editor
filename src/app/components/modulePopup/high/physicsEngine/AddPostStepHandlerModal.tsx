import { FC, memo, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Button, Flex, Form, Modal, Select, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { AddPostStepHandlerData, ModalProps } from '@/types/modalType';
import { useForm } from 'antd/es/form/Form';
import { addPostStepHandlerDefaultData } from '@/common/defaultData';
import { createUuid } from '@/common';
import style from '@/app/components/modulePopup/page.module.scss'
import { PlusOutlined } from '@ant-design/icons';
interface AddPostStepHandlerModalProps extends ModalProps {
    data: AddPostStepHandlerData;
    addFunction: Function;
    functionOptions: { label: string, value: string }[];
}
/**创建后步回调弹窗 */
const AddPostStepHandlerModal: FC<AddPostStepHandlerModalProps> = (props) => {
    const { data, open, onOk, onCancel, addFunction, functionOptions } = props;
    const text = useContext(LanguageContext);
    const [form] = useForm<AddPostStepHandlerData>();
    const { setFieldsValue, validateFields } = form
    useEffect(() => {
        setFieldsValue({ ...data, key: data?.key || createUuid() })
    }, [data, setFieldsValue])

    const myOk = () => {
        validateFields({ validateOnly: true }).then(values => {
            if (!values.func) return message.error(text.message29)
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
            title={text.highText10}
            className={style.modalContent}
        >
            <Form form={form} initialValues={addPostStepHandlerDefaultData}>
                {/* 函数名 */}
                <FnSelect name='func' label={text.dataBtn25} addFunction={addFunction} functionOptions={functionOptions} />
                {formHolder}
            </Form>
        </Modal>
    );
};

export default memo(AddPostStepHandlerModal);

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
        <Form.Item label={label} name={name} required>
            <Select open={listenSelectOpen} onDropdownVisibleChange={(open) => setListenSelectOpen(open)} labelRender={labelRender} options={functionOptions} dropdownRender={(menu) => <>{menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button></>} />
        </Form.Item>
    </div>
}