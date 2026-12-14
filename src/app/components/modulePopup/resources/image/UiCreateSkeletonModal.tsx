import { LanguageContext } from "@/app/context/languageContext";
import style from '@/app/components/modulePopup/page.module.scss';
import { createUuid, getInteger, getResourcebyIds } from "@/common";
import { createSkeletonDefaultData } from "@/common/defaultData";
import { CreateSkeletonData, EventItem, ImgSelectProps, ModalProps, ParentLayerOptions } from "@/types/modalType"
import { Button, Flex, Form, Input, Modal, Select, Slider, Switch, Tooltip, message } from "antd";
import { useForm } from "antd/es/form/Form";
import { memo, useContext, useEffect, useMemo, useState } from "react"
import { CloseCircleOutlined, QuestionCircleFilled } from "@ant-design/icons";
import classNames from "classnames";
import UITemplateModal from "@/app/components/editorContent/top/UITemplateModal";
import TimeInputNumer from "@/app/components/timeInputNumer";
import AppInputNumber from "@/app/components/appInputNumber";
import PreviewComponent from "../../commonComponent/PreviewComponent";
import { querySpineApi } from "@/app/api/spine";
import DraggableOrResize from "@/app/components/draggableOrResize/DraggableOrResize";
import axios from "axios";
import SetConditionModalByCode from "@/app/components/setConditionModalByCode";
import SpineOptionsModal from "@/app/components/spineOptionsModal";

interface UiCreateParticleModalProps extends ModalProps {
    parentLayerOptions: ParentLayerOptions;
    data: CreateSkeletonData;
    textStyleOptions: any[];
    previewList: EventItem[];
    partVarOptions: any[];
}
/**添加spine动画弹窗 */
function UiCreateSkeletonModal(props: UiCreateParticleModalProps) {
    const { open, onOk, data, onCancel, parentLayerOptions, textStyleOptions, previewList, partVarOptions } = props
    const text = useContext(LanguageContext);
    const [form] = useForm<CreateSkeletonData>()
    const { setFieldsValue, validateFields } = form
    const values = Form.useWatch([], form)
    const [spine, setSpine] = useState<ImgSelectProps | null>(null)
    const [spineOptionMode, setSpineOptionMode] = useState(-1)
    const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);

    const flag = 8

    useEffect(() => {
        console.log('spine', data)
        setFieldsValue({ ...data, key: data?.key || createUuid() })
        
        //旧数据兼容
        setFieldsValue({
            node: {
                active_condition: {
                    condition_func: (() => {
                        let code = typeof data?.node?.active_condition?.condition_func === 'string' ? data?.node?.active_condition?.condition_func : '';
                        if (!code) { code = typeof (data as any)?.node?.active_condition?.condition_func?.code === 'string' ? (data as any).node?.active_condition?.condition_func?.code : ''; }
                        if (!code) { code = typeof (data as any)?.node?.active_condition?.condition === 'string' ? (data as any).node?.active_condition?.condition : ''; }
                        return code
                    })()
                }
            }
        })

        const spineId = data?.skeleton?.res_id?.replace('$', '')
        if (spineId) {
            (async () => {
                try {
                    const data = await getResourcebyIds([spineId])
                    console.log(data, data[spineId], spineId)
                    if (data[spineId]?.spineId) {
                        setSpine({ ...data[spineId] })
                    } else {
                        message.error(text.popupText340)
                    }
                } catch (e) { console.error(e) }
            })()
        }

    }, [data, setFieldsValue, text.popupText340])
    /**表单占位 */
    const formHolder = useMemo(() => {
        return ['myType', 'key', ['skeleton', 'playDelay'], ['skeleton', 'res_id'], ['node', 'scale', 'y'], ['skeleton', 'skinData'], ['skeleton', 'animationData'], ['node', 'active_condition', 'condition_func']].map((item, i) => <Form.Item key={i} name={item} hidden noStyle><div /></Form.Item>)
    }, [])

    const myOnok = () => {
        if (!values) return
        if (!values.tab.name?.trim()) {
            return message.error(text.popupText326)
        }
        if (!values.skeleton.res_id) {
            return message.error(text.popupText337)
        }
        if (!values.skeleton.skinData.length) {
            return message.error(text.popupText338)
        }
        if (!values.skeleton.animationData.length) {
            return message.error(text.popupText339)
        }
        validateFields({ validateOnly: true }).then((formData) => {
            onOk(formData)
        })
    }

    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
    const showSetConditionModal = () => {
        setIsModalSetConditionFlag(true);
    };
    const myPreviewList = useMemo(() => {
        if (!values) return previewList
        let hasKey = false
        const list = previewList.map(item => {
            if (item.key === values.key) {
                hasKey = true
                item = { ...values }
            }
            return item
        })
        if (hasKey) return list
        return [...list, values]
    }, [previewList, values])
    const preview = useMemo(() => {
        if (!values || !spine) return null
        const width = spine.width * values.node.scale.x / 100
        const height = spine.height * values.node.scale.y / 100
        let myBoxStyle = {
            marginTop: `${-(values.transform.anchor.y * height)}px`,
            marginLeft: `${-(values.transform.anchor.x * width)}px`,
        }
        const myData = { ...values, transform: { anchor: { x: 0.5, y: 0.5 }, size: { width, height } } }
        console.log('myData', myData.transform)
        const dom = <DraggableOrResize
            myBoxStyle={myBoxStyle}
            myStyle={{
                backgroundImage: spine.url ? `url('${spine.url}')` : '',
                backgroundSize: '100% 100%',
                opacity: (values.skeleton.opacity / 100)
            }}
            data={myData}
            setData={(getData: any) => {
                const data = getData(myData)
                const scale = getInteger(data?.transform?.size?.width / spine.width * 100)
                setFieldsValue({ node: { position: { ...data?.node?.position }, scale: { x: scale, y: scale } } })
            }}
            myClassName='imageBox'
            draggableFlag
            isEqualResize
        >
        </DraggableOrResize>
        return dom
    }, [spine, values, setFieldsValue])

    return <><Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={myOnok}
        title={text.addSpineAnimate}
        width={1048}
        centered
        onCancel={onCancel}
        maskClosable={false}
    >
        <div className={classNames(style.modalContent, style.uiCreateParticleModal)}>
            <Form form={form} initialValues={createSkeletonDefaultData}>
                <Flex className={classNames(style.modalContent, style.flexContent, style.picContent)}>
                    <div className={style.left}>
                        <PreviewComponent
                            parentLayerOptions={parentLayerOptions}
                            textStyleOptions={textStyleOptions}
                            previewList={myPreviewList}
                            thatMyKey={values?.key}
                        >
                            {preview}
                        </PreviewComponent>
                        <div className={classNames(style.setUp, style.basicConfig)}>
                            {/* 基础设置 */}
                            <p className={style.subTitle}><span>{text.popupText4}</span></p>
                            <Flex>
                                <div className={style.setUpLeft}>
                                    {/* 对象名 */}
                                    <Form.Item required label={text.popupText26} name={['tab', 'name']}><Input maxLength={20} /></Form.Item>
                                    {/* 位置 */}
                                    <Form.Item className={`${style.location} relative`} label={text.location}>
                                        <Flex>
                                            <Form.Item noStyle name={['node', 'position', 'x']}><AppInputNumber className={classNames(style.myInput,'flex1')} suffix="px" /></Form.Item>
                                            <Form.Item noStyle name={['node', 'position', 'y']}><AppInputNumber className={'flex1'} suffix="px" /></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>X</div>
                                            <div className={`${style.tip}`}>Y</div>
                                        </Flex>
                                    </Form.Item>
                                    {/* 缩放比例 */}
                                    <Form.Item label={text.codeText3} name={['node', 'scale', 'x']}>
                                        <AppInputNumber min={0} max={99999} className={style.defaultInput} onChange={(y) => { setFieldsValue({ node: { scale: { y } } }) }} />
                                    </Form.Item>
                                    {/* 锚点 */}
                                    <Form.Item label={text.anchorPoint}>
                                        <Flex>
                                            <Form.Item noStyle name={['transform', 'anchor', 'x']}><AppInputNumber step={0.1} precision={1} max={9999} className={classNames(style.myInput,'flex1')}/></Form.Item>
                                            <Form.Item noStyle name={['transform', 'anchor', 'y']}><AppInputNumber step={0.1} precision={1} max={9999} className={'flex1'} /></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>X</div>
                                            <div className={`${style.tip}`}>Y</div>
                                        </Flex>
                                    </Form.Item>
                                </div>
                                <div className={style.setUpRight}>
                                    {/* spine动画选择 */}
                                    <Form.Item label={text.spineAnimate}>
                                        <Flex>
                                            <p className={classNames(style.imageName, 'ellipsis')}>{spine?.name}</p>
                                            <Button className={style.selectImage} onClick={() => { setIsModalUITemplateFlag(true) }}>{text.UIDemoBtn4}</Button>
                                        </Flex>
                                    </Form.Item>
                                    {/* 不透明度 */}
                                    <Form.Item label={text.codeText4}>
                                        <Flex>
                                            <Form.Item noStyle name={['skeleton', 'opacity']}><Slider className={style.smallSlider} min={0} max={100} /></Form.Item>
                                            <Form.Item noStyle name={['skeleton', 'opacity']}><AppInputNumber min={0} max={100} suffix='%' /></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>{'\u2003'}</div>
                                        </Flex>
                                    </Form.Item>
                                    {/* 层级 */}
                                    <Form.Item label={text.popupText27} name={['node', 'index']}><AppInputNumber max={999999} className={style.defaultInput} /></Form.Item>
                                </div>
                            </Flex>
                        </div>
                    </div>
                    <div className={style.right}>
                        {/* 动画设置 */}
                        <p className={style.subTitle}><span>{text.animateOption}</span></p>
                        {/* 选择皮肤 */}
                        <Form.Item label={text.selectSkin}>
                            <Button onClick={() => {
                                if (!spine?.id) return message.error(text.popupText334)
                                setSpineOptionMode(0)
                            }} className={classNames('w100p', 'ellipsis')}>{values?.skeleton?.skinData?.length ? values?.skeleton?.skinData.map(item => item.action_name).join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                        </Form.Item>
                        {/* 选择动作 */}
                        <Form.Item label={text.selectAction}>
                            <Button onClick={() => {
                                if (!spine?.id) return message.error(text.popupText334)
                                setSpineOptionMode(1)
                            }} className={classNames('w100p', 'ellipsis')}>{values?.skeleton?.animationData?.length ? values?.skeleton?.animationData.map(item => item).join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                        </Form.Item>
                        {/* 播放模式 */}
                        <Form.Item label={text.playMode} name={['skeleton', 'type']}>
                            <Select
                                className={'w100p'}
                                options={[{ value: 0, label: text.orderlyPlay }, { value: 1, label: text.unorderlyPlay }]}
                            />
                        </Form.Item>
                        {/* 播放延时 */}
                        <Form.Item label={text.delayPlay} ><TimeInputNumer className={'w100p'} value={(values?.skeleton?.playDelay / 1000) || 0} onChange={playDelay => setFieldsValue({ skeleton: { playDelay } })} /></Form.Item>
                        {/* 播放次数 */}

                        <Form.Item label={<><Tooltip title={text.popupText333}><QuestionCircleFilled style={{ fontSize: 16 }} /></Tooltip>{text.playCount}</>} name={['skeleton', 'loopCount']}><AppInputNumber className={'w100p'} min={-1} /></Form.Item>
                        {/* 播放速度 */}
                        <Form.Item label={text.playSpeed} name={['skeleton', 'timeScale']}><AppInputNumber className={'w100p'} min={0} /></Form.Item>
                        {/* 播放结束后销毁 */}
                        <Form.Item label={text.popupText356} name={['skeleton', 'destroyOnFinish']}><Switch /></Form.Item>
                        {/* 高级设置 */}
                        <p className={style.subTitle}><span>{text.popupText6}</span></p>
                        {/* 所属层 */}
                        <Form.Item label={text.popupText28} name={['in_node_name']}><Select className={'w100p'} options={parentLayerOptions} /></Form.Item>
                        <Flex>
                            {/* 水平翻转 */}
                            <Form.Item className='flexChild'>
                                <span className={style.label}>{text.codeText5}：</span>
                                <Form.Item noStyle name={['skeleton', 'horizontalFlip']}><Switch className={style.mySwitch} /></Form.Item>
                            </Form.Item>
                            {/* 垂直翻转 */}
                            <Form.Item className='flexChild'>
                                <span className={style.label}>{text.codeText6}：</span>
                                <Form.Item noStyle name={['skeleton', 'verticalFlip']}><Switch className={style.mySwitch} /></Form.Item>
                            </Form.Item>
                        </Flex>
                        <Form.Item label={text.popupText29} name={['node', 'active']}><Switch /></Form.Item>
                        {/* 出现条件 */}
                        <p className={style.subTitle}><span>{text.popupText181}</span></p>
                        <div style={{ position: 'relative' }}>
                            <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{values?.node?.active_condition?.condition_func || <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                            {data?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setFieldsValue({ node: { active_condition: { condition_func: '' } } }) }}><CloseCircleOutlined /></Button>}
                        </div>
                    </div>
                </Flex>
                {formHolder}
            </Form>
        </div>
    </Modal>
        {isModalUITemplateFlag && <UITemplateModal selectImg={async (data) => {
            setIsModalUITemplateFlag(false)
            if (data.spineId && data.spineId !== spine?.spineId) {
                setSpine(data);
                setFieldsValue({ skeleton: { res_id: '$' + data.spineId } })
                try {
                    const { data: resData } = await querySpineApi(data.spineId)
                    const { data: jsonData } = await axios.get(resData.jsonUrl)
                    if (jsonData?.skins instanceof Array && jsonData?.skins.length) {
                        setFieldsValue({ skeleton: { skinData: [{ action_name: jsonData.skins[0].name, upFunc: '' }] } })
                    } else {
                        const names = Object.keys(jsonData?.skins || {})
                        if (names.length) setFieldsValue({ skeleton: { skinData: [{ action_name: names[0], upFunc: '' }] } })
                    }
                } catch (e) { console.error(e) }
            }
        }} flag={flag} open={isModalUITemplateFlag} onOk={() => { setIsModalUITemplateFlag(false) }} onCancel={() => { setIsModalUITemplateFlag(false) }} />}
        {isModalSetConditionFlag && <SetConditionModalByCode code={values?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setFieldsValue({ node: { active_condition: { condition_func } } }); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}
        <SpineOptionsModal selectAnimateList={values?.skeleton?.animationData} onSelectAnimate={(animationData) => { setFieldsValue({ skeleton: { animationData } }); setSpineOptionMode(-1) }} selectSkinList={values?.skeleton?.skinData} onSelectSkin={(skinData) => { setFieldsValue({ skeleton: { skinData } }); setSpineOptionMode(-1) }} onCancel={() => { setSpineOptionMode(-1) }} spineId={spine?.spineId} partVarOptions={partVarOptions} mode={spineOptionMode} open={spineOptionMode === 0 || spineOptionMode === 1} />
    </>
}
export default memo(UiCreateSkeletonModal)
