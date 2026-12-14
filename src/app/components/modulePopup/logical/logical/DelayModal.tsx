import TimeInputNumer from "@/app/components/timeInputNumer";
import { LanguageContext } from "@/app/context/languageContext";
import { createUuid, isNotEmptyObject } from "@/common";
import { delayDefaultData } from "@/common/defaultData";
import { DelayData } from "@/types/modalType";
import { Form, Modal } from "antd";
import { useContext, useEffect, useMemo } from "react";

function DelayModal(props: any) {
    const { data, open, onOk, onCancel } = props;
    const text = useContext(LanguageContext);
    const [form] = Form.useForm<DelayData>()
    const { setFieldsValue } = form
    const myData = Form.useWatch([], form);
    const formHolder = useMemo(() => ['duration', 'key', 'name', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])
    useEffect(() => {
        if (data && isNotEmptyObject(data)) {
            setFieldsValue(data)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data])
    const onMyOk = () => {
        onOk(myData);
    }
    return <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        onCancel={onCancel}
        title={text.delay}
        centered
        width={500}
        maskClosable={false}
    >
        <Form form={form} initialValues={{...delayDefaultData, key: createUuid()}}>
            <Form.Item label={text.popupText257}>
                <TimeInputNumer value={(myData?.duration / 1000) || 0} onChange={duration => setFieldsValue({ duration })} />
            </Form.Item>
            {formHolder}
        </Form>
    </Modal>
}
export default DelayModal;