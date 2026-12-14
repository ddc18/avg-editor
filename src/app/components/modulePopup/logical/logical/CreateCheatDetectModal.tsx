import { LanguageContext } from "@/app/context/languageContext";
import { createUuid } from "@/common";
import { createCheatDetectDefaultData } from "@/common/defaultData";
import { useAppSelector } from "@/lib/hooks";
import { ModalProps, CreateCheatDetectData } from "@/types/modalType";
import { Form, Modal, Select, message } from "antd"
import { memo, useContext, useEffect, useMemo } from "react"
interface CreateCheatDetectModalProps extends ModalProps {
    data: CreateCheatDetectData;
}
// 作弊检测弹窗
const CreateCheatDetectModal = (props: CreateCheatDetectModalProps) => {
    const cheatConditionList = useAppSelector(state => state.cheatDetect.cheatDetectList)
    const text = useContext(LanguageContext);
    const { open, onCancel, onOk, data } = props
    const [form] = Form.useForm<CreateCheatDetectData>()
    const { validateFields, setFieldsValue } = form;

    useEffect(() => {
        setFieldsValue({ ...data, key: data?.key || createUuid() })
    }, [data, setFieldsValue])

    const myOnok = () => {
        validateFields({ validateOnly: true }).then(data => {
            if (!data.conditionId) return message.error(text.versionMsg1)
            onOk({ ...data })
        })
    }

    const formHolder = useMemo(() => ['key', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    const cheatOptions = useMemo(() => {
        return cheatConditionList.map(item => ({ label: item.name, value: item.id }))
    }, [cheatConditionList])

    return <Modal
        open={open}
        onCancel={onCancel}
        onOk={myOnok}
        centered
        maskClosable={false}
        title={text.cheatTest}
        okText={text.confirm}
        cancelText={text.cancel}
    >
        <Form form={form} initialValues={createCheatDetectDefaultData}>
            <Form.Item name='conditionId' label={text.popupText371} required><Select options={cheatOptions} /></Form.Item>
            {formHolder}
        </Form>
    </Modal>
}
export default memo(CreateCheatDetectModal)
