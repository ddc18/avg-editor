import { DragControl } from './components/drag-control'
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Flex, Form, Select, Space, Spin } from 'antd';
import EditorWindow from './components/editor-window';
import UIFormWidthHeight from "./components/ui-form-WH";
import Image from 'next/image';
import { UIBackGroundFormItem } from './components/ui-background-edit';
import { BtnFormItem } from './components/ui-btn-edit';
import style from './index.module.scss'
import { UIImgType, UIBtnType, UITextareaType } from '@/types/uiFormType';
import { UIFormFont } from './components/ui-form-font';
import UiFormXY from './components/ui-form-XY';
import { LineHeightOptions } from '@/common/config';
import { editUIApi, getUIRecoverApi, queryUIApi } from '@/app/api/UI';
import { LanguageContext } from '@/app/context/languageContext';
import { getInteger } from '@/common';
import { useModalContext } from '@/app/context/modalHooksContext';

interface ReviewForm {
    /**背景图 */
    bgImg: UIImgType,
    /**文本框 */
    textarea: UITextareaType,
    /**关闭按钮 */
    closeBtn: UIBtnType,
}

/**获取表单初始化数据 */
function getInitData(): ReviewForm {
    return {
        bgImg: { height: 720, width: 1280, name: '', url: '', id: '', x: 0, y: 0, h: 720, w: 1280, },
        closeBtn: { x: 547, y: -289, nHeight: 48, nWidth: 48, w: 48, h: 48, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aId: '', aName: '', aUrl: '', hHeight: 0, hWidth: 0, hId: '', hName: '', hUrl: '' },
        textarea: { lineHeight: 1.5, x: 0, y: 0, color: 'rgb(0, 0, 0)', w: 830, h: 370, bold: false, italic: false, fontSize: 22, fontFamily: 'AlibabaPuHuiTi' }
    }
}
// eslint-disable-next-line no-unused-vars
const Review = (props: { id: string, onBgChange: (url: string) => void }) => {
    const [scale, setScale] = useState(0.8);//缩放比例
    const text = useContext(LanguageContext);
    const { modal } = useModalContext();
    const [loading, setLoading] = useState(false)
    const [form] = Form.useForm<ReviewForm>();//表单
    const { setFieldsValue, validateFields } = form
    const values = Form.useWatch([], form);//表单值
    const [isInit, setIsInit] = useState(true)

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

    const [selectKey, setSelectKey] = useState(0)
    /**更新背景图同步到目录 */
    useEffect(() => {
        if (!isInit) {
            props.onBgChange(values.bgImg.url)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isInit, values])
    /**初始化 */
    async function init() {
        try {
            const res = await queryUIApi(props.id)
            try {
                const data = JSON.parse(res.data)?.data || getInitData()
                setFieldsValue(data)
            } catch (_) { setFieldsValue(getInitData()) }
        } catch (e) {
            console.error(e)
        }
        setIsInit(false);
    }
    useEffect(() => {
        init()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    /**编辑api */
    async function update(data: string) {
        setLoading(true)
        try {
            await editUIApi({ data, id: props.id, type: 1, uiType: 'ui_review' })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }
    /**更新数据 */
    async function updateForm() {
        try {
            const formData = await validateFields({ validateOnly: true })
            await update(getDataStr(formData))
        } catch (e) {
            console.error(e)
        }
    }
    /**还原UI */
    async function recoverUI() {
        try {
            const res = await getUIRecoverApi(props.id)
            const data = JSON.parse(res.data).data
            setFieldsValue(data)
            await updateForm()
        } catch (e) {
            console.error(e)
        }
    }
    /**表单标题 */
    function getFormTitle() {
        if (selectKey === 0) return text.uiFormTitle28;//回放属性
        if (selectKey === 1) return text.uiFormTitle2;//背景属性
        if (selectKey === 2) return text.uiFormTitle29;//文本框属性
        if (selectKey === 3) return text.uiFormTitle15;//关闭按钮属性
        return ''
    }
    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof ReviewForm
            return Object.keys(data[name]).map(key => <Form.Item key={name + key} name={[name, key]} hidden noStyle><div /></Form.Item>)
        })
    }, [])
    return <div className={style.uiEditor} >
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
                        title: text.warning, content: text.uiText1, okText: text.confirm, cancelText: text.cancel, onOk: recoverUI
                    })}>{text.uiBtn4}</Button>
                </Space>
            </Flex>}>
                <div className={style.canvas}>
                    <div className={style.backBox} />

                    <DragControl scale={scale} itemValue={1} selectValue={selectKey} onChange={(bgImg) => { setFieldsValue({ bgImg }); updateForm() }} h={values?.bgImg?.h} w={values?.bgImg?.w} x={values?.bgImg?.x} y={values?.bgImg?.y} height={values?.bgImg?.height} width={values?.bgImg?.width} resizable>
                        {values?.bgImg?.url ? <Image draggable={false} src={values?.bgImg?.url} alt='' width={values?.bgImg?.width} height={values?.bgImg?.height} /> : <div className={style.UIholder} />}
                    </DragControl>
                    <DragControl scale={scale} itemValue={2} selectValue={selectKey} x={values?.textarea?.x} y={values?.textarea?.y} w={values?.textarea?.w} h={values?.textarea?.h} onChange={(textarea) => { setFieldsValue({ textarea }); updateForm() }} resizable>
                        <div className={style.UITextarea}>
                            <div className={style.UITextContent} style={{ fontFamily: values?.textarea?.fontFamily, fontStyle: values?.textarea?.italic ? "italic" : "normal", fontWeight: values?.textarea?.bold ? "bold" : "normal", color: values?.textarea?.color, fontSize: values?.textarea?.fontSize + 'px', lineHeight: values?.textarea?.lineHeight }} dangerouslySetInnerHTML={{ __html: text.uiText13 }} />
                        </div>
                    </DragControl>
                    <DragControl scale={scale} itemValue={3} selectValue={selectKey} onChange={(closeBtn) => { setFieldsValue({ closeBtn }); updateForm(); }} x={values?.closeBtn?.x} y={values?.closeBtn?.y} w={values?.closeBtn?.w} h={values?.closeBtn?.h} width={values?.closeBtn?.nWidth} height={values?.closeBtn?.nHeight} resizable>
                        {values?.closeBtn?.nUrl ? <Image draggable={false} width={10} height={10} src={values?.closeBtn?.nUrl} alt='' /> : <div className={style.UIholder} />}
                    </DragControl>
                </div>
            </EditorWindow>
        </div >
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView} ${style.coverForm}`}>
                <div className={style.topTitle}>{getFormTitle()}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    {selectKey === 0 && <Flex className={`${style.formItem}`}>
                        <div className={style.tl}>ID</div>
                        <div className='value'>{props.id}</div>
                    </Flex>}
                    {selectKey === 1 && <UIBackGroundFormItem name='bgImg' onUpdate={updateForm} />}
                    {selectKey === 2 && <>
                        <UIFormWidthHeight height={values?.textarea?.h} width={values?.textarea?.w} onHChange={(h) => setFieldsValue({ textarea: { h } })} onWChange={(w) => setFieldsValue({ textarea: { w } })} onUpdate={updateForm} />
                        <UiFormXY x={values?.textarea?.x} y={values?.textarea?.y} onChange={(textarea) => setFieldsValue({ textarea })} onUpdate={updateForm} />
                        <UIFormFont title={text.characters} onUpdate={updateForm} bold={values?.textarea?.bold} italic={values?.textarea?.italic} color={values?.textarea?.color} fontSize={values?.textarea?.fontSize} fontFamily={values?.textarea?.fontFamily} onChange={(textarea) => { setFieldsValue({ textarea }) }} />
                        {/* 行距 */}
                        <Flex align='center' className={`${style.formItem}`}>
                            <div className={style.tl}>{text.lineHeight}</div>
                            <Form.Item noStyle name={['textarea', 'lineHeight']}>
                                <Select
                                    onChange={updateForm}
                                    style={{ width: 120 }}
                                    options={LineHeightOptions}
                                />
                            </Form.Item>
                        </Flex>
                    </>}
                    {selectKey === 3 && <BtnFormItem onUpdate={updateForm} name='closeBtn' />}
                    {formHolder}
                </Form>
            </div>
        </div >
        <div className={style.colResizeBlock} style={{ right: rightWidth }} onMouseDown={(e) => {
            setRightResizing(true)
            const { screenX, screenY } = e
            mousePos.current = { screenX, screenY, width: rightWidth }
        }} />
        {loading && <Flex align='center' className={style.loadingBlock} justify='center'>
            <Spin tip={text.saving} size="large" >
                <div style={{
                    padding: 50,
                    background: 'rgba(0, 0, 0, 0.05)',
                    borderRadius: 4,
                }} />
            </Spin>
        </Flex>}
        {isInit && <Flex className={style.initLoading} align='center' justify='center'><Spin size="large" /></Flex>}
    </div >;
}
export default memo(Review)





//字符串生成
function getDataStr(inputData: ReviewForm) {
    const code = `await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Image,
        name: 'bg'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.bgImg?.x)}, y: ${getInteger(inputData?.bgImg?.y)} },
        scale: { x: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)}, y: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0
    },
    transform: {
        size: { width: ${getInteger(inputData?.bgImg?.width)}, height: ${getInteger(inputData?.bgImg?.height)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    sprite: {
        sizeMode: Sprite.SizeMode.TRIMMED,
        type: Sprite.Type.SIMPLE,
        opacity: 100,
        horizontalFlip: false,
        verticalFlip: false,
        res_id: '${'$' + inputData?.bgImg?.id}'
    }
});
async function closeHD() {
    await win.ui_removeCurrentUI();
}
await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: 'btn_close'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.closeBtn?.x)}, y: ${getInteger(inputData?.closeBtn?.y)} },
        scale: { x: ${getInteger(inputData.closeBtn.w / inputData.closeBtn.nWidth * 100)}, y: ${getInteger(inputData.closeBtn.w / inputData.closeBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: closeHD,
        isSound: false,
        click_sound_resId: '$',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData?.closeBtn?.nWidth)}, height: ${getInteger(inputData?.closeBtn?.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: '',
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData?.closeBtn?.nId}',
        pRes_id: '${'$' + inputData?.closeBtn?.aId}',
        hRes_id: '${'$' + inputData?.closeBtn?.hId}',
    }
});
await win.ui_createCom({
   tab: {
       com_type: UIComType.ScrollView,
       name: "ScrollView001"
   },
   node: {
       active: true,
       position: { x: ${getInteger(inputData?.textarea?.x)}, y: ${getInteger(inputData?.textarea?.y)} , z:0 },
       layer: Layers.Enum.UI_2D,
       onClick: null
   },
   transform: {
       size: {width:${getInteger(inputData?.textarea?.w)}, height: ${getInteger(inputData?.textarea?.h)}},
       anchor: {
           x: 0.5,
           y: 0.5
       }
   },
   sprite: {
       enabled: false,
       color: "rgba(255, 255, 255, 1)",
       sizeMode: Sprite.SizeMode.CUSTOM,
       type: Sprite.Type.SLICED,
       trim: true,
       slicedData: {
           insetTop: 10,
           insetBottom: 10,
           insetLeft: 10,
           insetRight: 10
       },
       res_id: null
   },
   scrollView: {
       horizontal: false,
       vertical: true,
       inertia: true,
       brake: 0.75,
       elastic: true,
       bounceDuration: 0.23,
       cancelInnerEvents: true,
       scrollEvents: null,
       layoutAttribute:{
           type: 2,
           resizeMode: 1,
       }
   },
   horizontalScrollBar: null,
   verticalScrollBar: {
       direction: 1,
       enableAutoHide: true,
       autoHideTime: 0.5
   },
   content_Tf: {
       size: {
           width: ${getInteger(inputData?.textarea?.w)}, height: ${getInteger(inputData?.textarea?.h)}
       },
       anchor: {
           x: 0.5,
           y: 1
       }
   },
   content_pos: {
        position: { x: 0, y: 185 }
    },
   childs: []
});

await win.ui_createCom({
    in_node_name: 'ScrollView001',
    tab: { com_type: UIComType.Label, name: "txt_content" },
    node: {
        active: true,
        position: { x: 0, y: 0 },
        layer: Layers.Enum.UI_2D
    },
    transform: {
        size: { width: ${getInteger(inputData?.textarea?.w)}, height: ${getInteger(inputData?.textarea?.h)} },
        anchor: { x: 0.5, y: 0 }
    },
    label: {
        global_style_name:TextStyleData.style_global_text,
        color: "${inputData?.textarea?.color}",
        string: "",
        font:'${inputData?.textarea?.fontFamily}',
        fontSize: ${inputData?.textarea?.fontSize},
        horizontalAlign: HorizontalTextAlignment.LEFT,
        verticalAlign: VerticalTextAlignment.TOP,
        spacing:${inputData?.textarea?.lineHeight},
        overflow: Overflow.RESIZE_HEIGHT,
        isBold: ${!!inputData?.textarea?.bold},
        isItalic: ${!!inputData?.textarea?.italic},
        isUnderline: false,
        outLine: null,
        shadow: null
    },
    childs: []
});
async function getHistoryStoryComplete(arr = null, str = '') {
    await win.act_upAttr({
        target_name: "txt_content", data: {
            label: { string: str }
        }
    });
}
await win.getHistoryStory(getHistoryStoryComplete);`
    const obj = {
        data: inputData,
        code
    }
    console.log('----剧情回放保存代码', code)
    return JSON.stringify(obj)
}