import { ReactNode, memo, useContext, useMemo, useState } from "react"
import style from './index.module.scss'
import { Button, Collapse, ColorPicker, ConfigProvider, Flex, Input, Select, Space, Switch } from "antd"
import SetConditionModalByCode from "@/app/components/setConditionModalByCode"
import { LanguageContext } from "@/app/context/languageContext"
import { vedioBranchEventName } from "@/common/event"
import AppInputNumber from "@/app/components/appInputNumber"
import { ImgSelectProps } from "@/types/modalType"
import UITemplateModal from "../../top/UITemplateModal"
import { CloseCircleOutlined } from "@ant-design/icons"
import { useAppSelector } from "@/lib/hooks"
import { VideoNode } from "@/types/vedioBranchType"
import { sendVideoEvent } from "./util"

interface RightFormProps {
    nodeData: VideoNode;
    nodeId: string;
    updateForm: () => void;
}
const ViewFormNode = (props: RightFormProps) => {
    const { nodeData, nodeId, updateForm } = props;
    // const [nodes] = nodesState

    const text = useContext(LanguageContext);

    // const nodeData = nodeData
    const [isNameEdit, setIsNameEdit] = useState(false)

    const updateNodeData = (data: Partial<VideoNode>, needUpdate?: boolean) => {
        sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: [{ id: nodeId, data }], needUpdate })
    }

    const upDateCondition = (index: number, condition: string) => {
        if (index === 0) { updateNodeData({ conditionL: condition }, true) }
        if (index === 1) { updateNodeData({ conditionU: condition }, true) }
        if (index === 2) { updateNodeData({ conditionW: condition }, true) }
    }

    const [editOutputCondition, setEditOutputCondition] = useState<{ index: number, condition: string } | null>(null)
    const fontSizeOptions = useMemo(() => [12, 14, 16, 18, 22, 24, 30, 36, 48, 60, 72, 96,].map(value => ({ value, label: value + 'px' })), [])
    /**字体名选项 */
    const fontFamilyList = useAppSelector((state) => state.home.fontFamilyList);
    const fontOptions = useMemo(() => fontFamilyList.map(item => ({ value: item.name.split('.')[0], label: item.name.split('.')[0] })), [fontFamilyList]);

    const disableEditDefault = useMemo(() => !!nodeData.useDefault, [nodeData.useDefault])

    const nameUpdate = (title: string) => {
        updateNodeData({ title }, true)
        setIsNameEdit(false)
    }
    return <>
        <div className={style.formView}>
            {/* 节点编辑 */}
            <div className={style.topTitle}>{text.videoBranch_editNode}</div>
            <Flex className={`${style.formItem}`} align="center">
                <div className={style.tl}>{text.nodeName}</div>
                {isNameEdit ? <Input onBlur={(e) => {
                    nameUpdate((e.target as HTMLInputElement).value)
                }} onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        nameUpdate((e.target as HTMLInputElement).value)
                    }
                    if (e.key === 'Escape') {
                        setIsNameEdit(false)
                    }
                }} autoFocus style={{ flex: 1 }} defaultValue={nodeData.title} /> : <>
                    <div className="ellipsis" style={{ flex: 1 }} title={nodeData.title}>{nodeData.title}</div>
                    <Button size="small" onClick={() => { setIsNameEdit(true) }}>{text.edit}</Button>
                </>
                }
            </Flex>
            {/* 使用默认配置 */}
            <Flex className={`${style.formItem}`}>
                <div className={style.tl}>{text.videoBranch_useDefault}</div>
                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                    <Switch checked={nodeData.useDefault} onChange={(useDefault) => { updateNodeData({ useDefault }, true) }} />
                </div>
            </Flex>
            < Flex className={`${style.formItem}`}>
                <div className={style.tl}>{text.location}</div>
                <Space>
                    <Flex align='center' vertical>
                        <AppInputNumber precision={0} value={nodeData.x} onBlur={updateForm} onChange={(x) => updateNodeData({ x })} suffix='px' />
                        X
                    </Flex>
                    <Flex align='center' vertical>
                        <AppInputNumber precision={0} value={nodeData.y} onBlur={updateForm} onChange={(y) => updateNodeData({ y })} suffix='px' />
                        Y
                    </Flex>
                </Space>
            </Flex >
            <ConfigProvider theme={{ components: { Collapse: { contentPadding: 0 } } }}>
                <Collapse defaultActiveKey={disableEditDefault ? ['2', '3'] : ['0', '1', '2', '3']} items={[
                    {
                        key: '2',
                        label: text.cover,//封面
                        children: <><Flex className={`${style.formItem}`}>
                            <div className={style.tl}>{text.size}</div>
                            <Space align='start'>
                                <Flex align='center' vertical>
                                    <AppInputNumber disabled={disableEditDefault} min={0} precision={0} value={nodeData.coverW} onBlur={updateForm} onChange={(coverW) => { updateNodeData({ coverW }) }} suffix='px' />
                                    {text.width}
                                </Flex>
                                <Flex align='center' vertical>
                                    <AppInputNumber disabled={disableEditDefault} min={0} precision={0} value={nodeData.coverH} onBlur={updateForm} onChange={(coverH) => { updateNodeData({ coverH }) }} suffix='px' />
                                    {text.height}
                                </Flex>
                            </Space>
                        </Flex>
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.location}</div>
                                <Space>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} precision={0} value={nodeData.coverX} onBlur={updateForm} onChange={(coverX) => updateNodeData({ coverX })} suffix='px' />
                                        X
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} precision={0} value={nodeData.coverY} onBlur={updateForm} onChange={(coverY) => updateNodeData({ coverY })} suffix='px' />
                                        Y
                                    </Flex>
                                </Space>
                            </Flex >
                            {/* 锁定 */}
                            <ImgsFormItem title={text.videoBranch_lock} datas={[nodeData.coverLn, nodeData.coverLp, nodeData.coverLh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ coverLn: data }, true)
                                i === 1 && updateNodeData({ coverLp: data }, true)
                                i === 2 && updateNodeData({ coverLh: data }, true)
                            }} />
                            {/* 已解锁 */}
                            <ImgsFormItem title={text.videoBranch_unlock} datas={[nodeData.coverUn, nodeData.coverUp, nodeData.coverUh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ coverUn: data }, true)
                                i === 1 && updateNodeData({ coverUp: data }, true)
                                i === 2 && updateNodeData({ coverUh: data }, true)
                            }} />
                            {/* 已观看 */}
                            <ImgsFormItem title={text.videoBranch_hasView} datas={[nodeData.coverWn, nodeData.coverWp, nodeData.coverWh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ coverWn: data }, true)
                                i === 1 && updateNodeData({ coverWp: data }, true)
                                i === 2 && updateNodeData({ coverWh: data }, true)
                            }} />
                        </>,
                    },
                    {
                        key: '1',
                        label: text.bg,//背景
                        children: <>
                            <Flex className={`${style.formItem}`}>
                                {/* 是否可见 */}
                                <div className={style.tl}>{text.popupText29}</div>
                                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                                    <Switch disabled={disableEditDefault} checked={nodeData.hasBg} onChange={(hasBg) => { updateNodeData({ hasBg }, true) }} />
                                </div>
                            </Flex>
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.size}</div>
                                <Space align='start'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} min={0} precision={0} onBlur={updateForm} value={nodeData.width} onChange={(width) => { updateNodeData({ width }) }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} min={0} precision={0} onBlur={updateForm} value={nodeData.height} onChange={(height) => { updateNodeData({ height }) }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 锁定 */}
                            <ImgsFormItem disabled={disableEditDefault} title={text.videoBranch_lock} datas={[nodeData.bgLn, nodeData.bgLp, nodeData.bgLh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ bgLn: data }, true)
                                i === 1 && updateNodeData({ bgLp: data }, true)
                                i === 2 && updateNodeData({ bgLh: data }, true)
                            }} />
                            {/* 已解锁 */}
                            <ImgsFormItem disabled={disableEditDefault} title={text.videoBranch_unlock} datas={[nodeData.bgUn, nodeData.bgUp, nodeData.bgUh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ bgUn: data }, true)
                                i === 1 && updateNodeData({ bgUp: data }, true)
                                i === 2 && updateNodeData({ bgUh: data }, true)
                            }} />
                            {/* 已观看 */}
                            <ImgsFormItem disabled={disableEditDefault} title={text.videoBranch_hasView} datas={[nodeData.bgWn, nodeData.bgWp, nodeData.bgWh]} onChange={(i, data) => {
                                i === 0 && updateNodeData({ bgWn: data }, true)
                                i === 1 && updateNodeData({ bgWp: data }, true)
                                i === 2 && updateNodeData({ bgWh: data }, true)
                            }} />
                        </>,
                    },
                    {
                        key: '0',
                        label: text.videoBranch_title,//标题
                        children: <>
                            <Flex className={`${style.formItem}`}>
                                {/* 是否可见 */}
                                <div className={style.tl}>{text.popupText29}</div>
                                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                                    <Switch disabled={disableEditDefault} checked={nodeData.hasTitle} onChange={(hasTitle) => { updateNodeData({ hasTitle }, true) }} />
                                </div>
                            </Flex>
                            {/* 位置 */}
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.location}</div>
                                <Space>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} precision={0} value={nodeData.textX} onBlur={updateForm} onChange={(textX) => updateNodeData({ textX })} suffix='px' />
                                        X
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} precision={0} value={nodeData.textY} onBlur={updateForm} onChange={(textY) => updateNodeData({ textY })} suffix='px' />
                                        Y
                                    </Flex>
                                </Space>
                            </Flex >
                            {/* 大小 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.size}</div>
                                <Space align='start'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} min={0} precision={0} value={nodeData.textW} onBlur={updateForm} onChange={(textW) => { updateNodeData({ textW }) }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber disabled={disableEditDefault} min={0} precision={0} value={nodeData.textH} onBlur={updateForm} onChange={(textH) => { updateNodeData({ textH }) }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 水平对齐 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText39}</div>
                                <Select disabled={disableEditDefault} className="flex1" value={nodeData.textHorizontalAlign} onChange={(textHorizontalAlign) => { updateNodeData({ textHorizontalAlign }, true) }}>
                                    <Select.Option value="HorizontalTextAlignment.LEFT">{text.popupText34}</Select.Option>
                                    <Select.Option value='HorizontalTextAlignment.CENTER'>{text.popupText35}</Select.Option>
                                    <Select.Option value="HorizontalTextAlignment.RIGHT">{text.popupText36}</Select.Option>
                                </Select>
                            </Flex>
                            {/* 垂直对齐 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText40}</div>
                                <Select disabled={disableEditDefault} className="flex1" value={nodeData.textVerticalAlign} onChange={(textVerticalAlign) => { updateNodeData({ textVerticalAlign }, true) }}>
                                    <Select.Option value='VerticalTextAlignment.TOP'>{text.popupText37}</Select.Option>
                                    <Select.Option value='VerticalTextAlignment.CENTER'>{text.popupText40}</Select.Option>
                                    <Select.Option value='VerticalTextAlignment.BOTTOM'>{text.popupText38}</Select.Option>
                                </Select>
                            </Flex>
                            <Space direction="vertical" className={`${style.formItem}`}>
                                <Flex align='center'>
                                    <div className={style.tl}>{text.characters}</div>
                                    <Space>
                                        <Select
                                            value={nodeData.fontFamily}
                                            onChange={(fontFamily) => { updateNodeData({ fontFamily }, true) }}
                                            style={{ width: 160 }}
                                            options={fontOptions}
                                            disabled={disableEditDefault}
                                        />
                                        <Select
                                            value={nodeData.fontSize}
                                            onChange={(fontSize) => { updateNodeData({ fontSize }, true) }}
                                            style={{ width: 80 }}
                                            options={fontSizeOptions}
                                            disabled={disableEditDefault}
                                        />
                                    </Space>
                                </Flex>
                                <Space align='center' >
                                    <div className={style.tl} />
                                    <Space.Compact block>
                                        <Button disabled={disableEditDefault} type={nodeData.bold ? "primary" : "default"} onClick={() => { updateNodeData({ bold: !nodeData.bold }, true) }} style={{ fontWeight: "bold" }}>B</Button>
                                        <Button disabled={disableEditDefault} type={nodeData.italic ? "primary" : "default"} onClick={() => { updateNodeData({ italic: !nodeData.italic }, true) }}>/</Button>
                                    </Space.Compact>
                                    <ColorPicker disabled={disableEditDefault} value={nodeData.color} onChange={(e) => updateNodeData({ color: e.toRgbString() })} onOpenChange={(open) => { !open && updateForm() }} />
                                </Space>
                            </Space>
                        </>
                    },
                    {
                        key: '3',
                        label: text.videoBranch_stateCondition,//状态条件
                        children: <>
                            {[nodeData.conditionL, nodeData.conditionU, nodeData.conditionW].map((condition, index) => <Flex key={index} className={`${style.formItem}`}>
                                <div className={style.tl}>
                                    {/* 锁定 */}
                                    {index === 0 && text.videoBranch_lock}
                                    {/* 已解锁 */}
                                    {index === 1 && text.videoBranch_unlock}
                                    {/* 已观看 */}
                                    {index === 2 && text.videoBranch_hasView}
                                </div>
                                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                                    <Button block title={condition || text.not} className="" onClick={() => {
                                        setEditOutputCondition({ index, condition })
                                    }}>{condition ? <div className="ellipsis">{condition}</div> : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                                    {condition && <CloseCircleOutlined className={style.delConditionIcon} onClick={() => { upDateCondition(index, '') }} />}
                                </div>
                            </Flex>)}
                        </>,
                    },
                ]} />
            </ConfigProvider>
        </div>
        {!!editOutputCondition && <SetConditionModalByCode code={editOutputCondition.condition} partVarOptions={[]} onOk={(condition) => { editOutputCondition && upDateCondition(editOutputCondition.index, condition); setEditOutputCondition(null) }} onCancel={() => { setEditOutputCondition(null) }} />}
    </>
}

export default memo(ViewFormNode)


interface ImgFormItemProps {
    // eslint-disable-next-line no-unused-vars
    onChange: (i: number, data: ImgSelectProps) => void,
    /**按钮标题 */
    title: ReactNode,
    datas: [ImgSelectProps, ImgSelectProps, ImgSelectProps]
    disabled?: boolean
}
/**UI按钮表单项目 */
export function ImgsFormItem(props: ImgFormItemProps) {
    const text = useContext(LanguageContext);
    const { title, onChange, datas, disabled } = props;
    function getName(i: number) {
        if (i === 0) return text.popupText45//正常态
        if (i === 1) return text.popupText46//点击态
        if (i === 2) return text.popupText290//悬停态
        return ''
    }
    return <>
        <div className={style.formItem}>
            <div className={style.tl}>{title}</div>
            {datas.map((item, i) => <FormImg disabled={disabled} key={i} onChange={(data) => {
                onChange(i, data)
            }} height={item.height} width={item.width} url={item.url} imgName={item.name} title={getName(i)} />)}
        </div>
    </>
}

function FormImg(props: {
    url?: string,
    /**图片名 */
    imgName?: string,
    width?: number | string,
    height?: number | string,

    /**图片更换回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: ImgSelectProps) => void,
    /**图片表单标题 */
    title?: ReactNode,
    disabled?: boolean
}) {
    const { title, url, imgName, height, width, onChange, disabled } = props;
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    return <>
        <Flex className={style.formItem}>
            <div className={style.coverBtnFormItem}>
                <div className={style.tl} >{title}</div>
                <Flex>
                    {/*  eslint-disable-next-line @next/next/no-img-element */}
                    {url && <div className={style.coverBtnImg} style={{ backgroundImage: `url(${url})` }}>
                        {!disabled && <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                            onChange?.({
                                id: '',
                                name: '',
                                url: '',
                                size: 0,
                                time: 0,
                                width: 0,
                                height: 0
                            })
                        }} />}
                    </div>}
                    <div className={style.coverBtnMsg}>
                        {url && <>
                            <div className={style.coverBtnName}>{imgName}</div>
                            <div className={style.coverBtnSize}>{width}*{height}</div>
                        </>}
                        <Button disabled={disabled} size='small' onClick={() => { setFlag(2); setOpen(true) }}>{text.modify}</Button>
                    </div>
                </Flex>
            </div>
        </Flex>
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                onChange?.({ ...data, id: '$' + data.id });
                setOpen(false)
            }} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
    </>
}