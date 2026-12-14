import { LanguageContext } from "@/app/context/languageContext";
import style from '@/app/components/modulePopup/page.module.scss';
import { varDisplayDefaultData } from "@/common/defaultData";
import { ModulesProps, ScrollViewData, VarDisplayData, VarOperationDataChildren, EventItem, AddLayerData } from "@/types/modalType";
import { Button, Dropdown, Flex, Form, Input, MenuProps, Modal, Radio, Select, Switch, message } from "antd";
import { CSSProperties, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LineHeightOptions } from '@/common/config';
import { CaretDownFilled, CloseCircleOutlined } from "@ant-design/icons";
import AlignIcon from '@/../public/images/align_to_left.png';
import Image from "next/image";
import SelectVarModal from "../../commonModal/SelectVarModal";
import SelectArrModal from "../../commonModal/SelectArrModal";
import { createUuid, initVarOrArr, isNotEmptyObject, } from "@/common";
import DraggableOrResize from "@/app/components/draggableOrResize/DraggableOrResize";
import { useAppSelector } from "@/lib/hooks";
import PreviewComponent from "../../commonComponent/PreviewComponent";
import AppInputNumber from "@/app/components/appInputNumber";
import SetConditionModalByCode from "@/app/components/setConditionModalByCode";
import classNames from "classnames";
/**变量显示控件 */
export default function VarDisplayModal(props: ModulesProps<VarDisplayData> & { partVarOptions: any[]; textStyleOptions: any[]; previewList: any[] }) {
    const config = useAppSelector(state => state.config)
    const text = useContext(LanguageContext);
    const { data, open, onOk, onCancel, parentLayerOptions, textStyleOptions, partVarOptions, previewList } = props;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const [form] = Form.useForm<VarDisplayData>()
    const { setFieldsValue } = form
    const myData = Form.useWatch([], form)
    const [varMode, setVarMode] = useState(true)
    const [myPreviewList, setMyPreviewList] = useState(previewList);

    const opreationOptions = [
        { value: '', label: text.not },
        { value: '+', label: '+' },
        { value: '-', label: '-' },
        { value: '*', label: '*' },
        { value: '/', label: '/' },
        { value: '%', label: '%' },
    ]

    const thatMyKey = useMemo(() => {
        return myData?.key
    }, [myData?.key]);
    const varStringToObject = useCallback((str: string, operation: string): VarOperationDataChildren => {
        const strArr = str.split('.')
        console.log('strArr', strArr)
        if (strArr[0] === 'win') {
            if (strArr[1] === 'var_sample' || strArr[1] === 'var_forever') {
                return { operation, type: 1, typeGroup: strArr[2] || '', typeKey: strArr[3] || '', varTypeName: strArr[1] === 'var_sample' ? "1" : "2", }
            }
            if (strArr[1] === 'array_forever' || strArr[1] === 'array_sample') {
                console.log('strArr.slice(2).join()', strArr.slice(2).join('.'))
                const regex = /^(.+)\[(.+)\]$/;
                const match = strArr.slice(2).join('.').match(regex);
                if (match?.[1] && match?.[2]) {
                    return { operation, type: 2, typeGroup: match[1], typeKey: `${Number(match[2])}` !== 'NaN' ? Number(match[2]) : match[2], varTypeName: strArr[1] === 'array_sample' ? "1" : "2" }
                }
            }
        }
        if (str && `${Number(str)}` !== 'NaN') {
            return { operation, type: 3, typeGroup: '', typeKey: Number(str), varTypeName: "1", }
        }
        return { operation, type: 1, typeGroup: '', typeKey: str, varTypeName: "3", }
    }, [])

    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

    const handleSetConditionCancel = () => {
        setIsModalSetConditionFlag(false);
    };

    const showSetConditionModal = () => {
        setIsModalSetConditionFlag(true);
    };

    useEffect(() => {
        if (data && isNotEmptyObject(data) && data.key) {
            console.log('变量显示控件传入', data)
            setFieldsValue({ ...data })

            //旧数据兼容
            let varUpFunc = (() => {
                let code = typeof data?.varUpFunc === 'string' ? data.varUpFunc : '';
                if (!code) { code = typeof (data as any)?.varUpFunc?.code === 'string' ? (data as any).varUpFunc.code : ''; }
                if (!code) { code = typeof (data as any)?.bindFunc?.upAny === 'string' ? (data as any).bindFunc.upAny : ''; }
                return code
            })()
            const condition_func = (() => {
                let code = typeof data?.node?.active_condition?.condition_func === 'string' ? data?.node?.active_condition?.condition_func : '';
                if (!code) { code = typeof (data as any)?.node?.active_condition?.condition_func?.code === 'string' ? (data as any).node?.active_condition?.condition_func?.code : ''; }
                if (!code) { code = typeof (data as any)?.node?.active_condition?.condition === 'string' ? (data as any).node?.active_condition?.condition : ''; }
                return code
            })()

            setFieldsValue({ node: { active_condition: { condition_func } } })
            setFieldsValue({ varUpFunc })

            try {
                let upAny = varUpFunc
                upAny = upAny.replace(/\s/g, '')
                if (upAny) {
                    const regex = /[\\+\-\\*/%]{1}/g
                    let indexArr = []; // 存放运算符的索引
                    let matches;
                    while ((matches = regex.exec(upAny)) !== null) {
                        indexArr.push(matches.index);
                    }
                    const arr: VarOperationDataChildren[] = []
                    indexArr.forEach((item, i) => {
                        const operation = upAny.slice(item, item + 1)
                        if (i === 0) {
                            arr.push(varStringToObject(upAny.slice(0, item), operation))
                        } else {
                            arr.push(varStringToObject(upAny.slice(indexArr[i - 1] + 1, item), operation))
                        }
                    })
                    arr.push(varStringToObject(indexArr.length ? upAny.slice(indexArr[indexArr.length - 1] + 1) : upAny, ''))
                    setVarMode((arr.length === 1 && arr[0].type === 1) ? true : false)
                    setVarOperation(arr)
                }
            } catch (e) {
                console.error(e)
            }
        } else {
            setFieldsValue({
                ...varDisplayDefaultData,
                tab: {
                    name: data.tab?.name || 'varDisplayText'
                },
                key: createUuid()
            })
        }
    }, [data, varStringToObject, setFieldsValue])
    useEffect(() => {
        let thatPreviewList: EventItem[] = [];

        if (data && isNotEmptyObject(data) && data.key) {
            thatPreviewList = [...previewList].map(item => {
                if (item.key === myData?.key) {
                    item = { ...myData }
                }
                return item
            })
        } else {
            if (!myData) {
                thatPreviewList = [...previewList, { ...varDisplayDefaultData, key: createUuid() }];
            } else {
                thatPreviewList = [...previewList, myData];
            }
        }

        console.log('-------newList: ', thatPreviewList);
        setMyPreviewList(thatPreviewList);
    }, [data, myData, previewList]);

    const textOptions = useMemo(() => {
        return [{ value: 'global_text', label: text.popupText41 }, ...textStyleOptions]
    }, [textStyleOptions, text.popupText41])
    const horizontalMenu = useMemo<MenuProps>(() => ({
        items: [
            { key: 'HorizontalTextAlignment.LEFT', label: text.popupText34 },
            { key: 'HorizontalTextAlignment.CENTER', label: text.popupText35 },
            { key: 'HorizontalTextAlignment.RIGHT', label: text.popupText36 }
        ].map(item => ({ ...item, disabled: item.key === myData?.label?.horizontalAlign })),
        onClick: (item) => {
            setFieldsValue({ label: { horizontalAlign: item.key } })
        }
    }), [myData?.label?.horizontalAlign, setFieldsValue, text.popupText34, text.popupText35, text.popupText36])

    const verticalMenu = useMemo<MenuProps>(() => ({
        items: [
            { key: 'VerticalTextAlignment.TOP', label: text.popupText37 },
            { key: 'VerticalTextAlignment.CENTER', label: text.popupText35 },
            { key: 'VerticalTextAlignment.BOTTOM', label: text.popupText38 }
        ].map(item => ({ ...item, disabled: item.key === myData?.label?.verticalAlign })),
        onClick: (item) => {
            setFieldsValue({ label: { verticalAlign: item.key } })
        }
    }), [myData?.label?.verticalAlign, setFieldsValue, text.popupText35, text.popupText37, text.popupText38])
    const getNewVarOperation = () => ({
        type: 1,
        typeKey: '',
        operation: '',
        typeGroup: '',
        // valueType: 1,
        varTypeName: '1'
    })
    const [varOperationList, setVarOperation] = useState<VarOperationDataChildren[]>([getNewVarOperation()])
    useEffect(() => {
        setFieldsValue({ varUpFunc: varOperationList.some(item => item.typeKey === '') ? '' : varOperationList.map(item => initVarOrArr(item) + item.operation).join('') })
        if (varOperationList[varOperationList.length - 1]?.operation !== '') {
            return setVarOperation(list => [...list, getNewVarOperation()])
        }
        const index = varOperationList.findIndex(item => item.operation === '')
        if (index !== -1 && index !== varOperationList.length - 1) {
            return setVarOperation(list => list.slice(0, index + 1))
        }
    }, [varOperationList, setFieldsValue])
    function varOprationChange(data: Partial<VarOperationDataChildren>, index: number, clear?: boolean) {
        const nData = { ...(clear ? { ...getNewVarOperation() } : varOperationList[index]), ...data }
        if (clear && varOperationList[index]?.operation) { nData.operation = varOperationList[index].operation }
        setVarOperation(list => list.map((item, i) => i === index ? { ...nData } : item))
    }
    const [selectIndex, setSelectIndex] = useState(-1);

    const typeOptions = [
        { value: 1, label: text.dataBtn1 },//变量
        { value: 2, label: text.dataBtn2 },//数组
        { value: 3, label: text.popupText79 },//固定值
    ];

    const showVarSelectModal = varOperationList[selectIndex]?.type === 1
    const showArrSelectModal = varOperationList[selectIndex]?.type === 2
    const closeSelectModal = () => setSelectIndex(-1)

    const onVarSelect = (data: any) => {
        varOprationChange(data, selectIndex)
        closeSelectModal()
    }

    const onMyOk = () => {
        if (!myData?.varUpFunc) {
            message.error(text.message19);
            return false;
        }
        onOk(myData)
    }
    const preview = useMemo(() => {
        if (!myData) return null
        const styleObj: CSSProperties = {
            overflow: 'hidden',
            position: 'absolute',
            left: 0,
            width: '100%',
            maxHeight: '100%',
            lineHeight: myData?.label?.spacing
        }
        myData?.label?.horizontalAlign === 'HorizontalTextAlignment.LEFT' && (styleObj.textAlign = 'left')
        myData?.label?.horizontalAlign === 'HorizontalTextAlignment.CENTER' && (styleObj.textAlign = 'center')
        myData?.label?.horizontalAlign === 'HorizontalTextAlignment.RIGHT' && (styleObj.textAlign = 'right')

        myData?.label?.verticalAlign === 'VerticalTextAlignment.TOP' && (styleObj.top = 0)
        if (myData?.label?.verticalAlign === 'VerticalTextAlignment.CENTER') { styleObj.top = '50%'; styleObj.transform = 'translateY(-50%)' }
        myData?.label?.verticalAlign === 'VerticalTextAlignment.BOTTOM' && (styleObj.bottom = 0)

        const index = textOptions.findIndex(item => item.value === myData?.label?.style)
        if (index !== -1) {
            const textData = index === 0 ? config.textBoxTextData : textOptions[index]
            styleObj.fontWeight = textData?.bold ? 'bold' : 'normal';
            styleObj.color = textData?.color
            styleObj.fontStyle = textData?.italic ? 'italic' : 'normal';
            styleObj.fontSize = textData?.fontSize;
            styleObj.fontFamily = textData?.font;
            (textData?.shadowPos?.x || textData?.shadowPos?.y) && (styleObj.textShadow = `${textData?.shadowColor} ${textData?.shadowPos?.x}px ${textData?.shadowPos?.y}px`)
            textData?.strokeWidth && (styleObj.WebkitTextStroke = `${textData?.strokeWidth}px ${textData?.strokeColor}`)
        }
        const layer = parentLayerOptions?.find(item => item.value === myData?.in_node_name);
        let myBoxStyle = {
            marginTop: `${-(myData.transform.anchor.y * myData.transform.size.height)}px`,
            marginLeft: `${-(myData.transform.anchor.x * myData.transform.size.width)}px`,
            top: `50%`,
            left: `50%`
        }

        if (layer) {
            const thatData = layer.data as AddLayerData | ScrollViewData;

            myBoxStyle.top = `${thatData.transform.anchor.y * 100}%`;
            myBoxStyle.left = `${thatData.transform.anchor.x * 100}%`;
        }
        const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)` : ''

        const dom = <DraggableOrResize
            myBoxStyle={myBoxStyle}
            data={myData}
            setData={(getData: any) => {
                setFieldsValue(getData(myData))
            }}
            myClassName=''
            draggableFlag={true}
            isEqualResize={false}
            myStyle={{ transform }}
        >
            <div style={{ position: 'relative', width: '100%', height: '100%' }}><div style={styleObj}>0000</div></div>
        </DraggableOrResize>

        return dom
    }, [myData, parentLayerOptions, setFieldsValue, textOptions, config])

    const formHolder = useMemo(() => ['key', 'myType', ['label', 'global_style_name'], ['label', 'horizontalAlign'], ['label', 'verticalAlign'], ['varUpFunc'], ['node', 'position', 'z'], ['node', 'active_condition', 'condition_func']].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

    return <>
        <Modal
            okText={text.confirm}
            cancelText={text.cancel}
            open={open}
            onOk={onMyOk}
            centered
            onCancel={onCancel}
            title={text.common2Btn4}
            width={1048}
            maskClosable={false}
        >
            <Form className={style.varDisplayContent} initialValues={varDisplayDefaultData} form={form}>
                <Flex className={`${style.modalContent} ${style.flexContent} ${style.layerContent}`}>
                    <div className={style.left}>
                        <PreviewComponent
                            parentLayerOptions={parentLayerOptions}
                            textStyleOptions={textStyleOptions}
                            previewList={myPreviewList}
                            thatMyKey={thatMyKey}
                        >
                            {preview}
                        </PreviewComponent>
                        {/* </div> */}
                        <div className={`${style.setUp} ${style.basicConfig}`}>
                            <p className={style.subTitle}><span>{text.popupText5}</span></p>
                            <Flex>
                                <div className={style.setUpLeft}>
                                    {/* 大小 */}
                                    <Form.Item label={text.size}>
                                        <Flex>
                                            <Form.Item noStyle name={['transform', 'size', 'width']}><AppInputNumber min={0} max={99999} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                            <Form.Item noStyle name={['transform', 'size', 'height']}><AppInputNumber min={0} max={99999} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber></Form.Item>
                                        </Flex>
                                        <Flex className={style.groupTip}>
                                            <div className={`${style.tip}`}>{text.width}</div>
                                            <div className={`${style.tip}`}>{text.height}</div>
                                        </Flex>
                                    </Form.Item>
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
                                    {/* 行距 */}
                                    <Form.Item label={text.lineHeight} name={['label', 'spacing']}>
                                        <Select className={'w100p'} options={LineHeightOptions} />
                                    </Form.Item>
                                </div>
                                <div className={style.setUpRight}>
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
                                    {/* 文本 */}
                                    <Form.Item label={text.text}>
                                        <Flex className={`${style.item}`}>
                                            <Dropdown menu={horizontalMenu} trigger={['click']}>
                                                <Flex title={text.popupText39} align="center" style={{ cursor: 'pointer' }}>
                                                    <Image width={20} height={20} src={AlignIcon.src} alt="#" />
                                                    <CaretDownFilled className={style.downIcon} />
                                                </Flex>
                                            </Dropdown>
                                            <Dropdown menu={verticalMenu} trigger={['click']}>
                                                <Flex title={text.popupText39} align="center" style={{ cursor: 'pointer', marginLeft: 10 }}>
                                                    <Image width={20} height={20} src={AlignIcon.src} alt="#" style={{ transform: 'rotate(90deg)' }} />
                                                    <CaretDownFilled className={style.downIcon} />
                                                </Flex>
                                            </Dropdown>
                                        </Flex>
                                    </Form.Item>
                                </div>
                            </Flex>
                        </div>
                    </div>
                    <div className={style.right}>
                        <p className={style.subTitle}><span>{text.popupText4}</span></p>
                        {/* 对象名 */}
                        <Form.Item
                            label={text.popupText26}
                            required={true}
                            rules={[{ required: true, message: '' }]}
                            name={['tab', 'name']}
                        >
                            <Input maxLength={20} />
                        </Form.Item>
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
                        {/* 是否可见 */}
                        <Form.Item label={text.popupText29} name={['node', 'active']}><Switch /></Form.Item>
                        <p className={style.subTitle}><span>{text.popupText271}</span></p>
                        {/* 绑定类型 */}
                        <Form.Item label={text.popupText272} >
                            <Radio.Group value={varMode} onChange={(e) => { setVarMode(e.target.value); setVarOperation([getNewVarOperation()]) }}>
                                <Radio value={true}>{text.popupText273}</Radio>
                                <Radio value={false}>{text.popupText274}</Radio>
                            </Radio.Group>
                        </Form.Item>
                        <ul style={{ marginBottom: 10 }}>
                            {varOperationList.map((item, index) => (
                                <li key={index} className={style.varListItem}>
                                    <Flex justify='center'>
                                        {!varMode && <Select
                                            style={{ width: 90 }}
                                            options={typeOptions}
                                            value={item.type}
                                            onChange={(type) => { varOprationChange({ type }, index, true) }}
                                        />}
                                        {
                                            item.type !== 3
                                                ? <Button style={{ flex: 1 }} onClick={() => { setSelectIndex(index) }} >{item.typeKey !== '' ? item.typeKey : (<span className={style.placeholderBtn}>{text.popupText62}</span>)}</Button>
                                                : <AppInputNumber style={{ flex: 1 }} placeholder={text.message18} value={item.typeKey} onChange={(typeKey) => { typeof typeKey === 'number' && varOprationChange({ typeKey }, index) }} className={style.valueText}></AppInputNumber>
                                        }
                                        {!varMode && <Select
                                            options={opreationOptions}
                                            value={item.operation}
                                            onChange={(operation) => { varOprationChange({ operation }, index) }}
                                        />}
                                    </Flex>
                                </li>
                            ))}
                        </ul>

                        {/* 文本样式 */}
                        <Form.Item label={text.chartBtn4} name={['label', 'style']}>
                            <Select className={'w100p'} options={textOptions} />
                        </Form.Item>
                        {/* 出现条件 */}
                        <p className={style.subTitle}><span>{text.popupText181}</span></p>
                        <div style={{ position: 'relative' }}>
                            <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || text.popupText113}</Button>
                            {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setFieldsValue({ node: { active_condition: { condition_func: '' } } }) }}><CloseCircleOutlined /></Button>}
                        </div>
                    </div>
                </Flex>
                {formHolder}
            </Form>
        </Modal>
        {showVarSelectModal && <SelectVarModal partVarOptions={partVarOptions} selectVar={onVarSelect} open={showVarSelectModal} onOk={closeSelectModal} onCancel={closeSelectModal} flag='all' />}
        {showArrSelectModal && <SelectArrModal selectArr={onVarSelect} open={showArrSelectModal} onOk={closeSelectModal} onCancel={closeSelectModal} />}
        {isModalSetConditionFlag && <SetConditionModalByCode onCancel={handleSetConditionCancel} partVarOptions={partVarOptions} code={myData?.node?.active_condition?.condition_func} onOk={(condition_func) => { setFieldsValue({ node: { active_condition: { condition_func } } }); handleSetConditionCancel() }} />}

    </>

}