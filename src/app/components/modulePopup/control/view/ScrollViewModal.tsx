import { LanguageContext } from "@/app/context/languageContext";
import style from '../../page.module.scss';
import { ScrollViewProps, ScrollViewData, EventItem } from "@/types/modalType";
import { Col, Flex, Form, Input, Modal, Radio, Row, Select, Switch } from "antd"
import { useContext, useEffect, useMemo, useState } from "react";
import DraggableOrResize from "@/app/components/draggableOrResize/DraggableOrResize";
import { scrollViewDefaultData } from "@/common/defaultData";
import { createUuid, getInteger, isNotEmptyObject } from "@/common";
import ScrollPreview from "@/app/components/scrollPreview";
import PreviewComponent from "../../commonComponent/PreviewComponent";
import AppInputNumber from "@/app/components/appInputNumber";
import classNames from "classnames";

export default function ScrollViewModal(props: ScrollViewProps<ScrollViewData>) {
    const { parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel } = props;
    const myParentLayerOptions = useMemo(() => props.parentLayerOptions.filter(item => item.data?.myType !== 'ScrollView'), [props.parentLayerOptions])
    const [form] = Form.useForm<ScrollViewData>()
    const { setFieldsValue } = form
    const myData = Form.useWatch([], form)
    const [myPreviewList, setMyPreviewList] = useState(previewList);

    const thatMyKey = useMemo(() => {
        return myData?.key
    }, [myData?.key]);
    useEffect(() => {
        if (data && isNotEmptyObject(data) && data.key) {
            const thatData = data as ScrollViewData;
            setFieldsValue({ ...thatData })
            let horizontalMode = !thatData?.content_pos?.position?.x ? 'center' : ''
            let verticalMode = !thatData?.content_pos?.position?.y ? 'center' : ''
            const horizontalDifference = getInteger((thatData?.content_Tf?.size?.width - thatData?.transform?.size?.width) / 2);
            const verticalDifference = getInteger((thatData?.content_Tf?.size?.height - thatData?.transform?.size?.height) / 2);
            if (!horizontalMode && horizontalDifference) {
                horizontalDifference === thatData?.content_pos?.position?.x && (horizontalMode = 'left');
                (- horizontalDifference) === thatData?.content_pos?.position?.x && (horizontalMode = 'right')
            }
            if (!verticalMode && verticalDifference) {
                verticalDifference === thatData?.content_pos?.position?.y && (verticalMode = 'top');
                (- verticalDifference) === thatData?.content_pos?.position?.y && (verticalMode = 'bottom')
            }
            horizontalMode && setHorizontalMode(horizontalMode)
            verticalMode && setVerticalMode(verticalMode)
        } else {
            setFieldsValue({
                ...scrollViewDefaultData,
                tab: {
                    name: data.tab?.name || 'scrollView',
                },
                key: createUuid()
            })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data])
    const text = useContext(LanguageContext);

    const onMyOk = () => {
        onOk(myData)
    }
    const horizontalList = useMemo(() => [
        { value: 'left', label: text.popupText34 },
        { value: 'center', label: text.popupText35 },
        { value: 'right', label: text.popupText36 }
    ], [text.popupText34, text.popupText35, text.popupText36])
    const [horizontalMode, setHorizontalMode] = useState(horizontalList[0].value)

    const verticalList = useMemo(() => [
        { value: 'top', label: text.popupText37 },
        { value: 'center', label: text.popupText35 },
        { value: 'bottom', label: text.popupText38 }
    ], [text.popupText35, text.popupText37, text.popupText38])
    const [verticalMode, setVerticalMode] = useState(verticalList[1].value)

    useEffect(() => {
        if (!myData) return
        const horizontalDifference = getInteger((myData.content_Tf.size.width - myData.transform.size.width) / 2)

        horizontalMode === 'center' && myData.content_pos.position.x !== 0 && setFieldsValue({ content_pos: { position: { x: 0 } } })
        horizontalMode === 'left' && myData.content_pos.position.x !== horizontalDifference && setFieldsValue({ content_pos: { position: { x: horizontalDifference } } })
        horizontalMode === 'right' && myData.content_pos.position.x !== -horizontalDifference && setFieldsValue({ content_pos: { position: { x: -horizontalDifference } } })

        const verticalDifference = getInteger((myData.content_Tf.size.height - myData.transform.size.height) / 2)

        verticalMode === 'center' && myData.content_pos.position.y !== 0 && setFieldsValue({ content_pos: { position: { y: 0 } } })
        verticalMode === 'top' && myData.content_pos.position.y !== verticalDifference && setFieldsValue({ content_pos: { position: { y: verticalDifference } } })
        verticalMode === 'bottom' && myData.content_pos.position.y !== -verticalDifference && setFieldsValue({ content_pos: { position: { y: -verticalDifference } } })
    }, [myData, horizontalMode, verticalMode, setFieldsValue])

    useEffect(() => { }, [myData, horizontalMode, verticalMode])

    const formHolder = useMemo(() => ['key', 'myType', ['tab', 'com_type'], ['node', 'layer'], ['node', 'position', 'z'], ['content_pos', 'position', 'x'], ['content_pos', 'position', 'y'], ['content_pos', 'position', 'z']].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    useEffect(() => {
        let thatPreviewList: EventItem[] = [];
        // console.log('-----myData---:', myData, form);
        if (data && isNotEmptyObject(data) && data.key) {
            thatPreviewList = [...previewList].map(item => {
                if (item.key === myData?.key) {
                    item = { ...myData }
                }
                return item
            })
        } else {
            if (!myData) {
                thatPreviewList = [...previewList, { ...scrollViewDefaultData, key: createUuid() }];
            } else {
                thatPreviewList = [...previewList, myData];
            }

        }

        console.log('-------newList: ', thatPreviewList);
        setMyPreviewList(thatPreviewList);
    }, [data, myData?.key, myData?.in_node_name, previewList]);

    return <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.viewBtn1}
        width={1048}
        maskClosable={false}
    >
        <Form initialValues={scrollViewDefaultData} form={form}>
            <Flex className={`${style.modalContent} ${style.flexContent} ${style.layerContent}`}>
                <div className={style.left}>
                    <PreviewComponent
                        parentLayerOptions={parentLayerOptions}
                        textStyleOptions={textStyleOptions}
                        previewList={myPreviewList}
                        thatMyKey={thatMyKey}
                    >
                        {myData && <DraggableOrResize
                            myBoxStyle={{
                                marginTop: `${-((myData?.transform?.anchor?.y * myData?.transform?.size?.height) || 0)}px`,
                                marginLeft: `${(-(myData?.transform?.anchor?.x * myData?.transform?.size?.width) || 0)}px`,
                            }}
                            data={myData}
                            setData={(getData: any) => {
                                const data = getData(myData)
                                setFieldsValue({ transform: { size: data.transform.size }, node: { position: data.node.position } })
                            }}
                            myClassName='layerBox'
                            draggableFlag={true}
                        >
                            <ScrollPreview scale={1} node={myData} />
                        </DraggableOrResize>}
                    </PreviewComponent>

                    <div className={`${style.setUp} ${style.basicConfig}`}>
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
                                {/* 位置 */}
                                <Form.Item label={text.location}>
                                    <Flex>
                                        <Form.Item noStyle name={['node', 'position', 'x']}><AppInputNumber changeOnWheel max={99999} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        <Form.Item noStyle name={['node', 'position', 'y']}><AppInputNumber changeOnWheel max={99999} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                    </Flex>
                                    <Flex className={style.groupTip}>
                                        <div className={`${style.tip}`}>X</div>
                                        <div className={`${style.tip}`}>Y</div>
                                    </Flex>
                                </Form.Item>
                                {/* 可视范围 */}
                                <Form.Item label={text.popupText265}>
                                    <Flex>
                                        <Form.Item noStyle name={['transform', 'size', 'width']}><AppInputNumber changeOnWheel max={99999} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        <Form.Item noStyle name={['transform', 'size', 'height']}><AppInputNumber changeOnWheel max={99999} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                    </Flex>
                                    <Flex className={style.groupTip}>
                                        <div className={`${style.tip}`}>{text.width}</div>
                                        <div className={`${style.tip}`}>{text.height}</div>
                                    </Flex>
                                </Form.Item>
                                <Row><Col offset={6}><div className="desc" style={{ margin: 0, padding: 0 }}>*{text.popupText267}</div></Col></Row>
                            </div>
                            <div className={style.setUpRight}>
                                {/* 层级 */}
                                <Form.Item label={text.popupText27} name={['node', 'index']}>
                                    <AppInputNumber max={999999} className={style.defaultInput} maxLength={5} />
                                </Form.Item>
                                {/* 锚点 */}
                                <Form.Item label={text.anchorPoint}>
                                    <Flex>
                                        <Form.Item noStyle name={['transform', 'anchor', 'x']}><AppInputNumber changeOnWheel precision={1} step={0.1} max={99999} maxLength={5} className={classNames(style.myInput, 'flex1')}></AppInputNumber></Form.Item>
                                        <Form.Item noStyle name={['transform', 'anchor', 'y']}><AppInputNumber changeOnWheel precision={1} step={0.1} max={99999} maxLength={5} className={'flex1'}></AppInputNumber></Form.Item>
                                    </Flex>
                                    <Flex className={style.groupTip}>
                                        <div className={`${style.tip}`}>X</div>
                                        <div className={`${style.tip}`}>Y</div>
                                    </Flex>
                                </Form.Item>
                                {/* 内容范围 */}
                                <Form.Item label={text.popupText266}>
                                    <Flex>
                                        <Form.Item noStyle name={['content_Tf', 'size', 'width']}><AppInputNumber changeOnWheel max={99999} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        <Form.Item noStyle name={['content_Tf', 'size', 'height']}><AppInputNumber changeOnWheel max={99999} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                    </Flex>
                                    <Flex className={style.groupTip}>
                                        <div className={`${style.tip}`}>{text.width}</div>
                                        <div className={`${style.tip}`}>{text.height}</div>
                                    </Flex>
                                </Form.Item>
                                <Row><Col offset={6}><div className="desc" style={{ margin: 0, padding: 0 }}>*{text.popupText268}</div></Col></Row>
                            </div>
                        </Flex>
                    </div>
                </div>
                <div className={style.right}>
                    <div>
                        <p className={style.subTitle}><span>{text.popupText6}</span></p>
                        {/* 所属层 */}
                        <Form.Item label={text.popupText28} name='in_node_name'>
                            <Select
                                className={'w100p'}
                                options={myParentLayerOptions}
                            />
                        </Form.Item>
                        {/* 是否可见 */}
                        <Form.Item label={text.popupText29} name={['node', 'active']}><Switch /></Form.Item>
                        {/* 水平滚动 */}
                        <Form.Item label={text.popupText263} name={['scrollView', 'horizontal']}><Switch /></Form.Item>
                        {/* 垂直滚动 */}
                        <Form.Item label={text.popupText264} name={['scrollView', 'vertical']}><Switch /></Form.Item>
                        {/* 内容默认状态 */}
                        <p className={style.subTitle}><span>{text.popupText275}</span></p>
                        <Form.Item label={text.popupText39} labelCol={{span:24}} wrapperCol={{span:24}}>
                            <Radio.Group value={horizontalMode} onChange={(e) => { setHorizontalMode(e.target.value) }} options={horizontalList} optionType="button" buttonStyle="solid" />
                        </Form.Item>
                        <Form.Item label={text.popupText40} labelCol={{span:24}} wrapperCol={{span:24}}>
                            <Radio.Group value={verticalMode} onChange={(e) => { setVerticalMode(e.target.value) }} options={verticalList} optionType="button" buttonStyle="solid" />
                        </Form.Item>
                    </div>
                </div>
            </Flex>
            {formHolder}
        </Form>
    </Modal>
}