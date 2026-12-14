import { LanguageContext } from "@/app/context/languageContext";
import { createUuid } from "@/common";
import { videoControlDefaultData } from "@/common/defaultData";
import { ModalProps, VideoControlData } from "@/types/modalType";
import { Form, Modal, Select } from "antd"
import { memo, useContext, useEffect, useMemo } from "react"

interface VideoControlModalProps extends Pick<ModalProps, 'onOk' | 'onCancel' | 'open'> {
    data: VideoControlData;
}
/**视频操作弹窗 */
const VideoControlModal = (props: VideoControlModalProps) => {
    const text = useContext(LanguageContext);
    const { data, onOk, open, onCancel } = props;
    const [form] = Form.useForm<VideoControlData>()
    const { setFieldsValue, validateFields } = form

    useEffect(() => {
        setFieldsValue({ ...data })
        !data?.key && setFieldsValue({ key: createUuid() })
    }, [data, setFieldsValue])

    const formHolder = useMemo(() => ['key'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    const typeOptions = useMemo(() => [
        { value: 'video_resumeAll', label: text.videoResumeAll },
        { value: 'video_pauseAll', label: text.videoPauseAll },
    ], [text.videoResumeAll, text.videoPauseAll])

    const onMyOk = async () => {
        const formData = await validateFields({ validateOnly: true })
        // console.log('视频操作',formData)
        onOk(formData)
    }
    return <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.videoControl}
        width={400}
        maskClosable={false}
    >
        <Form form={form} initialValues={videoControlDefaultData}>
            <Form.Item name='myType' label={text.dataBtn14}><Select options={typeOptions} /></Form.Item>
            {formHolder}
        </Form>
    </Modal>
}
export default memo(VideoControlModal)