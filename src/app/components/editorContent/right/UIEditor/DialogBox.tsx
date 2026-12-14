import { Button, Checkbox, ColorPicker, Flex, Form, Input, Radio, Select, Slider, Space, Spin, Switch, Tooltip, message } from 'antd';
import EditorWindow from './components/editor-window';
import style from './index.module.scss'
import { CSSProperties, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DialogForm, DialogType, HorizontalType, ModeType, UIImg1Type, VerticalType } from '@/types/uiFormType';
import UITemplateModal from '../../top/UITemplateModal';
import { DragControl } from './components/drag-control';
import Image from 'next/image';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import { RootState } from '@/lib/store';
import { LanguageContext } from '@/app/context/languageContext';
import UIFormWidthHeight from './components/ui-form-WH'
import UiFormXY from './components/ui-form-XY';
import { LineHeightOptions } from '@/common/config';
import { editUIApi, queryUIApi } from '@/app/api/UI';
import { formatCssStyle, getUiDialogInitData as getInitDataFn, getInteger, getResourcebyIds, getUiDialogDataStr as getDataStr, uiDialogToCocosDialog } from '@/common';
import { useModalContext } from '@/app/context/modalHooksContext';
import AppInputNumber from '@/app/components/appInputNumber';
import { ImgSelectProps } from '@/types/modalType';
import TimeInputNumer from '@/app/components/timeInputNumer';
import { CloseCircleOutlined, QuestionCircleFilled } from '@ant-design/icons';
import SpineOptionsModal from '@/app/components/spineOptionsModal';
import { UIFormImg } from './components/ui-form-img1';
import { setUIDialogs } from '@/lib/features/resource/resourceSlice';

function DialogBox(props: { id: string, isDefault: boolean, onSetDefault: Function }) {
    const dispatch = useAppDispatch()
    const [scale, setScale] = useState(0.8);//缩放比例
    const config = useAppSelector(state => state.config)
    const textStyleObj = useMemo(() => formatCssStyle(config.textBoxTextData), [config.textBoxTextData])
    const gameSize = useAppSelector(state => state.info.gameSize)
    const getInitData = () => getInitDataFn(gameSize)
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [selectImgName, setSelectImgName] = useState<keyof DialogForm | ''>('')
    const fontFamilyList = useAppSelector((state: RootState) => state.home.fontFamilyList);
    /**文字样式选项 */
    const fontStyleOptions = fontFamilyList.map(item => ({ value: item.name.split('.')[0], label: item.name.split('.')[0] }));
    /**字体大小选项 */
    const fontSizeOptions = [12, 14, 16, 18, 22, 24, 30, 36, 48, 60, 72, 96,].map(value => ({ value, label: value + 'px' }))
    /**水平对齐选项 */
    const horizontalOptions: { value: HorizontalType, label: string }[] = [{ value: 'LEFT', label: text.popupText34 }, { value: 'CENTER', label: text.popupText35 }, { value: 'RIGHT', label: text.popupText36 }]
    /**垂直对齐选项 */
    const verticalOptions: { value: VerticalType, label: string }[] = [{ value: 'TOP', label: text.popupText37 }, { value: 'CENTER', label: text.popupText35 }, { value: 'BOTTOM', label: text.popupText38 }]
    /**显示模式选项 */
    const modeOption: { label: string, value: ModeType }[] = [{ label: text.roleName, value: 'name' }, { label: text.roleHead, value: 'avatar' }, { label: text.bg, value: 'bg' },]
    const btnOption: { label: string, value: number }[] = [{ label: text.uiText14, value: 1 }, { label: text.popupText206, value: 2 }]
    /**显示模式选项 */
    const dialogTypeOption: { label: string, value: DialogType }[] = [{ label: text.reserve, value: 'reserve' }, { label: text.delayClick, value: 'delayClick' }, { label: text.changePage, value: 'changePage' }, { label: text.lineFeed, value: 'lineFeed' }, { label: text.clickLineFeed, value: 'clickLineFeed' }]
    const { modal } = useModalContext();
    const [loading, setLoading] = useState(false)
    const [form] = Form.useForm<DialogForm>();//表单
    const { setFieldsValue, getFieldValue, validateFields } = form
    const values = Form.useWatch([], form);//表单值

    const [isInit, setIsInit] = useState(true)//初始化

    const [rightWidth, setRightWidth] = useState(360)
    const [rightResizing, setRightResizing] = useState(false)
    const mousePos = useRef({ screenX: 0, screenY: 0, width: rightWidth })
    const rightResizeFn = useCallback((e: MouseEvent) => {
        const min = 50
        const max = 360
        let width = mousePos.current.width + mousePos.current.screenX - e.screenX
        width < min && (width = min)
        width > max && (width = max)
        setRightWidth(width)
    }, [])

    useEffect(() => {
        if (rightResizing) {
            const dom = document.createElement('div')
            dom.className = 'page-mask col-resize'
            document.body.appendChild(dom)
            window.addEventListener('mousemove', rightResizeFn)
            window.addEventListener('mouseup', () => {
                setRightResizing(false)
            }, { once: true })
            return () => {
                dom.remove()
                window.removeEventListener('mousemove', rightResizeFn)
            }
        }
    }, [rightResizing, rightResizeFn])


    const [selectKey, setSelectKey] = useState(0)//选中模块 /1对话框背景 2对话文本 3角色头像 4角色名背景 5角色名 6隐藏按钮 7自动按钮
    const initSpine = async (id: string) => {
        const data = await getResourcebyIds([id])
        if (data[id]?.spineId) {
            setAvatarSpineData(data[id])
        }
    }
    /**初始化 */
    async function init() {
        try {
            const res = await queryUIApi(props.id)
            const data: DialogForm = JSON.parse(res.data)?.data || getInitData()
            setFieldsValue(data)
            if (data?.avatarSpine?.res_id?.replace?.('$', '')) {
                initSpine(data.avatarSpine.res_id.replace('$', ''))
            }
        } catch (e) {
            console.error(e)
        }
        setTimeout(() => setIsInit(false), 0)
    }
    /**初始化 */
    useEffect(() => {
        init()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    /**编辑api */
    async function update(data: string) {
        setLoading(true)
        try {
            await editUIApi({ data, id: props.id, type: 3 })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**更新数据 */
    async function updateForm() {
        try {
            const formData = await validateFields({ validateOnly: true })
            console.log('-----formData', formData);
            await update(getDataStr(formData))
            dispatch(setUIDialogs({ [props.id]: { uiData: JSON.parse(JSON.stringify(formData)), cocosData: uiDialogToCocosDialog(formData) } }))
        } catch (e) {
            console.error(e)
        }
    }

    /**还原UI */
    async function recoverUI() {
        try {
            setFieldsValue(getInitData())
            await updateForm()
        } catch (e) {
            console.error(e)
        }
    }

    /**图片组件列表 */
    const imgList: { key: number; name: keyof DialogForm, title: string }[] = [{ name: 'talkbgImg', key: 1, title: text.popupText128 }, { name: 'avatar', key: 3, title: text.roleHead }, { name: 'nameBgImg', key: 4, title: text.popupText127 }]

    /**选中的图片控件 */
    const selectImg = imgList.find(item => item.key === selectKey)
    const selectTextName = useMemo<keyof DialogForm | ''>(() => {
        if (selectKey === 2) return 'text'
        if (selectKey === 5) return 'name'
        return ''
    }, [selectKey])

    /**图片显示控件 */
    function imgControl(data: { name: keyof DialogForm, key: number, title: string }) {
        const { name, key } = data
        const value = (values?.[name] || {}) as UIImg1Type & { index: number }
        return <DragControl zIndex={value?.index} scale={scale} itemValue={key} selectValue={selectKey} onChange={(data) => { setFieldsValue({ [name]: data }); updateForm(); }} x={value.x} y={value.y} h={value.h} w={value.w} width={value.width} height={value.height} resizable>
            {value?.url ? <Image draggable={false} src={value.url} alt='' width={value.width} height={value.height} style={{ opacity: value.opacity / 100 }} /> : <div className={style.UIholder}></div>}
        </DragControl>
    }

    const [spineOptionMode, setSpineOptionMode] = useState(-1)

    const setSpineOptionModeFn = (mode: 0 | 1) => {
        if (!values?.avatarSpine?.res_id?.replace?.('$', '')) {
            return message.error(text.popupText344)
        }
        setSpineOptionMode(mode)
    }
    const [avatarSpineData, setAvatarSpineData] = useState<ImgSelectProps>({
        id: '',
        spineId: '',
        name: '',
        url: '',
        width: 100,
        height: 100,
        size: 0,
        time: 0
    })

    /**角色头像显示控件 */
    function avatarControl() {
        if (!values) return null
        const imgData = imgList[1]
        if (values?.roleType === 'spine') {
            const avatar = values?.avatar
            const avatarSpine = values?.avatarSpine

            return <DragControl zIndex={avatar?.index} scale={scale} itemValue={imgData.key} selectValue={selectKey} onChange={(data) => {
                const _data = data as { w: number, h: number, x: number, y: number }
                if (typeof _data.w === 'number') {
                    setFieldsValue({ avatarSpine: { scale: getInteger(_data.w / avatarSpineData.width * 100) } })
                }
                setFieldsValue({ avatar: { x: _data.x, y: _data.y } })
                updateForm();
            }}
                x={avatar.x}
                y={avatar.y}
                h={(avatarSpineData.height * avatarSpine.scale / 100) || 0}
                w={(avatarSpineData.width * avatarSpine.scale / 100) || 0}
                width={avatarSpineData.width}
                height={avatarSpineData.height}
                resizable>
                {avatarSpineData?.url ? <Image draggable={false} src={avatarSpineData.url} alt='' width={avatarSpineData.width} height={avatarSpineData.height} style={{ opacity: avatarSpine.opacity / 100 }} /> : <div className={style.UIholder}></div>}
            </DragControl>
        } else {
            return imgControl(imgData)
        }
    }

    const hasAvatar = !!values?.mode?.includes('avatar')
    const hasName = !!values?.mode?.includes('name')
    const hasBg = !!values?.mode?.includes('bg')
    const hasHideBtn = !!values?.hideBtnData?.has
    const hasAutoBtn = !!values?.autoBtnData?.has

    /**对话文本控件 */
    function textControl() {
        let textAlign: 'left' | 'center' | 'right' = 'left'
        if (values?.text?.horizontalAlign === 'LEFT') { textAlign = 'left' }
        if (values?.text?.horizontalAlign === 'CENTER') { textAlign = 'center' }
        if (values?.text?.horizontalAlign === 'RIGHT') { textAlign = 'right' }
        let styleObj: CSSProperties = {}
        if (values?.text?.verticalAlign === 'TOP') { styleObj = { top: 0, left: 0 } }
        if (values?.text?.verticalAlign === 'CENTER') { styleObj = { top: '50%', transform: 'translateY(-50%)' } }
        if (values?.text?.verticalAlign === 'BOTTOM') { styleObj = { bottom: 0, left: 0 } }
        const textData = config.dialogTextData
        if (textData) {
            styleObj.fontWeight = textData.bold ? 'bold' : 'normal';
            styleObj.color = textData.color
            styleObj.fontStyle = textData.italic ? 'italic' : 'normal';
            styleObj.fontSize = textData.fontSize;
            styleObj.fontFamily = textData.font;
            (textData.shadowPos.x || textData.shadowPos.y) && (styleObj.textShadow = `${textData.shadowColor} ${textData.shadowPos.x}px ${textData.shadowPos.y}px`)
            textData.strokeWidth && (styleObj.WebkitTextStroke = `${textData.strokeWidth}px ${textData.strokeColor}`)
        }
        return <DragControl scale={scale} zIndex={values?.text?.index} itemValue={2} selectValue={selectKey} onChange={(text) => { setFieldsValue({ text }); updateForm(); }} x={values?.text?.x} y={values?.text?.y} h={values?.text?.h} w={values?.text?.w} resizable>
            <div className={style.UITextarea}>
                <div className={style.UITextContent}>
                    <div style={{ fontSize: 18, position: 'absolute', width: '100%', lineHeight: values?.text?.lineHeight, textAlign, ...styleObj }}>{text.message11}<br />{text.message11}</div>
                </div>
            </div>
        </DragControl>
    }
    /**表单标题 */
    function getFormTitle() {
        if (selectImg) return selectImg.title;
        if (selectKey === 2) return text.configText1
        if (selectKey === 5) return text.roleName
        if (selectKey === 6) return text.uiText14 //隐藏对话框按钮
        if (selectKey === 7) return text.popupText206 //隐藏自动播放按钮
        return ''
    }

    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof DialogForm
            return item === 'dialogType' || item === 'roleType' || item === 'isAlphaHit' ? <Form.Item key={name} name={item} hidden noStyle><div /></Form.Item> : Object.keys(data[name]).map(key => <Form.Item key={name + key} name={[name, key]} hidden noStyle><div /></Form.Item>)
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const btnSelectValue = useMemo(() => [hasHideBtn && 1, hasAutoBtn && 2].filter(item => item), [hasHideBtn, hasAutoBtn])
    return <div className={style.uiEditor}>
        <div className={style.uiEditorLeft} onMouseDown={(e) => {
            const target = e.target as HTMLElement
            setSelectKey(Number(target.getAttribute('data-uiSelectId')) || 0)
            target.removeAttribute('data-uiSelectId')
        }}>
            <EditorWindow onScale={setScale} footer={<Flex className={style.controls} align='center' justify='space-between' >
                <Space className={style.coverResetBtn} align='center' onMouseDown={(e) => e.stopPropagation()}  >
                    <Button size='large' type='primary' onClick={() => updateForm()}>{text.save}</Button>
                    {/* 恢复默认按钮 */}
                    <Button size='large' onClick={() => modal.confirm({
                        title: text.warning, centered: true, content: text.uiText1, okText: text.confirm, cancelText: text.cancel, onOk: recoverUI
                    })}>{text.uiBtn4}</Button>
                </Space>
            </Flex>}>
                <div className={style.canvas}>
                    <div className={style.backBox} />

                    <DragControl scale={scale} itemValue={0} selectValue={0} innerControl={selectKey !== 0} x={values?.block?.x} y={values?.block?.y} h={values?.block?.h} w={values?.block?.w} resizable onChange={(block) => { setFieldsValue({ block }); updateForm(); }}>
                        <div draggable={false} className={style.UIdialogViewBox}>
                            <div style={{ position: 'absolute', top: '50%', left: '50%', width: 0, height: 0, zIndex: 0 }}>
                                {hasBg && imgControl(imgList[0])}
                                {textControl()}
                                {hasAvatar && avatarControl()}
                                {hasName && imgControl(imgList[2])}
                                {hasName && <DragControl zIndex={values?.name?.index} scale={scale} itemValue={5} selectValue={selectKey} onChange={(name) => { setFieldsValue({ name }); updateForm(); }} x={values?.name?.x} y={values?.name?.y} h={values?.name?.h} w={values?.name?.w} resizable>
                                    <div className={style.UITextarea}>
                                        <Flex align='center' className={style.UITextContent} justify='center' style={{ fontFamily: values?.name?.fontFamily, fontStyle: values?.name?.italic ? "italic" : "normal", fontWeight: values?.name?.bold ? "bold" : "normal", color: values?.name?.color, fontSize: values?.name?.fontSize + 'px' }}>{text.roleName}</Flex>
                                    </div>
                                </DragControl>}
                            </div>
                            {hasHideBtn && <DragControl scale={scale} itemValue={6} selectValue={selectKey} onChange={({ x, y, w }) => { setFieldsValue({ hideBtnData: { x, y, scale: Math.round(w! / values?.hideBtnSN?.width * 100) } }); updateForm() }} x={values?.hideBtnData?.x} y={values?.hideBtnData?.y} width={values?.hideBtnSN?.width} height={values?.hideBtnSN?.height} h={values?.hideBtnData?.scale / 100 * values?.hideBtnSN?.height} w={values?.hideBtnData?.scale / 100 * values?.hideBtnSN?.width} resizable>
                                {values?.hideBtnSN?.url ? <div className={style.UITextBtn} style={{ backgroundImage: `url(${values.hideBtnSN.url})` }}>
                                    <div style={textStyleObj} className={style.btnText}>{values?.hideBtnData?.content}</div>
                                </div> : <div className={style.UIholder}><div style={textStyleObj} className={style.btnText}>{values?.hideBtnData?.content}</div></div>}
                            </DragControl>}
                            {hasAutoBtn && <DragControl scale={scale} itemValue={7} selectValue={selectKey} onChange={({ x, y, w }) => { setFieldsValue({ autoBtnData: { x, y, scale: Math.round(w! / values?.autoBtnSN?.width * 100) } }); updateForm() }} x={values?.autoBtnData?.x} y={values?.autoBtnData?.y} width={values?.autoBtnSN?.width} height={values?.autoBtnSN?.height} h={values?.autoBtnData?.scale / 100 * values?.autoBtnSN?.height} w={values?.autoBtnData?.scale / 100 * values?.autoBtnSN?.width} resizable>
                                {values?.autoBtnSN?.url ? <div className={style.UITextBtn} style={{ backgroundImage: `url(${values.autoBtnSN.url})` }}>
                                    <div style={textStyleObj} className={style.btnText}>{values?.autoBtnData?.content}</div>
                                </div> : <div className={style.UIholder}><div style={textStyleObj} className={style.btnText}>{values?.autoBtnData?.content}</div></div>}
                            </DragControl>}
                        </div>
                    </DragControl>
                </div>
            </EditorWindow>
        </div >
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView}`}>
                <div className={style.topTitle}>{text.uiFormTitle4}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    <Flex className={`${style.formItem}`}>
                        <div className={style.tl}>ID</div>
                        <div className={style.onelineText}>{props.id}</div>
                    </Flex>
                    {/* 对话框模式 */}
                    <Flex className={`${style.formItem}`}>
                        <div className={style.tl}>{text.mode}</div>
                        <Form.Item noStyle name='mode'>
                            <Checkbox.Group options={modeOption} onChange={updateForm} />
                        </Form.Item>
                    </Flex>
                    {/* 功能按钮 */}
                    <Flex className={`${style.formItem}`}>
                        <div className={style.tl}>{text.uiText18}</div>
                        <Checkbox.Group options={btnOption} value={btnSelectValue} onChange={(data) => {
                            setFieldsValue({
                                hideBtnData: { has: data.includes(1) },
                                autoBtnData: { has: data.includes(2) }
                            })
                            updateForm()
                        }} />
                    </Flex>
                    {/* 角色头像 */}
                    {hasAvatar && <Flex align='center' className={`${style.formItem}`}>
                        <div className={style.tl}>{text.roleHead}</div>
                        <Flex align="center" style={{ flex: 1, width: 0 }}>
                            <div className={style.onelineText}>{values?.roleType === 'spine' ? avatarSpineData.name : values?.avatar?.name}</div>
                            {(values?.roleType === 'spine' || !!values?.avatar?.id) && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => {
                                setFieldsValue({
                                    roleType: '',
                                    avatar: {
                                        url: '', name: '', id: ''
                                    }
                                })
                                updateForm()
                            }} />}
                        </Flex>
                        <Button size='small' onClick={() => setSelectImgName('avatar')}>{text.replace + ' '}</Button>
                    </Flex>}
                    {/* 角色名 */}
                    {hasName && <>
                        <Space direction="vertical" className={`${style.formItem}`}>
                            <Flex align='center'>
                                <div className={style.tl}>{text.roleName}</div>
                                <Space>
                                    <Form.Item noStyle name={['name', 'fontFamily']}>
                                        <Select onChange={updateForm} style={{ width: 160 }} options={fontStyleOptions} />
                                    </Form.Item>
                                    <Form.Item noStyle name={['name', 'fontSize']}>
                                        <Select onChange={updateForm} style={{ width: 80 }} options={fontSizeOptions} />
                                    </Form.Item>
                                </Space>
                            </Flex>
                            <Space align='center' >
                                <div className={style.tl} />
                                <Space.Compact block>
                                    <Button type={(values?.name?.bold) ? "primary" : "default"} onClick={() => { setFieldsValue({ name: { bold: !getFieldValue(['name', 'bold']) } }); updateForm() }} style={{ fontWeight: "bold" }}>B</Button>
                                    <Button type={(values?.name?.italic) ? "primary" : "default"} onClick={() => { setFieldsValue({ name: { italic: !getFieldValue(['name', 'italic']) } }); updateForm() }}>/</Button>
                                </Space.Compact>
                                <ColorPicker value={values?.name?.color} onChange={(e) => {
                                    setFieldsValue({ name: { color: e.toRgbString() } });
                                }} onOpenChange={(open) => { !open && updateForm() }} />
                            </Space>
                        </Space>
                        {/* 角色名背景 */}
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText127}</div>
                            <Flex align="center" style={{ flex: 1, width: 0 }}>
                                <div className={style.onelineText}>{values?.nameBgImg?.name}</div>
                                {(!!values?.nameBgImg?.id) && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => {
                                    setFieldsValue({ nameBgImg: { url: '', name: '', id: '' } })
                                    updateForm()
                                }} />}
                            </Flex>
                            <Button size='small' onClick={() => setSelectImgName('nameBgImg')}>{text.replace + ' '}</Button>
                        </Flex>
                    </>}
                    {/* 对话背景 */}
                    {hasBg && <>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText128}</div>
                            <Flex align="center" style={{ flex: 1, width: 0 }}>
                                <div className={style.onelineText}>{values?.talkbgImg?.name}</div>
                                {(!!values?.talkbgImg?.id) && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => {
                                    setFieldsValue({ talkbgImg: { url: '', name: '', id: '' } })
                                    updateForm()
                                }} />}
                            </Flex>
                            <Button size='small' onClick={() => setSelectImgName('talkbgImg')}>{text.replace + ' '}</Button>
                        </Flex>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText128}--{text.popupText372}</div>
                            <Switch checked={values?.isAlphaHit} onChange={(checked: boolean) => {
                                setFieldsValue({ isAlphaHit: checked })
                                updateForm()
                            }} />
                        </Flex>
                    </>}
                    {/* 设置默认对话框 */}
                    <Flex align='center' className={`${style.formItem}`} wrap='wrap'>
                        <div className={style.tl}>{text.uiText5}</div>
                        <Radio checked={!!props.isDefault} disabled={!!props.isDefault} onChange={() => props.onSetDefault()} >{text.uiText6}</Radio>
                    </Flex>
                    {selectKey !== 0 && <div className={style.tl} style={{ padding: '30px 20px 10px' }}>{getFormTitle()}</div>}
                    {/* 图片相关表单 */}
                    {selectImg && <>
                        {
                            selectImg.key === imgList[1].key && values?.roleType === 'spine' ? <>
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.codeText3}</div>
                                    <Space align='center'>
                                        <Form.Item noStyle name={['avatarSpine', 'scale']}>
                                            <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} suffix="%" />
                                        </Form.Item>
                                    </Space>
                                </Flex>
                                <UiFormXY x={(values?.[selectImg.name] as UIImg1Type)?.x} y={(values?.[selectImg.name] as UIImg1Type)?.y} onChange={(data) => setFieldsValue({ [selectImg.name]: data })} onUpdate={updateForm} />
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.codeText4}</div>
                                    <Space align='center'>
                                        <Form.Item noStyle name={['avatarSpine', 'opacity']}>
                                            <Slider style={{ width: 120 }} onChangeComplete={updateForm} min={0} max={100} tooltip={{ formatter: val => `${val}%` }} />
                                        </Form.Item>
                                        <Form.Item noStyle name={['avatarSpine', 'opacity']}>
                                            <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} max={100} suffix="%" />
                                        </Form.Item>
                                    </Space>
                                </Flex>
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.popupText27}</div>
                                    <Form.Item noStyle name={['avatar', 'index']}>
                                        <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} />
                                    </Form.Item>
                                </Flex>
                                {/* 选择皮肤 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.selectSkin}</div>
                                    <Button block className='ellipsis' onClick={() => setSpineOptionModeFn(0)}>{values?.avatarSpine?.skinData?.length ? values?.avatarSpine?.skinData.map(item => item.action_name).join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                                </Flex>
                                {/* 选择动作 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.selectAction}</div>
                                    <Button block className='ellipsis' onClick={() => setSpineOptionModeFn(1)}>{values?.avatarSpine?.animationData?.length ? values?.avatarSpine?.animationData.join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                                </Flex>
                                {/* 播放模式 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.playMode}</div>
                                    <Form.Item noStyle name={['avatarSpine', 'type']}>
                                        <Select
                                            style={{ flex: 1 }}
                                            options={[{ value: 0, label: text.orderlyPlay }, { value: 1, label: text.unorderlyPlay }]}
                                            onChange={() => { updateForm() }}
                                        />
                                    </Form.Item>
                                </Flex>
                                {/* 播放延时 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.delayPlay}</div>
                                    <TimeInputNumer onBlur={updateForm} style={{ flex: 1 }} value={(values?.avatarSpine?.playDelay / 1000) || 0} onChange={playDelay => { setFieldsValue({ avatarSpine: { playDelay } }) }} />
                                </Flex>
                                {/* 播放次数 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <Flex align='center' gap={5} className={style.tl} style={{ width: 90 }}><Tooltip title={text.popupText333}><QuestionCircleFilled style={{ fontSize: 16, }} /></Tooltip>{text.playCount}</Flex>
                                    <Form.Item noStyle name={['avatarSpine', 'loopCount']}><AppInputNumber onBlur={updateForm} style={{ flex: 1 }} min={-1} /></Form.Item>
                                </Flex>
                                {/* 播放速度 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.playSpeed}</div>
                                    <Form.Item noStyle name={['avatarSpine', 'timeScale']}><AppInputNumber onBlur={updateForm} style={{ flex: 1 }} min={0} /></Form.Item>
                                </Flex>
                                {/* 水平翻转 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.codeText5}</div>
                                    <Form.Item noStyle name={['avatarSpine', 'horizontalFlip']}><Switch onChange={updateForm} /></Form.Item>
                                </Flex>
                                {/* 垂直翻转 */}
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.codeText6}</div>
                                    <Form.Item noStyle name={['avatarSpine', 'verticalFlip']}><Switch onChange={updateForm} /></Form.Item>
                                </Flex>
                            </> : <>
                                <UIFormWidthHeight lock height={(values?.[selectImg.name] as UIImg1Type)?.h} width={(values?.[selectImg.name] as UIImg1Type)?.w} onWChange={(w) => setFieldsValue({ [selectImg.name]: { w, h: Math.floor(getFieldValue([selectImg.name, 'height']) / getFieldValue([selectImg.name, 'width']) * w) } })} onHChange={(h) => setFieldsValue({ [selectImg.name]: { h, w: Math.floor(getFieldValue([selectImg.name, 'width']) / getFieldValue([selectImg.name, 'height']) * h) } })} onUpdate={updateForm} />
                                <UiFormXY x={(values?.[selectImg.name] as UIImg1Type)?.x} y={(values?.[selectImg.name] as UIImg1Type)?.y} onChange={(data) => setFieldsValue({ [selectImg.name]: data })} onUpdate={updateForm} />
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.codeText4}</div>
                                    <Space align='center'>
                                        <Form.Item noStyle name={[selectImg.name, 'opacity']}>
                                            <Slider style={{ width: 120 }} onChangeComplete={updateForm} min={0} max={100} tooltip={{ formatter: val => `${val}%` }} />
                                        </Form.Item>
                                        <Form.Item noStyle name={[selectImg.name, 'opacity']}>
                                            <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} max={100} suffix="%" />
                                        </Form.Item>
                                    </Space>
                                </Flex>
                                <Flex align='center' className={`${style.formItem}`}>
                                    <div className={style.tl}>{text.popupText27}</div>
                                    <Form.Item noStyle name={[selectImg.name, 'index']}>
                                        <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} />
                                    </Form.Item>
                                </Flex>
                            </>
                        }

                    </>}
                    {/* 文字相关表单 */}
                    {selectTextName && <>
                        <UIFormWidthHeight lock height={(values?.[selectTextName] as any)?.h} width={(values?.[selectTextName] as any)?.w} onWChange={(w) => setFieldsValue({ [selectTextName]: { w } })} onHChange={(h) => setFieldsValue({ [selectTextName]: { h } })} onUpdate={updateForm} />
                        <UiFormXY x={(values?.[selectTextName] as UIImg1Type)?.x} y={(values?.[selectTextName] as UIImg1Type)?.y} onChange={(data) => setFieldsValue({ [selectTextName]: data })} onUpdate={updateForm} />
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText27}</div>
                            <Form.Item noStyle name={[selectTextName, 'index']}>
                                <AppInputNumber onBlur={updateForm} style={{ width: 100 }} min={0} />
                            </Form.Item>
                        </Flex>
                    </>}
                    {/* 对话文字表单 */}
                    {selectKey === 2 && <>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText125}</div>
                            <Form.Item name={['text', 'horizontalAlign']} noStyle>
                                <Select onChange={updateForm} style={{ width: 200 }} options={horizontalOptions} />
                            </Form.Item>
                            <Form.Item name={['text', 'verticalAlign']} noStyle>
                                <Select onChange={updateForm} style={{ width: 200 }} options={verticalOptions} />
                            </Form.Item>
                        </Flex>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.lineHeight}</div>
                            <Form.Item name={['text', 'lineHeight']} noStyle>
                                <Select onChange={updateForm} style={{ width: 200 }} options={LineHeightOptions} />
                            </Form.Item>
                        </Flex>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText126}</div>
                            <Form.Item name='dialogType' noStyle>
                                <Select onChange={updateForm} style={{ width: 200 }} options={dialogTypeOption} />
                            </Form.Item>
                        </Flex>
                    </>}
                    {/* 隐藏对话框按钮 */}
                    {selectKey === 6 && <>
                        <UiFormXY x={values?.hideBtnData?.x} y={values?.hideBtnData?.y} onChange={(data) => setFieldsValue({ hideBtnData: { ...data } })} onUpdate={updateForm} />
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.codeText3}</div>
                            <Form.Item name={['hideBtnData', 'scale']} noStyle>
                                <AppInputNumber min={0} suffix='%' />
                            </Form.Item>
                        </Flex>
                        <div className={`${style.formItem}`}>
                            <div className={style.tl}>{text.uiText15}</div>
                            <Flex align='center' className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText48}</div>
                                <Form.Item name={['hideBtnData', 'content']} noStyle>
                                    <Input onBlur={updateForm} />
                                </Form.Item>
                            </Flex>
                            {/* 正常态 */}
                            <UIFormImg title={text.popupText45} data={values?.hideBtnSN} onChange={hideBtnSN => { setFieldsValue({ hideBtnSN, hideBtnData: { scale: 100 } }); updateForm() }} />
                            {/* 悬停态 */}
                            <UIFormImg title={text.popupText290} data={values?.hideBtnSH} onChange={hideBtnSH => { setFieldsValue({ hideBtnSH }); updateForm() }} />
                            {/* 点击态 */}
                            <UIFormImg title={text.popupText46} data={values?.hideBtnSP} onChange={hideBtnSP => { setFieldsValue({ hideBtnSP }); updateForm() }} />
                        </div>
                        <div className={`${style.formItem}`}>
                            <div className={style.tl}>{text.uiText16}</div>
                            <Flex align='center' className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText48}</div>
                                <Form.Item name={['hideBtnData', 'content2']} noStyle>
                                    <Input onBlur={updateForm} />
                                </Form.Item>
                            </Flex>
                            {/* 正常态 */}
                            <UIFormImg title={text.popupText45} data={values?.hideBtnHN} onChange={hideBtnHN => { setFieldsValue({ hideBtnHN }); updateForm() }} />
                            {/* 悬停态 */}
                            <UIFormImg title={text.popupText290} data={values?.hideBtnHH} onChange={hideBtnHH => { setFieldsValue({ hideBtnHH }); updateForm() }} />
                            {/* 点击态 */}
                            <UIFormImg title={text.popupText46} data={values?.hideBtnHP} onChange={hideBtnHP => { setFieldsValue({ hideBtnHP }); updateForm() }} />
                        </div>
                    </>}
                    {/* 自动播放按钮 */}
                    {selectKey === 7 && <>
                        <UiFormXY x={values?.autoBtnData?.x} y={values?.autoBtnData?.y} onChange={(data) => setFieldsValue({ autoBtnData: { ...data } })} onUpdate={updateForm} />
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.codeText3}</div>
                            <Form.Item name={['autoBtnData', 'scale']} noStyle>
                                <AppInputNumber min={0} suffix='%' />
                            </Form.Item>
                        </Flex>
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.popupText48}</div>
                            <Form.Item name={['autoBtnData', 'content']} noStyle>
                                <Input onBlur={updateForm} />
                            </Form.Item>
                        </Flex>
                        <div className={`${style.formItem}`}>
                            <div className={style.tl}>{text.uiText22}</div>
                            <Flex align='center' className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText48}</div>
                                <Form.Item name={['autoBtnData', 'content']} noStyle>
                                    <Input onBlur={updateForm} />
                                </Form.Item>
                            </Flex>
                            {/* 正常态 */}
                            <UIFormImg title={text.popupText45} data={values?.autoBtnSN} onChange={autoBtnSN => { setFieldsValue({ autoBtnSN, autoBtnData: { scale: 100 } }); updateForm() }} />
                            {/* 悬停态 */}
                            <UIFormImg title={text.popupText290} data={values?.autoBtnSH} onChange={autoBtnSH => { setFieldsValue({ autoBtnSH }); updateForm() }} />
                            {/* 点击态 */}
                            <UIFormImg title={text.popupText46} data={values?.autoBtnSP} onChange={autoBtnSP => { setFieldsValue({ autoBtnSP }); updateForm() }} />
                        </div>
                        <div className={`${style.formItem}`}>
                            <div className={style.tl}>{text.uiText23}</div>
                            <Flex align='center' className={`${style.formItem}`}>
                                <div className={style.tl}>{text.popupText48}</div>
                                <Form.Item name={['autoBtnData', 'content2']} noStyle>
                                    <Input onBlur={updateForm} />
                                </Form.Item>
                            </Flex>
                            {/* 正常态 */}
                            <UIFormImg title={text.popupText45} data={values?.autoBtnAN} onChange={autoBtnAN => { setFieldsValue({ autoBtnAN }); updateForm() }} />
                            {/* 悬停态 */}
                            <UIFormImg title={text.popupText290} data={values?.autoBtnAH} onChange={autoBtnAH => { setFieldsValue({ autoBtnAH }); updateForm() }} />
                            {/* 点击态 */}
                            <UIFormImg title={text.popupText46} data={values?.autoBtnAP} onChange={autoBtnAP => { setFieldsValue({ autoBtnAP }); updateForm() }} />
                        </div>
                    </>}
                    {formHolder}
                </Form>
            </div>
        </div>
        <div className={style.colResizeBlock} style={{ right: rightWidth }} onMouseDown={(e) => {
            setRightResizing(true)
            const { screenX, screenY } = e
            mousePos.current = { screenX, screenY, width: rightWidth }
        }} />
        {
            selectImgName && <UITemplateModal selectSpine={selectImgName === 'avatar'} flag={flag} setFlag={setFlag} selectImg={(data) => {
                const { height, width, url, id, name, spineId } = data
                setSelectImgName('')
                if (selectImgName === 'avatar') {
                    if (spineId) {
                        setAvatarSpineData(data)
                        setFieldsValue({
                            roleType: 'spine',
                            avatarSpine: {
                                ...getInitData().avatarSpine,
                                res_id: '$' + spineId
                            }
                        })
                    } else {
                        setFieldsValue({
                            roleType: '',
                            avatar: {
                                width, height, w: width, h: height, url, name, id
                            }
                        })
                    }
                } else {
                    setFieldsValue({
                        [selectImgName]: {
                            width, height, w: width, h: height, url, name, id
                        }
                    })
                }
                updateForm()
            }} open onOk={() => setSelectImgName('')} onCancel={() => setSelectImgName('')} />
        }
        {
            loading && <Flex align='center' className={style.loadingBlock} justify='center'>
                <Spin tip={text.saving} size="large" >
                    <div style={{
                        padding: 50,
                        background: 'rgba(0, 0, 0, 0.05)',
                        borderRadius: 4,
                    }} />
                </Spin>
            </Flex>
        }
        {isInit && <Flex className={style.initLoading} align='center' justify='center'><Spin size="large" /></Flex>}
        <SpineOptionsModal selectAnimateList={values?.avatarSpine?.animationData} onSelectAnimate={(animationData) => { setFieldsValue({ avatarSpine: { animationData } }); setSpineOptionMode(-1); updateForm() }} selectSkinList={values?.avatarSpine?.skinData} onSelectSkin={(skinData) => { setFieldsValue({ avatarSpine: { skinData } }); setSpineOptionMode(-1); updateForm() }} onCancel={() => { setSpineOptionMode(-1) }} spineId={values?.avatarSpine?.res_id?.replace?.('$', '')} partVarOptions={[]} mode={spineOptionMode} open={spineOptionMode === 0 || spineOptionMode === 1} />
    </div >
}
export default DialogBox