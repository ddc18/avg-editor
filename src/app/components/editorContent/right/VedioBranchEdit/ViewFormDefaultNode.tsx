import { ReactNode, memo, useContext, useMemo, useState } from "react"
import style from './index.module.scss'
import { Button, Collapse, ColorPicker, ConfigProvider, Flex, Select, Space, Switch } from "antd"
import { LanguageContext } from "@/app/context/languageContext"
import AppInputNumber from "@/app/components/appInputNumber"
import { ImgSelectProps } from "@/types/modalType"
import UITemplateModal from "../../top/UITemplateModal"
import { CloseCircleOutlined } from "@ant-design/icons"
import { useAppSelector } from "@/lib/hooks"
import { VideoDefaultNode } from "@/types/vedioBranchType"

interface RightFormProps {
    data: VideoDefaultNode;
    // eslint-disable-next-line no-unused-vars
    onChange: (inpData: { data: Partial<VideoDefaultNode>, updateView?: boolean, needUpdate?: boolean }) => void;
    editMode: () => void;
    updateForm: () => void;
}
/**节点默认配置表单项目 */
const ViewFormDefaultNode = (props: RightFormProps) => {
    const { data, editMode, updateForm } = props;
    // const [nodes] = nodesState
    const text = useContext(LanguageContext);
    const fontSizeOptions = useMemo(() => [12, 14, 16, 18, 22, 24, 30, 36, 48, 60, 72, 96,].map(value => ({ value, label: value + 'px' })), [])
    /**字体名选项 */
    const fontFamilyList = useAppSelector((state) => state.home.fontFamilyList);
    const fontOptions = useMemo(() => fontFamilyList.map(item => ({ value: item.name.split('.')[0], label: item.name.split('.')[0] })), [fontFamilyList]);
    const onChange = (data: Partial<VideoDefaultNode>, needUpdate?: boolean) => { props.onChange({ data, updateView: true, needUpdate }) }
    return <>
        <div className={style.formView}>
            <div className={style.topTitle}>{text.videoBranch_defaultNodeOption}</div>
            <Button type="primary" block onClick={() => { editMode(); updateForm() }}>{text.videoBranch_outEditMode}</Button>
            <ConfigProvider theme={{ components: { Collapse: { contentPadding: 0 } } }}>
                <Collapse defaultActiveKey={['0', '1', '2', '3']} items={[
                    {
                        key: '2',
                        label: text.cover,//封面
                        children: <><Flex className={`${style.formItem}`}>
                            <div className={style.tl}>{text.size}</div>
                            <Space align='start'>
                                <Flex align='center' vertical>
                                    <AppInputNumber min={0} precision={0} value={data.coverW} onBlur={updateForm} onChange={(coverW) => { onChange({ coverW }) }} suffix='px' />
                                    {text.width}
                                </Flex>
                                <Flex align='center' vertical>
                                    <AppInputNumber min={0} precision={0} value={data.coverH} onBlur={updateForm} onChange={(coverH) => { onChange({ coverH }) }} suffix='px' />
                                    {text.height}
                                </Flex>
                            </Space>
                        </Flex>
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.location}</div>
                                <Space>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} value={data.coverX} onBlur={updateForm} onChange={(coverX) => onChange({ coverX })} suffix='px' />
                                        X
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} value={data.coverY} onBlur={updateForm} onChange={(coverY) => onChange({ coverY })} suffix='px' />
                                        Y
                                    </Flex>
                                </Space>
                            </Flex >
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
                                    <Switch checked={data.hasBg} onChange={(hasBg) => { onChange({ hasBg }, true) }} />
                                </div>
                            </Flex>
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.size}</div>
                                <Space align='start'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber min={0} precision={0} value={data.width} onBlur={updateForm} onChange={(width) => { onChange({ width }) }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber min={0} precision={0} value={data.height} onBlur={updateForm} onChange={(height) => { onChange({ height }) }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 锁定 */}
                            <ImgsFormItem title={text.videoBranch_lock} datas={[data.bgLn, data.bgLp, data.bgLh]} onChange={(i, data) => {
                                i === 0 && onChange({ bgLn: data }, true)
                                i === 1 && onChange({ bgLp: data }, true)
                                i === 2 && onChange({ bgLh: data }, true)
                            }} />
                            {/* 已解锁 */}
                            <ImgsFormItem title={text.videoBranch_unlock} datas={[data.bgUn, data.bgUp, data.bgUh]} onChange={(i, data) => {
                                i === 0 && onChange({ bgUn: data }, true)
                                i === 1 && onChange({ bgUp: data }, true)
                                i === 2 && onChange({ bgUh: data }, true)
                            }} />
                            {/* 已观看 */}
                            <ImgsFormItem title={text.videoBranch_hasView} datas={[data.bgWn, data.bgWp, data.bgWh]} onChange={(i, data) => {
                                i === 0 && onChange({ bgWn: data }, true)
                                i === 1 && onChange({ bgWp: data }, true)
                                i === 2 && onChange({ bgWh: data }, true)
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
                                    <Switch checked={data.hasTitle} onChange={(hasTitle) => { onChange({ hasTitle }, true) }} />
                                </div>
                            </Flex>
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.location}</div>
                                <Space>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} value={data.textX} onBlur={updateForm} onChange={(textX) => onChange({ textX })} suffix='px' />
                                        X
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} value={data.textY} onBlur={updateForm} onChange={(textY) => onChange({ textY })} suffix='px' />
                                        Y
                                    </Flex>
                                </Space>
                            </Flex >
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.size}</div>
                                <Space align='start'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber min={0} precision={0} value={data.textW} onBlur={updateForm} onChange={(textW) => { onChange({ textW }) }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber min={0} precision={0} value={data.textH} onBlur={updateForm} onChange={(textH) => { onChange({ textH }) }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 水平对齐 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText39}</div>
                                <Select className="flex1" value={data.textHorizontalAlign} onChange={(textHorizontalAlign) => { onChange({ textHorizontalAlign }, true) }}>
                                    <Select.Option value="HorizontalTextAlignment.LEFT">{text.popupText34}</Select.Option>
                                    <Select.Option value='HorizontalTextAlignment.CENTER'>{text.popupText35}</Select.Option>
                                    <Select.Option value="HorizontalTextAlignment.RIGHT">{text.popupText36}</Select.Option>
                                </Select>
                            </Flex>
                            {/* 垂直对齐 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText40}</div>
                                <Select className="flex1" value={data.textVerticalAlign} onChange={(textVerticalAlign) => { onChange({ textVerticalAlign }, true) }}>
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
                                            value={data.fontFamily}
                                            onChange={(fontFamily) => { onChange({ fontFamily }, true) }}
                                            style={{ width: 160 }}
                                            options={fontOptions}
                                        />
                                        <Select
                                            value={data.fontSize}
                                            onChange={(fontSize) => { onChange({ fontSize }, true) }}
                                            style={{ width: 80 }}
                                            options={fontSizeOptions}
                                        />
                                    </Space>
                                </Flex>
                                <Space align='center' >
                                    <div className={style.tl} />
                                    <Space.Compact block>
                                        <Button type={data.bold ? "primary" : "default"} onClick={() => { onChange({ bold: !data.bold }, true) }} style={{ fontWeight: "bold" }}>B</Button>
                                        <Button type={data.italic ? "primary" : "default"} onClick={() => { onChange({ italic: !data.italic }, true) }}>/</Button>
                                    </Space.Compact>
                                    <ColorPicker value={data.color} onChange={(e) => onChange({ color: e.toRgbString() })} onOpenChange={(open) => { !open && updateForm() }} />
                                </Space>
                            </Space>
                        </>
                    }
                ]} />
            </ConfigProvider>
        </div>
    </>
}

export default memo(ViewFormDefaultNode)


interface ImgFormItemProps {
    // eslint-disable-next-line no-unused-vars
    onChange: (i: number, data: ImgSelectProps) => void,
    /**按钮标题 */
    title: ReactNode,
    datas: [ImgSelectProps, ImgSelectProps, ImgSelectProps]
}
/**节点默认配置表单项目 */
export function ImgsFormItem(props: ImgFormItemProps) {
    const text = useContext(LanguageContext);
    const { title, onChange, datas } = props;
    function getName(i: number) {
        if (i === 0) return text.popupText45
        if (i === 1) return text.popupText46
        if (i === 2) return text.popupText290
        return ''
    }
    return <>
        <div className={style.formItem}>
            <div className={style.tl}>{title}</div>
            {datas.map((item, i) => <FormImg key={i} onChange={(data) => {
                onChange(i, data)
            }} height={item.height} width={item.width} url={item.url} imgName={item.name} title={getName(i)} />)}
            {/* 正常态 */}

            {/* 悬停态 */}
            {/* <FormImg onChange={(data) => {
                // const { height: hHeight, width: hWidth, name: hName, url: hUrl, id: hId } = data
                // onUpdate?.()
            }} height={value?.hHeight} width={value?.hWidth} url={value?.hUrl} imgName={value?.hName} title={text.popupText290} /> */}
            {/* 点击态 */}
            {/* <FormImg onChange={(data) => {
                // const { height: aHeight, width: aWidth, name: aName, url: aUrl, id: aId } = data
                // onUpdate?.()
            }} height={value?.aHeight} width={value?.aWidth} url={value?.aUrl} imgName={value?.aName} title={text.popupText46} /> */}
        </div>
        {/* <UiFormXY x={value?.x} y={value?.y} onChange={(data) => setFieldsValue({ [name]: data })} onUpdate={onUpdate} /> */}
        {/* <UiFormWH lock onUpdate={onUpdate} width={value?.w} height={value?.h} onHChange={(h) => form.setFieldsValue({ [name]: { h, w: getInteger(form.getFieldValue([name, 'nWidth']) / form.getFieldValue([name, 'nHeight']) * h) } })} onWChange={(w) => form.setFieldsValue({ [name]: { w, h: getInteger(form.getFieldValue([name, 'nHeight']) / form.getFieldValue([name, 'nWidth']) * w) } })} /> */}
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
    title?: ReactNode
}) {
    const { title, url, imgName, height, width, onChange } = props;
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
                        <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                            onChange?.({
                                id: '',
                                name: '',
                                url: '',
                                size: 0,
                                time: 0,
                                width: 0,
                                height: 0
                            })
                        }} />
                    </div>}
                    <div className={style.coverBtnMsg}>
                        {url && <>
                            <div className={style.coverBtnName}>{imgName}</div>
                            <div className={style.coverBtnSize}>{width}*{height}</div>
                        </>}
                        <Button size='small' onClick={() => { setFlag(2); setOpen(true) }}>{text.modify}</Button>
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