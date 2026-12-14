import style from './index.module.scss'
import { Button, Flex, Form, Space, Spin } from "antd"
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import EditorWindow from './components/editor-window'
import { DragControl } from './components/drag-control'
import Image from 'next/image'
import { BtnFormItem } from './components/ui-btn-edit'
import { UIBackGroundFormItem } from './components/ui-background-edit'
import { UISliderFormItem, UISliderView } from './components/ui-slider-edit'
import { UISliderType, SetupForm } from '@/types/uiFormType'
import { editUIApi, getUIRecoverApi, queryUIApi } from '@/app/api/UI'
import { LanguageContext } from '@/app/context/languageContext'
import { getInteger } from '@/common'
import { useModalContext } from '@/app/context/modalHooksContext'

/**初始化表单数据 */
function getInitData(): SetupForm {
    const sliderInit = { nBtnHeight: 32, nBtnWidth: 32, nBtnName: '', nBtnId: '', nBtnUrl: '', aBtnHeight: 21, aBtnWidth: 113, aBtnName: '', aBtnId: '', aBtnUrl: '', sliderFrontHeight: 21, sliderFrontWidth: 411, sliderFrontName: '', sliderFrontId: '', sliderFrontUrl: '', sliderBackHeight: 21, sliderBackWidth: 500, sliderBackId: '', sliderBackName: '', sliderBackUrl: '', hBtnHeight: 0, hBtnId: '', hBtnName: '', hBtnUrl: '', hBtnWidth: 0 }
    return {
        bgImg: { height: 720, width: 1280, name: '', url: '', id: '', x: 0, y: 0, w: 1280, h: 720 },
        talkSilder: { ...sliderInit, x: 76, y: -131 },
        autoSilder: { ...sliderInit, x: 32, y: -42, },
        musicSilder: { ...sliderInit, x: 85, y: 82, },
        soundSlider: { ...sliderInit, x: 88, y: 173, },
        closeBtn: { x: 547, y: -289, nHeight: 48, nWidth: 48, w: 48, h: 48, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aId: '', aName: '', aUrl: '', hHeight: 0, hId: '', hName: '', hUrl: '', hWidth: 0 }
    }
}
/**环境设置UI编辑 */
// eslint-disable-next-line no-unused-vars
const Setup = (props: { id: string, onBgChange: (url: string) => void }) => {
    const [scale, setScale] = useState(0.8);//缩放比例
    const text = useContext(LanguageContext);
    const { modal } = useModalContext();
    const [loading, setLoading] = useState(false)
    const [form] = Form.useForm<SetupForm>();
    const { setFieldsValue, validateFields } = form
    const values = Form.useWatch([], form);

    const [isInit, setIsInit] = useState(true);//初始化完成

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

    const [selectKey, setSelectKey] = useState(0);//选中模块key  1背景 2 对话播放速度设置条 3对话切换间隔速度设置条 4音乐音量设置条 5音效音量设置条 6关闭按钮

    /**设置条列表 */
    const sliderlist: { key: number, title: string, name: keyof SetupForm }[] = [
        { key: 2, title: text.uiFormTitle30, name: 'talkSilder' },//对话播放速度设置条
        { key: 3, title: text.uiFormTitle31, name: 'autoSilder' },//对话切换间隔速度设置条
        { key: 4, title: text.uiFormTitle32, name: 'musicSilder' },//音乐音量设置条
        { key: 5, title: text.uiFormTitle33, name: 'soundSlider' },//音效音量设置条
    ]
    const selectSlider = sliderlist.find(v => v.key === selectKey)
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

    /**获取表单标题 */
    function getFormTitle() {
        if (selectKey === 0) return text.uiFormTitle34;//设置属性
        if (selectKey === 1) return text.uiFormTitle2;//背景属性
        if (selectSlider) return text.uiFormTitle35;//设置条属性
        if (selectKey === 6) return text.uiFormTitle15;//关闭按钮属性
        return ''
    }
    /**编辑api */
    async function update(data: string) {
        setLoading(true)
        try {
            await editUIApi({ data, id: props.id, type: 1, uiType: 'ui_setup' })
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
    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof SetupForm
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
                        {values?.bgImg?.url ? <Image draggable={false} src={values?.bgImg?.url} alt="" width={values?.bgImg?.width} height={values?.bgImg?.height} /> : <div className={style.UIholder} />}
                    </DragControl>
                    {sliderlist.map(item => {
                        const { sliderBackUrl, sliderFrontUrl, nBtnUrl, x, y, sliderBackHeight, sliderBackWidth } = (values?.[item.name] || {}) as UISliderType
                        return <DragControl scale={scale} x={x} y={y} key={item.key} itemValue={item.key} selectValue={selectKey} onChange={(data) => { setFieldsValue({ [item.name]: data }); updateForm() }}>
                            <UISliderView scale={scale} w={sliderBackWidth} h={sliderBackHeight} sliderBackUrl={sliderBackUrl} sliderFrontUrl={sliderFrontUrl} nBtnUrl={nBtnUrl} />
                        </DragControl>
                    })}
                    <DragControl scale={scale} itemValue={6} selectValue={selectKey} onChange={(closeBtn) => { setFieldsValue({ closeBtn }); updateForm(); }} x={values?.closeBtn?.x} y={values?.closeBtn?.y} w={values?.closeBtn?.w} h={values?.closeBtn?.h} width={values?.closeBtn?.nWidth} height={values?.closeBtn?.nHeight} resizable>
                        {values?.closeBtn?.nUrl ? <Image draggable={false} src={values?.closeBtn?.nUrl} alt="" width={10} height={10} /> : <div className={style.UIholder} />}
                    </DragControl>
                </div>
            </EditorWindow>
        </div >
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView}`}>
                <div className={style.topTitle}>{getFormTitle()}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    {selectKey === 0 && <Flex className={`${style.formItem}`}>
                        <div className={style.tl}>ID</div>
                        <div className='value'>{props.id}</div>
                    </Flex>}
                    {selectKey === 1 && <UIBackGroundFormItem name='bgImg' onUpdate={updateForm} />}
                    {selectSlider && <UISliderFormItem key={selectSlider.key} onUpdate={updateForm} title={selectSlider.title} name={selectSlider.name} />}
                    {selectKey === 6 && <BtnFormItem onUpdate={updateForm} name='closeBtn' />}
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
export default memo(Setup)

//字符串生成
function getDataStr(inputData: SetupForm) {
    const code = `var setting=win.data_getGameSetting();
var bg_volume=setting.bg_volume;
var sound_volume=setting.sound_volume;
var dialog_speed=setting.dialog_speed;
var auto_speed=setting.auto_speed;
async function closeClick() {
            setting.bg_volume = bg_volume;
            setting.sound_volume = sound_volume;
            setting.dialog_speed = dialog_speed;
            setting.auto_speed = auto_speed;
            win.data_setGameSetting(setting);
            win.ui_removeCurrentUI();
}
await win.ui_createCom({
  in_node_name: '',
  tab: {
    com_type: UIComType.Image,
    name: '背景'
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

await win.ui_createCom({
  in_node_name: '',
  tab: {
    com_type: UIComType.Button,
    name: '关闭按钮'
  },
  node: {
    active: true,
    position: { x: ${getInteger(inputData?.closeBtn?.x)}, y: ${getInteger(inputData?.closeBtn?.y)} },
    scale: { x: ${getInteger(inputData.closeBtn.w / inputData.closeBtn.nWidth * 100)}, y: ${getInteger(inputData.closeBtn.w / inputData.closeBtn.nWidth * 100)} },
    layer: Layers.Enum.UI_2D, 
    index: 0,
    onClick:closeClick,
    isSound: false,
    click_sound_resId: '$66865c3cf57dde3a7535fe2e',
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
        com_type: UIComType.PSlider,
        name: "sp_music"
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.musicSilder?.x)}, y: ${getInteger(inputData?.musicSilder?.y)}, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 100, y: 100, z: 100 },
        layer: Layers.Enum.UI_2D,
        onClick: null
    },
    transform: {
        size: { width: ${getInteger(inputData?.musicSilder?.sliderBackWidth)}, height: ${getInteger(inputData?.musicSilder?.sliderBackHeight)} },
        anchor: {
            x: 0.5,
            y: 0.5
        }
    },
    sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.SLICED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.musicSilder?.sliderBackId}'
    },
    slider: {
        direction: 0,
        progress: bg_volume,
        slideEvents: (progress) => {
                        bg_volume = progress;
                        win.audio_playBGM_volume(progress);
                    }
    },
   handle_button: {
                nRes_id: '${'$' + inputData?.musicSilder?.nBtnId}',
                pRes_id: '${'$' + inputData?.musicSilder?.aBtnId}',
                hRes_id: '${'$' + inputData?.musicSilder?.hBtnId}',
            },
    progress_sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.FILLED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.musicSilder?.sliderFrontId}'
    },
    childs: []
});
await win.ui_createCom({
    tab: {
        com_type: UIComType.PSlider,
        name: "sp_soundEffect"
    },
    node: {
        active: true,
        position: {  x: ${getInteger(inputData?.soundSlider?.x)}, y: ${getInteger(inputData?.soundSlider?.y)}, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 100, y: 100, z: 100 },
        layer: Layers.Enum.UI_2D,
        onClick: null
    },
    transform: {
        size: { width: ${getInteger(inputData?.soundSlider?.sliderBackWidth)}, height: ${getInteger(inputData?.soundSlider?.sliderBackHeight)} },
        anchor: {
            x: 0.5,
            y: 0.5
        }
    },
    sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.SLICED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.soundSlider?.sliderBackId}'
    },
    slider: {
        direction: 0,
        progress: sound_volume ,
        slideEvents: (progress) => {
                       sound_volume = progress;
                       win.audio_playSound_volume(progress);
                    }
    },
    handle_button: {
                    nRes_id: '${'$' + inputData?.soundSlider?.nBtnId}',
                    pRes_id: '${'$' + inputData?.soundSlider?.aBtnId}',
                    hRes_id: '${'$' + inputData?.soundSlider?.hBtnId}',
            },
    progress_sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.FILLED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.soundSlider?.sliderFrontId}'
    },
    childs: []
});
await win.ui_createCom({
    tab: {
        com_type: UIComType.PSlider,
        name: "sp_dialog"
    },
    node: {
        active: true,
        position: {  x: ${getInteger(inputData?.talkSilder?.x)}, y: ${getInteger(inputData?.talkSilder?.y)}, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 100, y: 100, z: 100 },
        layer: Layers.Enum.UI_2D,
        onClick: null
    },
    transform: {
        size: { width: ${getInteger(inputData?.talkSilder?.sliderBackWidth)}, height: ${getInteger(inputData?.talkSilder?.sliderBackHeight)} },
        anchor: {
            x: 0.5,
            y: 0.5
        }
    },
    sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.SLICED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.talkSilder?.sliderBackId}'
    },
    slider: {
        direction: 0,
        progress: dialog_speed ,
        slideEvents: (progress) => {
                     dialog_speed = progress;
                    }
    },
   handle_button: {
                nRes_id: '${'$' + inputData?.talkSilder?.nBtnId}',
                pRes_id: '${'$' + inputData?.talkSilder?.aBtnId}',
                hRes_id: '${'$' + inputData?.talkSilder?.hBtnId}',
            },
    progress_sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.FILLED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.talkSilder?.sliderFrontId}'
    },
    childs: []
});
await win.ui_createCom({
    tab: {
        com_type: UIComType.PSlider,
        name: "sp_auto"
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.autoSilder?.x)}, y: ${getInteger(inputData?.autoSilder?.y)}, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 100, y: 100, z: 100 },
        layer: Layers.Enum.UI_2D,
        onClick: null
    },
    transform: {
        size: { width: ${getInteger(inputData?.autoSilder?.sliderBackWidth)}, height: ${getInteger(inputData?.autoSilder?.sliderBackHeight)} },
        anchor: {
            x: 0.5,
            y: 0.5
        }
    },
    sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.SLICED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.autoSilder?.sliderBackId}'
    },
    slider: {
        direction: 0,
        progress: auto_speed ,
        slideEvents: (progress) => {
                        auto_speed = progress;
                    }
    },
    handle_button: {
                nRes_id: '${'$' + inputData?.autoSilder?.nBtnId}',
                pRes_id: '${'$' + inputData?.autoSilder?.aBtnId}',
                hRes_id: '${'$' + inputData?.autoSilder?.hBtnId}',
            },
    progress_sprite: {
        enabled:true,
        color:  "rgba(255, 255, 255, 1)",
        sizeMode: Sprite.SizeMode.CUSTOM,
        type: Sprite.Type.FILLED,
        trim: true,
        slicedData: {
            insetTop: 10,
            insetBottom: 10,
            insetLeft: 10,
            insetRight: 10
        },
        res_id: '${'$' + inputData?.autoSilder?.sliderFrontId}'
    },
    childs: []
});`
    console.log('---环境设置 生成代码', code)
    const obj = {
        data: inputData,
        code
    }
    return JSON.stringify(obj)
}