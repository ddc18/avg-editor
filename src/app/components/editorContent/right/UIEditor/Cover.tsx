import style from './index.module.scss'
import { DragControl } from './components/drag-control'
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Flex, Form, Radio, Space, Spin } from 'antd';
import EditorWindow from './components/editor-window';
import Image from 'next/image';
import { UIBackGroundFormItem } from './components/ui-background-edit';
import { BtnFormItem } from './components/ui-btn-edit';
import { getInteger } from '@/common';
import { UIImgType, UIBtnType, UIMusicType } from '@/types/uiFormType';
import { MusicFormItem, MusicUIView } from './components/ui-music-edit';
import { LanguageContext } from '@/app/context/languageContext';
import { editUIApi, getUIRecoverApi, queryUIApi } from '@/app/api/UI';
import { getStoryListApi } from '@/app/api/story';
import { useModalContext } from '@/app/context/modalHooksContext';

interface CoverForm {
    /**背景图 */
    bgImg: UIImgType,
    startBtn: UIBtnType,
    loadBtn: UIBtnType,
    optionBtn: UIBtnType,
    music: UIMusicType,
}
function getInitData(): CoverForm {
    const btninit = { nHeight: 20, nWidth: 113, h: 20, w: 113, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aName: '', aId: '', aUrl: '', hHeight: 0, hWidth: 0, hId: '', hName: '', hUrl: '' }
    return {
        bgImg: { height: 720, width: 1280, name: '', url: '', id: '', x: 0, y: 0, h: 720, w: 1280, },
        startBtn: { ...btninit, x: -474, y: 149 },
        loadBtn: { ...btninit, x: -475, y: 201 },
        optionBtn: { ...btninit, x: -475, y: 255 },
        music: { url: '', id: '', name: '', loop: true, volume: 80, disable: false }
    }
}

/**基本UI封面 */
// eslint-disable-next-line no-unused-vars
const Cover = (props: { id: string; loadId: string; optionId: string; onBgChange: (url: string) => void; isCover: boolean; onSetCover: (id: string) => void }) => {
    const [scale, setScale] = useState(0.8);//缩放比例
    const text = useContext(LanguageContext);
    const { modal } = useModalContext();
    const [loading, setLoading] = useState(false)
    const [form] = Form.useForm<CoverForm>();//表单
    const { setFieldsValue, validateFields } = form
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

    /**更新背景图同步到目录 */
    useEffect(() => {
        if (!isInit) {
            props.onBgChange(values.bgImg.url)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isInit, values])
    const [selectKey, setSelectKey] = useState(0)//选中模块 // 1背景 2开始按钮 3继续按钮 4设置按钮 5背景音乐

    const firstStoryIdRef = useRef<string>('')

    /**按钮列表 */
    const btnlist: { key: number, title: string, name: keyof CoverForm }[] = [
        { key: 2, title: text.uiBtn1, name: 'startBtn' },
        { key: 3, title: text.uiBtn2, name: 'loadBtn' },
        { key: 4, title: text.uiBtn3, name: 'optionBtn' },
    ]
    const selectBtn = btnlist.find(item => item.key === selectKey)

    interface Story {
        children?: Story[];
        key: string
    }
    /**遍历剧情 */
    function findStory(arr: Story[]) {
        arr.forEach(item => {
            if (firstStoryIdRef.current) return
            if (!item.children) { firstStoryIdRef.current = item.key; return }
            findStory(item.children)
        })
    }
    /**获取剧情 */
    async function getStory() {
        try {
            const res = await getStoryListApi()
            const data = JSON.parse(res.data) || []
            findStory(data)
        } catch (e) {
            console.error(e)
        }
    }
    /**初始化 */
    async function init() {
        try {
            const res = await queryUIApi(props.id)
            const data = JSON.parse(res.data)?.data || getInitData()
            setFieldsValue(data)
        } catch (e) {
            console.error(e)
        }
        await getStory()
        setTimeout(() => setIsInit(false), 0)
    }
    useEffect(() => {
        init()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    /**编辑api */
    async function update(data: string) {
        setLoading(true)
        try {
            await editUIApi({ data, id: props.id, type: 2, uiType: 'ui_cover' })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**更新数据 */
    async function updateForm() {
        try {
            const formData = await validateFields({ validateOnly: true })
            await update(getDataStr(formData, props.loadId, props.optionId, firstStoryIdRef.current))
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
    /**右侧表单标题获取 */
    function getFormTitle() {
        if (selectKey === 0) return text.uiFormTitle1
        if (selectKey === 1) return text.uiFormTitle2;
        if (selectBtn) return selectBtn.title
        if (selectKey === 5) return text.uiFormTitle3
        return ''
    }

    function setCover(flag: boolean) {
        props.onSetCover(flag ? props.id : '')
    }

    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof CoverForm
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
                {/* 音乐控件 */}
                <MusicUIView itemValue={5} selectValue={selectKey} url={values?.music?.url} volume={values?.music?.volume} />
                <Space className={style.coverResetBtn} align='center' onMouseDown={(e) => e.stopPropagation()}  >
                    <Button size='large' type='primary' onClick={() => updateForm()}>{text.save}</Button>
                    {/* 恢复默认按钮 */}
                    <Button size='large' onClick={() => modal.confirm({
                        title: text.warning, centered: true, content: text.uiText1, okText: text.confirm, cancelText: text.cancel, onOk: recoverUI
                    })}>{text.uiBtn4}</Button>
                </Space>
            </Flex>}
            >
                <div className={style.canvas} >
                    <div className={style.backBox} />

                    {/* 背景图 */}
                    <DragControl scale={scale} itemValue={1} selectValue={selectKey} onChange={(bgImg) => { setFieldsValue({ bgImg }); updateForm() }} h={values?.bgImg?.h} w={values?.bgImg?.w} x={values?.bgImg?.x} y={values?.bgImg?.y} height={values?.bgImg?.height} width={values?.bgImg?.width} resizable>
                        {values?.bgImg?.url ? <Image draggable={false} src={values?.bgImg?.url} alt="" width={values?.bgImg?.width} height={values?.bgImg?.height} /> : <div className={style.UIholder} />}
                    </DragControl>
                    {/* 按钮控件 */}
                    {btnlist.map(item => {
                        const value = values?.[item.name] as UIBtnType
                        return <DragControl scale={scale} key={item.key} itemValue={item.key} selectValue={selectKey} onChange={(data) => { setFieldsValue({ [item.name]: data }); updateForm(); }} x={value?.x} y={value?.y} h={value?.h} w={value?.w} height={value?.nHeight} width={value?.nWidth} resizable>
                            {value?.nUrl ? <Image draggable={false} src={value?.nUrl} alt="" width={getInteger(value?.nWidth * scale)} height={getInteger(value?.nHeight * scale)} /> : <div style={{ width: value?.nWidth, height: value?.nHeight }} className={style.UIholder} />}
                        </DragControl>
                    })}
                </div>

            </EditorWindow>
        </div >
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView} ${style.coverForm}`}>
                <div className={style.topTitle}>{getFormTitle()}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    {selectKey === 0 && <>
                        <Flex className={`${style.formItem}`}>
                            <div className={style.tl}>ID</div>
                            <div className='value'>{props.id}</div>
                        </Flex>
                        {/* 设为封面选项 */}
                        <div className={`${style.formItem} ${style.coverCheck}`} >
                            <div>{text.uiText2}</div>
                            <Radio.Group value={props.isCover} options={[{ label: text.yes, value: true }, { label: text.no, value: false }]} onChange={(e) => setCover(e.target.value)} />
                            <div className={style.tips} >*{text.uiText3}</div>
                        </div>
                    </>}
                    {selectKey === 1 && <UIBackGroundFormItem onUpdate={updateForm} name='bgImg' />}
                    {selectBtn && <BtnFormItem onUpdate={updateForm} name={selectBtn.name} />}
                    <MusicFormItem onUpdate={updateForm} form={form} hidden={selectKey !== 5} name='music' />
                    {formHolder}
                </Form>
            </div>
        </div >
        <div className={style.colResizeBlock} style={{ right: rightWidth }} onMouseDown={(e) => {
            setRightResizing(true)
            const { screenX, screenY } = e
            mousePos.current = { screenX, screenY, width: rightWidth }
        }} />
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
    </div >;
}
export default memo(Cover)


//字符串生成
function getDataStr(inputData: CoverForm, loadId: string, optionId: string, storyId: string) {
    const code = `await win.ui_createCom({
    in_node_name: "",
    tab: {
        com_type: UIComType.Image,
        name: 'image'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData.bgImg.x)}, y: ${getInteger(inputData.bgImg.y)} },
        scale: { x: ${getInteger(inputData.bgImg.w / inputData.bgImg.width * 100)}, y: ${getInteger(inputData.bgImg.w / inputData.bgImg.width * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0
    },
    transform: {
        size: { width: ${getInteger(inputData.bgImg.width)}, height: ${getInteger(inputData.bgImg.height)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    sprite: {
        sizeMode: Sprite.SizeMode.TRIMMED,
        type: Sprite.Type.SIMPLE,
        opacity: 100,
        horizontalFlip: false,
        verticalFlip: false,
        res_id: '${'$' + inputData.bgImg.id}'
    }
});
${inputData?.music?.disable ? '' : `win.audio_playBGM({
    res_id: "${'$' + inputData?.music?.id}",
    volume: ${inputData?.music?.volume},
    loop: ${!!inputData?.music?.loop}
});` }
async function startHD() {
    ${storyId ? `win.ui_removeCurrentUI()
    win.audio_stopBGM()
    win.resetUserSampleVars();
    await win.as_jump({ to_resId: '${'$' + storyId}', effectType: ActionEffectType.none, duration: 1000 });` : ''}
}
await win.ui_createCom({
    in_node_name: "",
    tab: {
        com_type: UIComType.Button,
        name: 'startBtn'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData.startBtn.x)}, y: ${getInteger(inputData.startBtn.y)} },
        scale: { x: ${getInteger(inputData.startBtn.w / inputData.startBtn.nWidth * 100)}, y: ${getInteger(inputData.startBtn.w / inputData.startBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: startHD,
        isSound: false,
        click_sound_resId: '',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData.startBtn.nWidth)}, height: ${getInteger(inputData.startBtn.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: "",
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData.startBtn.nId}',
        pRes_id: '${'$' + inputData.startBtn.aId}',
        hRes_id: '${'$' + inputData.startBtn.hId}',
    }
});
async function continueHD() {
    win.ui_callUI({
        name: "存档UI",
        uiId: '${'$' + loadId}',
        layer: UILayerIdx.layer_8,
        showData:{type:2}
    })
}
await win.ui_createCom({
    in_node_name: "",
    tab: {
        com_type: UIComType.Button,
        name: 'continueBtn'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData.loadBtn.x)}, y: ${getInteger(inputData.loadBtn.y)} },
        layer: Layers.Enum.UI_2D,
        scale: { x: ${getInteger(inputData.loadBtn.w / inputData.loadBtn.nWidth * 100)}, y: ${getInteger(inputData.loadBtn.w / inputData.loadBtn.nWidth * 100)} },
        index: 0,
        onClick: continueHD,
        isSound: false,
        click_sound_resId: '',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData.loadBtn.nWidth)}, height: ${getInteger(inputData.loadBtn.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: "",
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData.loadBtn.nId}',
        pRes_id: '${'$' + inputData.loadBtn.aId}',
        hRes_id: '${'$' + inputData.loadBtn.hId}',
    }
});
async function setHD() {
    win.ui_callUI({
        name: "设置UI",
        uiId: '${'$' + optionId}',
        layer: UILayerIdx.layer_8,
        showData: win.name
    })
}
await win.ui_createCom({
    in_node_name: "",
    tab: {
        com_type: UIComType.Button,
        name: 'setBtn'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData.optionBtn.x)}, y: ${getInteger(inputData.optionBtn.y)} },
        scale: { x: ${getInteger(inputData.optionBtn.w / inputData.optionBtn.nWidth * 100)}, y: ${getInteger(inputData.optionBtn.w / inputData.optionBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: setHD,
        isSound: false,
        click_sound_resId: '',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData.optionBtn.nWidth)}, height: ${getInteger(inputData.optionBtn.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: "",
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData.optionBtn.nId}',
        pRes_id: '${'$' + inputData.optionBtn.aId}',
        hRes_id: '${'$' + inputData.optionBtn.hId}',
    }
});`
    const obj = {
        data: inputData,
        code
    }
    console.log('-----封面保存代码', code)
    return JSON.stringify(obj)
}