import style from './index.module.scss'
import { DragControl } from './components/drag-control'
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Flex, Form, Space, Spin } from 'antd';
import EditorWindow from './components/editor-window';
import { UIBackGroundFormItem } from './components/ui-background-edit';
import { BtnFormItem } from './components/ui-btn-edit';
import Image from 'next/image';
import { UIImgType, UIBtnType } from '@/types/uiFormType';
import { editUIApi, getUIRecoverApi, queryUIApi } from '@/app/api/UI';
import { autoRunButtonTransformCode } from '@/common/objTransFromCode';
import { autoRunButtonDefaultData } from '@/common/defaultData';
import { LanguageContext } from '@/app/context/languageContext';
import { getInteger } from '@/common';
import { useModalContext } from '@/app/context/modalHooksContext';
interface MenuForm {
    /**背景图 */
    bgImg: UIImgType,
    /**保存 */
    saveBtn: UIBtnType,
    /**读取 */
    loadBtn: UIBtnType,
    /**自动 */
    autoBtn: UIBtnType,
    /**回放 */
    reviewBtn: UIBtnType,
    /**设置 */
    optionBtn: UIBtnType,
    /**退出 */
    exitBtn: UIBtnType,
    /**关闭 */
    closeBtn: UIBtnType,
    /**属性 */
    // propertyBtn: UIBtnType,
    /**商城 */
    // shopBtn: UIBtnType,
    /**好感 */
    // favorBtn: UIBtnType,
}

function getInitData(): MenuForm {
    const btninit = { x: -500, nHeight: 30, nWidth: 100, w: 100, h: 30, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aName: '', aId: '', aUrl: '', hHeight: 0, hWidth: 0, hId: '', hName: '', hUrl: '' }
    return {
        bgImg: { height: 720, width: 1280, name: '', url: '', id: '', x: 0, y: 0, w: 1280, h: 720 },
        saveBtn: { ...btninit, y: -70 },
        loadBtn: { ...btninit, y: -14 },
        autoBtn: { ...btninit, y: 50 },
        reviewBtn: { ...btninit, y: 108 },
        optionBtn: { ...btninit, y: 171 },
        exitBtn: { ...btninit, y: 231 },
        // propertyBtn: { x: -277, y: 208, nHeight: 30, nWidth: 100, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aName: '', aId: '', aUrl: '', },
        // favorBtn: { x: -276, y: 267, nHeight: 30, nWidth: 100, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aName: '', aId: '', aUrl: '', },
        // shopBtn: { x: -278, y: 155, nHeight: 30, nWidth: 100, nId: '', nName: '', nUrl: '', aHeight: 0, aWidth: 0, aName: '', aId: '', aUrl: '', },
        closeBtn: { ...btninit, x: 547, y: -289, nHeight: 48, nWidth: 48, w: 48, h: 48 }
    }
}

/**基本UI 菜单 */
// eslint-disable-next-line no-unused-vars
const Menu = (props: { id: string, loadId: string, reviewId: string, optionId: string, onBgChange: (url: string) => void }) => {
    const [scale, setScale] = useState(0.8);//缩放比例
    const text = useContext(LanguageContext);
    const { modal } = useModalContext();
    const [loading, setLoading] = useState(false)
    const [form] = Form.useForm();
    const { setFieldsValue, validateFields } = form

    const values = Form.useWatch([], form);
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
    const btnlist: { key: number, title: string, name: keyof MenuForm }[] = [
        { key: 2, title: text.uiFormTitle9, name: 'saveBtn' },//保存进度按钮
        { key: 3, title: text.uiFormTitle10, name: 'loadBtn' },//读取进度按钮
        { key: 4, title: text.popupText206, name: 'autoBtn' },//自动播放按钮
        { key: 5, title: text.uiFormTitle11, name: 'reviewBtn' },//剧情回放按钮
        { key: 6, title: text.uiFormTitle12, name: 'optionBtn' },//作品设置按钮
        { key: 7, title: text.quitBtn, name: 'exitBtn' },//退出作品按钮
        // { key: 8, title: '系统商城按钮', name: 'shopBtn' },
        // { key: 9, title: '人物属性按钮', name: 'propertyBtn' },
        // { key: 10, title: '人物好感按钮', name: 'favorBtn' },
        { key: 11, title: text.uiFormTitle13, name: 'closeBtn' },//关闭按钮
    ]
    const selectBtn = btnlist.find(item => item.key === selectKey)
    /**初始化 */
    async function init() {
        try {
            const res = await queryUIApi(props.id)
            const data = JSON.parse(res.data)?.data || getInitData()
            setFieldsValue(data)
        } catch (e) {
            console.error(e)
        }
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
            await editUIApi({ data, id: props.id, type: 1, uiType: 'ui_menu' })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**更新数据 */
    async function updateForm() {
        try {
            const formData = await validateFields({ validateOnly: true })
            await update(getDataStr(formData, props.loadId, props.reviewId, props.optionId))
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
        if (selectKey === 0) return text.uiFormTitle14;//菜单属性
        if (selectKey === 1) return text.uiFormTitle2; //背景属性
        if (selectKey === 11) return text.uiFormTitle15; // 关闭按钮属性
        if (selectBtn) return text.uiFormTitle16; // 菜单按钮属性
        return ''
    }
    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof MenuForm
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
                        title: text.warning, centered: true, content: text.uiText1, okText: text.confirm, cancelText: text.cancel, onOk: recoverUI
                    })}>{text.uiBtn4}</Button>
                </Space>
            </Flex>}>
                <div className={style.canvas}>
                    <div className={style.backBox} />

                    <DragControl scale={scale} itemValue={1} selectValue={selectKey} onChange={(bgImg) => { setFieldsValue({ bgImg }); updateForm() }} h={values?.bgImg?.h} w={values?.bgImg?.w} x={values?.bgImg?.x} y={values?.bgImg?.y} height={values?.bgImg?.height} width={values?.bgImg?.width} resizable>
                        {values?.bgImg?.url ? <Image draggable={false} src={values?.bgImg?.url} alt="" width={values?.bgImg?.width} height={values?.bgImg?.height} /> : <div className={style.UIholder} />}
                    </DragControl>
                    {btnlist.map(item => {
                        const value = values?.[item.name] as UIBtnType
                        return <DragControl scale={scale} key={item?.key} itemValue={item?.key} selectValue={selectKey} onChange={(data) => { setFieldsValue({ [item.name]: data }); updateForm(); }} x={value?.x} y={value?.y} w={value?.w} h={value?.h} width={value?.nWidth} height={value?.nHeight} resizable>
                            {value?.nUrl ? <Image draggable={false} src={value?.nUrl} alt="" width={10} height={10} /> : <div style={{ width: value?.nWidth, height: value?.nHeight }} className={style.UIholder} />}
                        </DragControl>
                    })}
                </div>
            </EditorWindow>
        </div >
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView} ${style.coverForm}`}>
                <div className={style.topTitle}>{getFormTitle()}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    <Form.Item noStyle className={`${style.formView}`} hidden={selectKey != 0} shouldUpdate>
                        <Flex className={`${style.formItem} ${style.coverId}`}>
                            <div className={style.tl}>ID</div>
                            <div className='value'>{props.id}</div>
                        </Flex>
                    </Form.Item>
                    {selectKey === 1 && <UIBackGroundFormItem onUpdate={updateForm} name='bgImg' />}
                    {selectBtn && <BtnFormItem title={selectBtn.title} onUpdate={updateForm} name={selectBtn.name} />}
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
export default memo(Menu)

//字符串生成
function getDataStr(inputData: MenuForm, loadId: string, reviewId: string, optionId: string) {
    const code = `await win.ui_createCom({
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

async function saveHD() {
    win.ui_callUI({
        name: "存档UI",
        uiId: '${'$' + loadId}',
        layer: UILayerIdx.layer_8,
        showData:{type:1}
    })
}
await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: '存储进度'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.saveBtn?.x)}, y: ${getInteger(inputData?.saveBtn?.y)} },
        scale: { x: ${getInteger(inputData.saveBtn.w / inputData.saveBtn.nWidth * 100)}, y: ${getInteger(inputData.saveBtn.w / inputData.saveBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: saveHD,
        isSound: false,
        click_sound_resId: '$',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData?.saveBtn?.nWidth)}, height: ${getInteger(inputData?.saveBtn?.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: '',
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData?.saveBtn?.nId}',
        pRes_id: '${'$' + inputData?.saveBtn?.aId}',
        hRes_id: '${'$' + inputData?.saveBtn?.hId}',
    }
});
async function loadHD() {
    win.ui_callUI({
        name: "存档UI",
        uiId: '${'$' + loadId}',
        layer: UILayerIdx.layer_8,
        showData:{type:2}
    })
}
await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: '读取进度'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.loadBtn?.x)}, y: ${getInteger(inputData?.loadBtn?.y)} },
        scale: { x: ${getInteger(inputData.loadBtn.w / inputData.loadBtn.nWidth * 100)}, y: ${getInteger(inputData.loadBtn.w / inputData.loadBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: loadHD,
        isSound: false,
        click_sound_resId: '$',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData?.loadBtn?.nWidth)}, height: ${getInteger(inputData?.loadBtn?.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: '',
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData?.loadBtn?.nId}',
        pRes_id: '${'$' + inputData?.loadBtn?.aId}',
        hRes_id: '${'$' + inputData?.loadBtn?.hId}',
    }
});\n`+ autoRunButtonTransformCode({
        ...autoRunButtonDefaultData,
        tab: {
            ...autoRunButtonDefaultData.tab,
            name: '自动播放按钮'
        },
        node: {
            ...autoRunButtonDefaultData.node,
            position: {
                ...autoRunButtonDefaultData.node.position,
                x: getInteger(inputData?.autoBtn?.x),
                y: getInteger(inputData?.autoBtn?.y)
            },
            scale: {
                ...autoRunButtonDefaultData.node.scale,
                x: getInteger(inputData.autoBtn.w / inputData.autoBtn.nWidth * 100),
                y: getInteger(inputData.autoBtn.w / inputData.autoBtn.nWidth * 100)
            }
        },
        button: {
            ...autoRunButtonDefaultData.button,
            nRes_id: '$' + inputData?.autoBtn?.nId,
            pRes_id: '$' + inputData?.autoBtn?.aId,
            hRes_id: '$' + inputData?.autoBtn?.hId
        },
        switch: false
    }) + `async function historyHD() {
    win.ui_callUI({
        name: "剧情回放UI",
        uiId: '${'$' + reviewId}',
        layer: UILayerIdx.layer_8,
        showData: win.name
    })
}
await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: '回放'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.reviewBtn?.x)}, y: ${getInteger(inputData?.reviewBtn?.y)} },
        scale: { x: ${getInteger(inputData.reviewBtn.w / inputData.reviewBtn.nWidth * 100)}, y: ${getInteger(inputData.reviewBtn.w / inputData.reviewBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: historyHD,
        isSound: false,
        click_sound_resId: '$',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData?.reviewBtn?.nWidth)}, height: ${getInteger(inputData?.reviewBtn?.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: '',
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData?.reviewBtn?.nId}',
        pRes_id: '${'$' + inputData?.reviewBtn?.aId}',
        hRes_id: '${'$' + inputData?.reviewBtn?.hId}',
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
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: '设置'
    },
    node: {
        active: true,
        position: { x: ${getInteger(inputData?.optionBtn?.x)}, y: ${getInteger(inputData?.optionBtn?.y)} },
        scale: { x: ${getInteger(inputData.optionBtn.w / inputData.optionBtn.nWidth * 100)}, y: ${getInteger(inputData.optionBtn.w / inputData.optionBtn.nWidth * 100)} },
        layer: Layers.Enum.UI_2D,
        index: 0,
        onClick: setHD,
        isSound: false,
        click_sound_resId: '$',
        click_sound_volume: 80
    },
    transform: {
        size: { width: ${getInteger(inputData?.optionBtn?.nWidth)}, height: ${getInteger(inputData?.optionBtn?.nHeight)} },
        anchor: { x: 0.5, y: 0.5 }
    },
    button: {
        content: '',
        contentStyle: 'global_text',
        nRes_id: '${'$' + inputData?.optionBtn?.nId}',
        pRes_id: '${'$' + inputData?.optionBtn?.aId}',
        hRes_id: '${'$' + inputData?.optionBtn?.hId}',
    }
});
async function closeHD() {
    win.ui_removeCurrentUI()
}
await win.ui_createCom({
    in_node_name: '',
    tab: {
        com_type: UIComType.Button,
        name: '关闭'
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
await win.ui_createExitButton({
    in_node_name: "",
    tab: {
        name: "exitBtn"
    },
    node: {
        active: true,
        position: {  x: ${getInteger(inputData?.exitBtn?.x)}, y: ${getInteger(inputData?.exitBtn?.y)} , z: 0 },
        scale: { x: ${getInteger(inputData.exitBtn.w / inputData.exitBtn.nWidth * 100)}, y: ${getInteger(inputData.exitBtn.w / inputData.exitBtn.nWidth * 100)} },
        index: 0,
    },
    transform: {
        anchor: { x: 0.5, y: 0.5 },
        size: { width: ${getInteger(inputData?.exitBtn?.nWidth)}, height: ${getInteger(inputData?.exitBtn?.nHeight)} },
    },
    button: {
        nRes_id:  '${'$' + inputData?.exitBtn?.nId}',
        pRes_id: '${'$' + inputData?.exitBtn?.aId}',
        hRes_id: '${'$' + inputData?.exitBtn?.hId}',
    }
});`
    const obj = {
        data: inputData,
        code
    }
    console.log('----菜单保存代码', code)
    return JSON.stringify(obj)
}