import { LanguageContext } from "@/app/context/languageContext";
import style from '@/app/components/modulePopup/page.module.scss';
import {
    InfoCircleOutlined
} from '@ant-design/icons';
import { AddMouseListenerData, ModalProps } from "@/types/modalType";
import { Button, Flex, Form, Modal, Select } from "antd";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addMouseListenerDefaultData } from "@/common/defaultData";
import { PlusOutlined } from "@ant-design/icons";
import { createUuid } from "@/common";
import AppInputNumber from "@/app/components/appInputNumber";

interface AddMouseListenerModalProps extends ModalProps {
    data: AddMouseListenerData;
    functionOptions: { label: string, value: string }[];
    mouseEventOperationOptions: { label: string, value: string }[];
    addFunction: Function;
    flag: string;
    modalFlag: string;
}


export default function AddMouseListenerModal(props: AddMouseListenerModalProps) {
    const { open, onOk, onCancel, data, functionOptions, addFunction, mouseEventOperationOptions, modalFlag } = props;
    const text = useContext(LanguageContext);
    const [form] = Form.useForm<AddMouseListenerData>()
    const { validateFields, setFieldsValue } = form
    const myData = Form.useWatch([], form)
    const [listenSelectOpen, setListenSelectOpen] = useState(false);
    const [dragType, setDragType] = useState(-1);
    
    const titleText = useMemo(() => {
        switch (modalFlag) {
            case 'hover': return text.listenText1
            case 'drag': return text.listenText2
            default: return text.popupText279
        }
    }, [modalFlag, text.listenText1, text.listenText2, text.popupText279]);
    const options = useMemo(() => {
        switch (modalFlag) {
            case 'hover':
                return [
                    { label: text.listenText3, value: 'EventMouseType.onTouchEntered' }, 
                    { label: text.listenText4, value: 'EventMouseType.onTouchLeft' }, 
                ]
            case 'drag':
                return [
                    { label: text.listenText5, value: 'EventMouseType.onDragEnded' }
                ]
            default:
                return [
                    { label: text.popupText283, value: 'EventMouseType.Up' }, 
                    { label: text.popupText284, value: 'EventMouseType.Down' }
                ]
        }
    }, [modalFlag, text.listenText3, text.listenText4, text.listenText5, text.popupText283, text.popupText284])
    const initialValues = useMemo(() => {
        const obj = {
            ...addMouseListenerDefaultData,
            key: createUuid()
        };

        switch (modalFlag) {
            case 'hover':
                return {
                    ...obj,
                    mouseType: 'EventMouseType.onTouchEntered'
                }
            case 'drag':
                return {
                    ...obj,
                    mouseType: 'EventMouseType.onDragEnded'
                }
            default:
                return obj
        }
    }, [modalFlag]);
    const directionOptions = [
        { label: text.listenText7, value: 'DragDirectionType.Normal' },
        { label: text.listenText8, value: 'DragDirectionType.Horizontal' },
        { label: text.listenText9, value: 'DragDirectionType.Vertical' },
        { label: text.listenText10, value: 'DragDirectionType.Both' },
    ]
    const dragRangeOptions = [
        { label: text.listenText12, value: -1 },
        { label: text.listenText13, value: 1 },
    ]

    useEffect(() => {
        if (data) { 
            setFieldsValue(data);
            setDragType(data.option?.dragRange > 0 ? 1 : -1);
        }
    }, [data, setFieldsValue]);

    const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])
    const validator = useCallback((rule: any, value: any) => {
        if (!value) return Promise.reject(text.message13)
        return Promise.resolve()
    }, [text.message13])
    const formHolder = useMemo(() => ['key', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    const dragTypeChange = (value: number) => {
        setDragType(value);
        form.setFieldsValue({
            option: {
                ...form.getFieldValue('option'),
                dragRange: value
            }
        })
    }

    function onMyOk() {
        if (!myData) return
        validateFields().then((values) => {
            onOk(values)
        })
    }
    return (
        <Modal
            okText={text.confirm}
            cancelText={text.cancel}
            open={open}
            onOk={onMyOk}
            centered
            onCancel={onCancel}
            title={titleText}
            width={400}
            maskClosable={false}
        >
            <div className={style.modalContent}>
                <Form form={form} initialValues={initialValues}>
                    {/* 鼠标操作 */}
                    <Form.Item label={text.popupText280} name="mouseType" rules={[{ validator }]}>
                        <Select options={options} labelRender={labelRender} />
                    </Form.Item>
                    <p style={{marginLeft: 70, marginBottom: 10, color: '#999999'}}><InfoCircleOutlined />{ text.listenText14 }</p>
                    {/* 作用对象 */}
                    <Form.Item label={text.popupText281} name="target_name" rules={[{ validator }]}>
                        <Select options={mouseEventOperationOptions} labelRender={labelRender} />
                    </Form.Item>
                    {/* 绑定事件 */}
                    <Form.Item label={text.popupText282} name="listener" rules={[{ validator }]}>
                        <Select open={listenSelectOpen} labelRender={labelRender} onDropdownVisibleChange={(open) => setListenSelectOpen(open)} options={functionOptions} dropdownRender={(menu) => <>{menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button></>} />
                    </Form.Item>
                    {
                        modalFlag === 'drag' &&
                        <>
                            <Form.Item label={text.listenText6} name={['option', 'dragDirection']} rules={[{ validator }]}>
                                <Select options={directionOptions} labelRender={labelRender} />
                            </Form.Item>
                            <Form.Item label={text.listenText11}>
                                <Select onChange={dragTypeChange} value={dragType} options={dragRangeOptions} labelRender={labelRender} />
                            </Form.Item>
                            {
                                dragType > 0 &&
                                <Form.Item label='' name={['option', 'dragRange']}>
                                    <AppInputNumber style={{width: 290, float: 'right'}} />
                                </Form.Item>
                            }
                            
                        </>
                    }
                    {formHolder}
                </Form>
            </div>
        </Modal>

    )

}