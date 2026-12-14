import { LanguageContext } from "@/app/context/languageContext";
import style from '@/app/components/modulePopup/page.module.scss';
import { createSpecialSliderDefaultData, resourceDefaultData } from "@/common/defaultData";
import { ModulesProps, CreateSpecialSlider, ImgSelectProps } from "@/types/modalType";
import { Flex, Form, Input, Modal, Popover, Select, message } from "antd";
import { CSSProperties, useContext, useEffect, useMemo, useState } from "react";
import { createUuid, getResourcebyIds } from "@/common";
import PreviewComponent from "../../commonComponent/PreviewComponent";
import AppInputNumber from "@/app/components/appInputNumber";
import MyDraggable from "@/app/components/draggableOrResize/MyDraggable";
import { ExclamationCircleFilled } from "@ant-design/icons";
import classNames from "classnames";
import MyUpload from "@/app/components/myUpload";

/**环境设置滚动条 */
export default function VarDisplayModal(props: ModulesProps<CreateSpecialSlider> & { textStyleOptions: any[]; previewList: any[] }) {
    const text = useContext(LanguageContext);
    const { data, open, onOk, onCancel, parentLayerOptions, textStyleOptions, previewList } = props;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const [form] = Form.useForm<CreateSpecialSlider>()
    const { setFieldsValue } = form
    const myData = Form.useWatch([], form)
    // myData.transform.size.width
    const [myImageItem, setMyImageItem] = useState({
        /**背景图 */
        bgImg: resourceDefaultData,
        /**前景图 */
        ftImg: resourceDefaultData,
        /**按钮正常态 */
        btnN: resourceDefaultData,
        /**按钮悬停态 */
        btnH: resourceDefaultData,
        /**按钮点击态 */
        btnP: resourceDefaultData,
    })

    useEffect(() => {
        const thatData: CreateSpecialSlider = data
        setFieldsValue({ ...thatData, key: thatData?.key || createUuid() });
        //图片资源获取
        (async () => {
            const bgImg = thatData?.sprite?.res_id?.replace('$', '')
            const ftImg = thatData?.progress_sprite?.res_id?.replace('$', '')
            const btnN = thatData?.handle_button?.nRes_id?.replace('$', '')
            const btnH = thatData?.handle_button?.hRes_id?.replace('$', '')
            const btnP = thatData?.handle_button?.pRes_id?.replace('$', '')
            const res = await getResourcebyIds([bgImg, ftImg, btnN, btnH, btnP])
            res[bgImg] && setMyImageItem(old => ({ ...old, bgImg: res[bgImg] }))
            res[ftImg] && setMyImageItem(old => ({ ...old, ftImg: res[ftImg] }))
            res[btnN] && setMyImageItem(old => ({ ...old, btnN: res[btnN] }))
            res[btnH] && setMyImageItem(old => ({ ...old, btnH: res[btnH] }))
            res[btnP] && setMyImageItem(old => ({ ...old, btnP: res[btnP] }))
        })();
    }, [data, setFieldsValue])

    /**类型选择 */
    const typeOptions = useMemo(() => [
        { value: 'SliderType.BgMusic', label: text.bgMusic }, //背景音乐
        { value: 'SliderType.EffectMusic', label: text.sound }, //音效
        { value: 'SliderType.DialogSpeed', label: text.dialogSpeed }, //对话速度
        { value: 'SliderType.AutoSpeed', label: text.autoSpeed }, //对话切换间隔速度
    ], [text.autoSpeed, text.bgMusic, text.dialogSpeed, text.sound])

    const myPreviewList = useMemo(() => {
        if (!myData?.key) return previewList
        let hasKey = false
        const list = previewList.map(item => {
            if (item.key === myData.key) {
                hasKey = true
                item = { ...myData }
            }
            return item
        })
        if (hasKey) return list
        return [...list, myData]
    }, [previewList, myData])

    const onMyOk = () => {
        if (!myData?.slider_type) {
            return message.error(text.popupText345)
        }
        // console.log('数据', myData)
        onOk(myData)
    }
    const preview = useMemo(() => {
        if (!myData) return null
        const styleObj: CSSProperties = {
            marginLeft: - myData.transform.size.width * myData.transform.anchor.x,
            marginTop: - myData.transform.size.height * myData.transform.anchor.y,
        }
        const transform = myData.node.rotation.z ? `rotate(${myData.node.rotation.z}deg)` : ''
        const { btnN, ftImg, bgImg } = myImageItem
        const dom = <MyDraggable
            data={myData}
            setData={(fn: any) => {
                const data = fn(myData)
                setFieldsValue({ node: { position: { ...data?.node?.position } } })
            }}
            myClassName=""
            myBoxStyle={styleObj}
            myStyle={{ transform }}
            draggableFlag
        >
            {bgImg.url && <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, backgroundSize: '100% 100%', backgroundImage: `url(${bgImg.url})` }} />}
            {ftImg.url && <div style={{ position: 'absolute', width: '50%', height: '100%', top: 0, left: 0, backgroundSize: '200% 100%', backgroundImage: `url(${ftImg.url})` }} />}
            {btnN.id && <div style={{ position: 'absolute', width: btnN.width, height: btnN.height, top: '50%', left: '50%', transform: 'translate(-50%,-50%)', backgroundSize: '100% 100%', backgroundImage: `url(${btnN.url})` }} />}
        </MyDraggable>
        return dom
    }, [myData, myImageItem, setFieldsValue])

    const myImageSelect = (key: keyof typeof myImageItem, title: string) => {
        const data = myImageItem[key]
        const selectImg = (data: ImgSelectProps) => {
            let { id, width, height } = data
            setMyImageItem(old => ({ ...old, [key]: data }))
            id = id ? `$${id}` : ''
            key === 'bgImg' && setFieldsValue({ sprite: { res_id: id }, transform: { size: { width, height } } })
            key === 'ftImg' && setFieldsValue({ progress_sprite: { res_id: id } })
            key === 'btnN' && setFieldsValue({ handle_button: { nRes_id: id } })
            key === 'btnH' && setFieldsValue({ handle_button: { hRes_id: id } })
            key === 'btnP' && setFieldsValue({ handle_button: { pRes_id: id } })
        }
        return <Form.Item label={title} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
            <MyUpload imageItem={data} imgFlag={1} deleteImage={() => { selectImg({ ...data, id: '', url: '', name: '' }) }} setMyImageItemFlag={() => { }} selectImg={selectImg} >{text.uiText17}</MyUpload>
        </Form.Item>
    }

    const formHolder = useMemo(() => ['key', 'myType', ['sprite', 'res_id'], ['handle_button', 'nRes_id'], ['handle_button', 'pRes_id'], ['handle_button', 'hRes_id'], ['progress_sprite', 'res_id'], ['transform', 'size', 'width'], ['transform', 'size', 'height'], ['node', 'scale', 'x'], ['node', 'scale', 'y']].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    return <>
        <Modal
            okText={text.confirm}
            cancelText={text.cancel}
            open={open}
            onOk={onMyOk}
            centered
            onCancel={onCancel}
            title={text.specialSlider}
            width={1048}
            maskClosable={false}
        >
            <Form className={style.specialSlider} initialValues={createSpecialSliderDefaultData} form={form}>
                <Flex className={`${style.modalContent} ${style.flexContent} ${style.layerContent}`}>
                    <div className={style.left}>
                        <PreviewComponent
                            parentLayerOptions={parentLayerOptions}
                            textStyleOptions={textStyleOptions}
                            previewList={myPreviewList}
                            thatMyKey={myData?.key}
                        >
                            {preview}
                        </PreviewComponent>
                        {/* </div> */}
                        <div className={`${style.setUp} ${style.basicConfig}`}>
                            {/* 基础设置 */}
                            <p className={style.subTitle}><span>{text.popupText4}</span></p>
                            <Flex>
                                <div className={style.setUpLeft}>
                                    {/* 对象名 */}
                                    <Form.Item
                                        label={text.popupText26}
                                        required={true}
                                        rules={[{ required: true, message: '' }]}
                                        name={['tab', 'name']}
                                    >
                                        <Input maxLength={20} />
                                    </Form.Item>
                                    {/* 大小 */}
                                    {/* <Form.Item label={text.size}>
                                        <Form.Item noStyle name={['transform', 'size', 'width']}><AppInputNumber min={0} max={99999} className={`${style.smallInput} ${style.myInput}`} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        <Form.Item noStyle name={['transform', 'size', 'height']}><AppInputNumber min={0} max={99999} className={`${style.smallInput}`} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>{text.width}</div>
                                            <div className={`${style.tip}`}>{text.height}</div>
                                        </Flex>
                                    </Form.Item> */}
                                    {/* 位置 */}
                                    <Form.Item label={text.location}>
                                        <Flex>
                                            <Form.Item noStyle name={['node', 'position', 'x']}><AppInputNumber max={99999} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                            <Form.Item noStyle name={['node', 'position', 'y']}><AppInputNumber max={99999} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>X</div>
                                            <div className={`${style.tip}`}>Y</div>
                                        </Flex>
                                    </Form.Item>
                                </div>
                                <div className={style.setUpRight}>
                                    {/* 类型 */}
                                    <Form.Item
                                        label={<>{myData?.slider_type === 'SliderType.AutoSpeed' && <Popover content={text.popupText346}><ExclamationCircleFilled style={{ marginRight: 4 }} /></Popover>}{text.type}</>}
                                        required={true}
                                        name={['slider_type']}
                                    >
                                        <Select labelRender={(props) => <Flex justify="center">{props.value ? props.label || props.value : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Flex>} options={typeOptions} />
                                    </Form.Item>
                                    {/* 锚点 */}
                                    <Form.Item label={text.anchorPoint}>
                                        <Flex>
                                            <Form.Item noStyle name={['transform', 'anchor', 'x']}><AppInputNumber precision={1} step={0.1} max={99999} maxLength={5} className={classNames(style.myInput, 'flex1')}></AppInputNumber></Form.Item>
                                            <Form.Item noStyle name={['transform', 'anchor', 'y']}><AppInputNumber precision={1} step={0.1} max={99999} maxLength={5} className={'flex1'}></AppInputNumber></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>X</div>
                                            <div className={`${style.tip}`}>Y</div>
                                        </Flex>
                                    </Form.Item>
                                </div>
                            </Flex>
                        </div>
                    </div>
                    <div className={style.right}>
                        <p className={style.subTitle}><span>{text.popupText4}</span></p>

                        {/* 层级 */}
                        <Form.Item label={text.popupText27} name={['node', 'index']}>
                            <AppInputNumber max={999999} className={'w100p'} maxLength={5} />
                        </Form.Item>
                        {/* 所属层 */}
                        <Form.Item label={text.popupText28} name='in_node_name'>
                            <Select className={'w100p'} options={parentLayerOptions} />
                        </Form.Item>
                        {/* 旋转角度 */}
                        <Form.Item label={text.popupText243} name={['node', 'rotation', 'z']}>
                            <AppInputNumber suffix='°' />
                        </Form.Item>
                        {/* 设置条图片 */}
                        <p className={style.subTitle}><span>{text.uiFormTitle7}</span></p>
                        {myImageSelect('bgImg', text.popupText191)}
                        {myImageSelect('ftImg', text.popupText190)}
                        {/* 设置条按钮 */}
                        <p className={style.subTitle}><span>{text.uiFormTitle8}</span></p>
                        {myImageSelect('btnN', text.popupText45)}
                        {myImageSelect('btnH', text.popupText290)}
                        {myImageSelect('btnP', text.popupText46)}
                    </div>

                </Flex>
                {formHolder}
            </Form>
        </Modal>
    </>
}