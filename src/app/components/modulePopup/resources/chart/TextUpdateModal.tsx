import { LanguageContext } from "@/app/context/languageContext";
import { createUuid } from "@/common";
import { textUpdateDefaultData } from "@/common/defaultData";
import { ModalProps, TextUpdateData } from "@/types/modalType";
import { Modal } from "antd"
import { memo, useContext } from "react"
interface TextUpdateModalProps extends ModalProps {
    data: TextUpdateData;
}
// 文本刷新弹窗
const TextUpdateModal = (props: TextUpdateModalProps) => {
    const text = useContext(LanguageContext);
    const { open, onCancel, onOk, data } = props
    const myOnok = () => {
        onOk({ ...textUpdateDefaultData, key: data?.key || createUuid() })
    }
    return <Modal
        open={open}
        onCancel={onCancel}
        onOk={myOnok}
        centered
        maskClosable={false}
        title={text.popupText357}
        okText={text.confirm}
        cancelText={text.cancel}
    >
        {text.popupText358}
    </Modal>
}
export default memo(TextUpdateModal)
