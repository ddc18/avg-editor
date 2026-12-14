import { LanguageContext } from "@/app/context/languageContext";
import { useAppSelector } from "@/lib/hooks";
import { ExclamationCircleFilled } from "@ant-design/icons";
import { Flex, Modal } from "antd"
import { useContext } from "react";

function ToLoginModal() {
    const text = useContext(LanguageContext);
    const info = useAppSelector(state => state.info);
    const { loginExpired, initError } = info

    if (loginExpired.expired || initError) {
        let okText, cancelText, content = '';
        if (initError) {
            okText = text.login
            cancelText = text.refresh
            content = text.popupText287
        }
        if (loginExpired.expired) {
            okText = loginExpired.notOwner ? text.popupText277 : text.login
            cancelText = loginExpired.notOwner ? text.popupText278 : text.popupText261
            content = loginExpired.notOwner ? text.popupText276 : text.popupText259
        }
        return <Modal
            title={text.tip}
            open
            onOk={() => {
                const url = process.env.NEXT_PUBLIC_PLATFORMLINK ||''
                window.open(url)
            }}
            centered
            onCancel={() => { window.location.reload() }}
            closable={false}
            maskClosable={false}
            okText={okText}
            cancelText={cancelText}
        >
            <Flex align="center"><ExclamationCircleFilled style={{ color: '#FAAD14', fontSize: 22, marginRight: 8 }} />{content}</Flex>
        </Modal>
    }

    return null
}
export default ToLoginModal