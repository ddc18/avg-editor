import { CSSProperties, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DragControl } from './components/drag-control'
import EditorWindow from './components/editor-window'
import style from './index.module.scss'
import { Button, ColorPicker, Flex, Form, FormInstance, Select, Space, Spin, message } from 'antd'
import { UIBackGroundFormItem } from './components/ui-background-edit'
import Image from 'next/image'
import { UIImgType, UIBtnType, UITextFrom } from '@/types/uiFormType'
import { BtnFormItem } from './components/ui-btn-edit'
import UITemplateModal from '../../top/UITemplateModal'
import { useAppSelector } from '@/lib/hooks'
import { RootState } from '@/lib/store'
import UIFormWidthHeight from "./components/ui-form-WH";
import { UIFormImg } from './components/ui-form-img'
import UiFormXY from './components/ui-form-XY'
import { editUIApi, getUIRecoverApi, queryUIApi } from '@/app/api/UI'
import { LanguageContext } from '@/app/context/languageContext'
import classNames from 'classnames'
import { getInteger } from '@/common'
import { resourceDefaultData } from '@/common/defaultData';
import { useModalContext } from '@/app/context/modalHooksContext'
import { ImgSelectProps } from '@/types/modalType'
import AppInputNumber from '@/app/components/appInputNumber'

type ImageData = { id: string, name: string, size: number; time: number; url: string; width: number; height: number; condition_func: string };
interface RecordForm {
    /**背景图 */
    bgImg: UIImgType,
    bgConditionImgs: ImageData[],
    /**存档布局类型 */
    record: {
        count: number,
        type: number,
        x: number,
        y: number,
        w: number,
        h: number
    },
    freePosList: { x: number, y: number }[],
    /**存档位背景图 */
    saveBg: UIBtnType,
    /**存档位图片 */
    saveImg: UIImgType,
    /**章节文字 */
    chanpter: UITextFrom,
    /**章节文字 */
    time: UITextFrom & { w1: number, x1: number, y1: number },
    /**关闭按钮 */
    close: UIBtnType,
    closeConditionImgs: UIBtnType[],
    /**翻页按钮 正常 */
    pageImgN: ImgSelectProps,
    /**翻页按钮 按下 */
    pageImgP: ImgSelectProps,
    /**翻页按钮 悬停 */
    pageImgH: ImgSelectProps,
    /**翻页按钮 文字 */
    pageText: {
        x: number,
        y: number,
        fontSize: number,
        color: string,
        bold: boolean,
        italic: boolean,
        fontFamily: string,
        num: number,
    }
}
function getInitData(): RecordForm {
    const btnInit = { nId: '', nName: '', nUrl: '', aHeight: 0, aId: '', aName: '', aUrl: '', aWidth: 0, x: 0, y: 0, hHeight: 0, hWidth: 0, hId: '', hName: '', hUrl: '' }
    return {
        saveImg: { height: 80, id: '', name: '', url: '', width: 80, x: 0, y: 0, w: 80, h: 80 },
        bgImg: { height: 720, width: 1280, name: '', url: '', id: '', x: 0, y: 0, h: 720, w: 1280 },
        bgConditionImgs: [],
        saveBg: { ...btnInit, nHeight: 215, nWidth: 500, w: 215, h: 500 },
        record: { type: 5, count: 4, x: 0, y: 0, w: 1180, h: 620 },
        freePosList: [],
        close: { ...btnInit, nHeight: 48, nWidth: 48, h: 48, w: 48, x: 547, y: -289 },
        closeConditionImgs: [],
        chanpter: { w: 0, x: 0, y: 0, color: "rgb(0, 0, 0)", bold: false, italic: false, fontSize: 24, fontFamily: "AlibabaPuHuiTi" },
        time: { w: 0, x: 0, y: 0, color: "rgb(0, 0, 0)", bold: false, italic: false, fontSize: 16, fontFamily: "AlibabaPuHuiTi", w1: 0, x1: 0, y1: 0 },
        pageImgN: { ...resourceDefaultData, width: 0, height: 0 },
        pageImgP: { ...resourceDefaultData, width: 0, height: 0 },
        pageImgH: { ...resourceDefaultData, width: 0, height: 0 },
        pageText: { color: "rgb(255, 255, 255)", bold: false, italic: false, fontSize: 28, fontFamily: "AlibabaPuHuiTi", x: 0, y: 0, num: 5 }
    }
}

interface RecordConfig {
    key: number,
    /**行/列 */
    layout: [number, number],
    /**存档位置 */
    posList: { x: number, y: number }[]
    /**存档view 宽/高 */
    box: [number, number],
    /**存档背景 宽/高 */
    bg: [number, number],
    /**存档图片 宽/高/x/y */
    img: [number, number, number, number],
    /**章节文本 x/y/宽度 */
    chanpter: [number, number, number],
    /**时间文本 x/y/宽度 */
    time: [number, number, number],
    date: [number, number, number]
}

// const recordConfigList: RecordConfig[] =
//     [
//         { key: 0, layout: [2, 2], bg: [500, 215], img: [279, 157, -95, 0], box: [1092, 604], chanpter: [147, -33, 193], time: [204, 25, 97], date: [102, 25, 97], posList: [{ x: -273, y: -195 }, { x: 273, y: -195 }, { x: -273, y: 85 }, { x: 273, y: 85 }] },
//         { key: 1, layout: [2, 3], bg: [290, 240], img: [279, 157, 0, -35], box: [1020, 601], chanpter: [0, 64, 275], time: [70, 93, 140], date: [-65, 93, 140], posList: [{ x: -340, y: -181 }, { x: 0, y: -181 }, { x: 340, y: -181 }, { x: -340, y: 98 }, { x: 0, y: 98 }, { x: 340, y: 98 }] },
//         { key: 2, layout: [2, 4], bg: [251, 228], img: [211, 119, 0, -43], box: [1088, 592], chanpter: [0, 40, 217], time: [70, 74, 110], date: [-52, 74, 110], posList: [{ x: -408, y: -182 }, { x: -136, y: -182 }, { x: 136, y: -182 }, { x: 408, y: -182 }, { x: -408, y: 92 }, { x: -136, y: 92 }, { x: 136, y: 92 }, { x: 408, y: 92 }] },
//         { key: 3, layout: [3, 2], bg: [465, 179], img: [255, 144, -95, 0], box: [986, 670], chanpter: [133, -33, 184], time: [186, 21, 92], date: [85, 21, 92], posList: [{ x: -247, y: -246 }, { x: 246, y: -246 }, { x: -247, y: -37 }, { x: 246, y: -37 }, { x: -247, y: 171 }, { x: 246, y: 171 }] },
//         { key: 4, layout: [3, 3], bg: [255, 190], img: [216, 122, 0, -21], box: [1005, 675], chanpter: [0, 59, 215], time: [62, 81, 110], date: [-53, 81, 110], posList: [{ x: -335, y: -243 }, { x: 0, y: -243 }, { x: 335, y: -243 }, { x: -335, y: -33 }, { x: 0, y: -33 }, { x: 335, y: -33 }, { x: -335, y: 178 }, { x: 0, y: 178 }, { x: 335, y: 178 }] },
//         { key: 5, layout: [4, 2], bg: [465, 130], img: [178, 101, -127, 0], box: [1044, 671], chanpter: [97, -20, 257], time: [167, 30, 130], date: [33, 30, 130], posList: [{ x: -261, y: -271 }, { x: 261, y: -271 }, { x: -261, y: -114 }, { x: 261, y: -114 }, { x: -261, y: 43 }, { x: 261, y: 43 }, { x: -261, y: 199 }, { x: 261, y: 199 }] },
//     ]

/**获取自由布局 */
function getFreeRecord(values: RecordForm): RecordConfig {
    return {
        box: [values?.record?.w, values?.record?.h],
        posList: values?.freePosList || [],
        layout: [0, 0],
        bg: [values?.saveBg?.w, values?.saveBg?.h],
        chanpter: [values?.chanpter?.x, values?.chanpter?.y, values?.chanpter?.w],
        img: [values?.saveImg?.w, values?.saveImg?.h, values?.saveImg?.x, values?.saveImg?.y],
        date: [values?.time?.x, values?.time?.y, values?.time?.w],
        time: [values?.time?.x1, values?.time?.y1, values?.time?.w1],
        key: -1
    }
}
// eslint-disable-next-line no-unused-vars
const Record = (props: { id: string, onBgChange: (url: string) => void }) => {
    const [scale, setScale] = useState(0.8);//缩放比例
    const text = useContext(LanguageContext);
    const [loading, setLoading] = useState(false)
    const { modal } = useModalContext();
    const [form] = Form.useForm<RecordForm>();
    const { setFieldsValue, getFieldValue, validateFields } = form
    const values = Form.useWatch([], form);
    const [isInit, setIsInit] = useState(true)
    const gameInfo = useAppSelector((state: RootState) => state.info.info);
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
    /**档位样式配置 */
    const recordConfigList: RecordConfig[] = useMemo(() => {
        if(gameInfo.resolution === 'upright' || gameInfo.resolution === 'largeUpright') {
            return [
                { key: 0, layout: [3, 1], bg: [650, 260], img: [340, 190, -140, 0], box: [650, 960], chanpter: [190, -40, 260], time: [250, 50, 130], date: [125, 50, 130], posList: [{x: 0, y: -350}, {x: 0, y: -30}, {x: 0, y: 290}]},
                { key: 1, layout: [4, 1], bg: [650, 200], img: [280, 158, -170, 0], box: [650, 960], chanpter: [150, -25, 260], time: [210, 40, 130], date: [85, 40, 130], posList: [{x: 0, y: -380}, {x: 0, y: -130}, {x: 0, y: 120}, {x: 0, y: 370}]},
                { key: 2, layout: [3, 2], bg: [300, 300], img: [280, 158, 0, -60], box: [650, 960], chanpter: [0, 60, 260], time: [80, 110, 130], date: [-65, 110, 130], posList: [{x: -175, y: -330}, {x: 175, y: -330}, {x: -175, y: 0}, {x: 175, y: 0}, {x: -175, y: 330}, {x: 175, y: 330}]},
                { key: 3, layout: [4, 2], bg: [300, 230], img: [280, 158, 0, -30], box: [650, 1050], chanpter: [0, 70, 260], time: [80, 100, 130], date: [-65, 100, 130], posList: [{x: -175, y: -390}, {x: 175, y: -390}, {x: -175, y: -130}, {x: 175, y: -130}, {x: -175, y: 130}, {x: 175, y: 130}, {x: -175, y: 390}, {x: 175, y: 390}]},
            ]
        } else {
            return [
                { key: 0, layout: [2, 2], bg: [500, 215], img: [279, 157, -95, 0], box: [1092, 604], chanpter: [147, -33, 193], time: [204, 25, 97], date: [102, 25, 97], posList: [{ x: -273, y: -195 }, { x: 273, y: -195 }, { x: -273, y: 85 }, { x: 273, y: 85 }] },
                { key: 1, layout: [2, 3], bg: [290, 240], img: [279, 157, 0, -35], box: [1020, 601], chanpter: [0, 64, 275], time: [70, 93, 140], date: [-65, 93, 140], posList: [{ x: -340, y: -181 }, { x: 0, y: -181 }, { x: 340, y: -181 }, { x: -340, y: 98 }, { x: 0, y: 98 }, { x: 340, y: 98 }] },
                { key: 2, layout: [2, 4], bg: [251, 228], img: [211, 119, 0, -43], box: [1088, 592], chanpter: [0, 40, 217], time: [70, 74, 110], date: [-52, 74, 110], posList: [{ x: -408, y: -182 }, { x: -136, y: -182 }, { x: 136, y: -182 }, { x: 408, y: -182 }, { x: -408, y: 92 }, { x: -136, y: 92 }, { x: 136, y: 92 }, { x: 408, y: 92 }] },
                { key: 3, layout: [3, 2], bg: [465, 179], img: [255, 144, -95, 0], box: [986, 670], chanpter: [133, -33, 184], time: [186, 21, 92], date: [85, 21, 92], posList: [{ x: -247, y: -246 }, { x: 246, y: -246 }, { x: -247, y: -37 }, { x: 246, y: -37 }, { x: -247, y: 171 }, { x: 246, y: 171 }] },
                { key: 4, layout: [3, 3], bg: [255, 190], img: [216, 122, 0, -21], box: [1005, 675], chanpter: [0, 59, 215], time: [62, 81, 110], date: [-53, 81, 110], posList: [{ x: -335, y: -243 }, { x: 0, y: -243 }, { x: 335, y: -243 }, { x: -335, y: -33 }, { x: 0, y: -33 }, { x: 335, y: -33 }, { x: -335, y: 178 }, { x: 0, y: 178 }, { x: 335, y: 178 }] },
                { key: 5, layout: [4, 2], bg: [465, 130], img: [178, 101, -127, 0], box: [1044, 671], chanpter: [97, -20, 257], time: [167, 30, 130], date: [33, 30, 130], posList: [{ x: -261, y: -271 }, { x: 261, y: -271 }, { x: -261, y: -114 }, { x: 261, y: -114 }, { x: -261, y: 43 }, { x: 261, y: 43 }, { x: -261, y: 199 }, { x: 261, y: 199 }] },
            ]
        }
    }, [gameInfo.resolution])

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
    const [selectKey, setSelectKey] = useState(0)
    /**初始化 */
    async function init() {
        try {
            const res = await queryUIApi(props.id)
            try {
                const data = JSON.parse(res.data)?.data || getInitData()
            
                data.bgConditionImgs = data.bgConditionImgs || [];
                data.closeConditionImgs = data.closeConditionImgs || [];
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
    async function update(data: RecordForm) {
        setLoading(true)
        try {
            await editUIApi({ data: getDataStr(data, recordConfigList), id: props.id, type: 1, uiType: 'ui_record' })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }
    /**更新数据 */
    async function updateForm() {
        try {
            const formData = await validateFields({ validateOnly: true })
            await update(formData)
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


    function getFormTitle() {
        if (selectKey === 0) return text.uiFormTitle17; //存档属性
        if (selectKey === 1) return text.uiFormTitle2; //背景属性
        if (selectKey === 2) return text.uiFormTitle15; //关闭按钮属性
        if (selectKey === 3.1) return text.paginationButton; //翻页按钮
        if (selectKey >= 3) return text.uiFormTitle18; //档位属性
        return ''
    }
    /**为自由布局 */
    const isFree = values?.record?.type === -1

    /**选中的样式 */
    const recordData: RecordConfig | undefined = isFree ? getFreeRecord(values) : recordConfigList.find(item => item.key === values?.record?.type)
    /**更换为自由布局 */
    function changeToFree() {
        if (isFree) return;
        setFieldsValue({ saveImg: { x: recordData?.img[2] || 0, y: recordData?.img[3] || 0 }, record: { type: -1, w: recordData?.box[0], h: recordData?.box[1] }, freePosList: recordData?.posList.map(item => ({ ...item })) || [], chanpter: { x: recordData?.chanpter[0] || 0, y: recordData?.chanpter[1] || 0, w: recordData?.chanpter[2] || 200, }, time: { x: recordData?.date[0] || 0, y: recordData?.date[1] || 0, w: recordData?.date[2] || 200, x1: recordData?.time[0] || 0, y1: recordData?.time[1] || 0, w1: recordData?.time[2] || 200 } })
        if (!values?.saveBg?.nId) {
            const w = recordData?.bg[0] || 50;
            const h = recordData?.bg[1] || 50;
            setFieldsValue({ saveBg: { nWidth: w, w, nHeight: h, h } })
        } else {
            const w = recordData?.bg[0] || 50;
            const h = getInteger(values?.saveBg?.nHeight / values?.saveBg?.nWidth * w)
            setFieldsValue({ saveBg: { w, h } })
        }
        if (!values?.saveImg?.id) {
            const w = recordData?.img[0] || 50;
            const h = recordData?.img[1] || 50;
            setFieldsValue({ saveImg: { width: w, w, height: h, h } })
        } else {
            const w = recordData?.img[0] || 50;
            const h = getInteger(values?.saveImg?.height / values?.saveImg?.width * w)
            console.log({ w, h })
            setFieldsValue({ saveImg: { w, h } })
        }
        setSelectKey(3)
        updateForm()
    }
    /**更改自动布局栏位数目 */
    function changeRecordNum(num: number) {
        const oldList = values?.freePosList || []
        if (num < oldList.length) {
            setFieldsValue({ freePosList: oldList.slice().splice(0, num) })
        }
        if (num > oldList.length) {
            setFieldsValue({ freePosList: [...oldList, ...new Array(num - oldList.length).fill(1).map(() => ({ x: 0, y: 0 }))] })
        }
    }
    /**档位样式选项 */
    function getRecordStyleBlock(row: number, column: number, key: number, active: boolean) {
        return <Flex key={row + '*' + column} vertical align='center' className={style.recordStyleBlock} onClick={() => {
            if (active) return
            setFieldsValue({ record: { type: key } })
            setSelectKey(3)

            updateForm()
        }}>
            <div className={`${style.recordStyleBox} ${active ? style.active : ''} ${'r' + row + 'c' + column}`}>
                {new Array(row * column).fill(1).map((_, index) => <div className={style.recordStyleItem} key={index} />)}
            </div>
            <div className={style.recordStyleText}>{row}x{column}{text.uiFormTitle19}</div>
        </Flex>
    }
    function getTextStyle(name: keyof RecordForm): CSSProperties {
        const value = values?.[name] as UITextFrom
        return { fontSize: value?.fontSize, fontFamily: value?.fontFamily, color: value?.color, fontWeight: value?.bold ? 'bold' : 'normal', fontStyle: value?.italic ? 'italic' : '' }
    }

    // eslint-disable-next-line no-unused-vars
    function checkPageImg(img: ImgSelectProps, callBack: (img: ImgSelectProps) => void) {
        if (img.width > 66 || img.height > 66) {
            return message.error(text.uiText19)
        }
        callBack(img)
    }

    const pageData = useMemo(() => {
        const num = values?.pageText?.num || 0
        const list = ['<', ...Array(num).fill(1).map((_, index) => index + 1), '>']
        const width = list.length * (44 + 20) - 20
        const height = 44
        return { list, width, height }
    }, [values?.pageText?.num])

    /**表单占位 */
    const formHolder = useMemo(() => {
        const data = getInitData();
        return Object.keys(data).map((item) => {
            const name = item as keyof RecordForm
            return item === 'freePosList' || item === 'bgConditionImgs' || item === 'closeConditionImgs' ? <Form.Item key={name} name={item} hidden noStyle><div /></Form.Item> : Object.keys(data[name]).map(key => <Form.Item key={name + key} name={[name, key]} hidden noStyle><div /></Form.Item>)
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
                    {!!recordData && <DragControl noRatio={true} scale={scale} w={recordData?.box[0]} h={recordData?.box[1]} itemValue={3} innerControl={selectKey > 3} selectValue={selectKey > 3 ? 3 : selectKey} x={values?.record?.x} y={values?.record?.y} onChange={(record) => { setFieldsValue({ record }); updateForm() }} resizable={isFree}>
                        <div className={style.uiRecordListView} >
                            {recordData.posList.map((pos, index) => <DragControl scale={scale} disabled={!isFree} resizable={isFree} onChange={(data: any) => { setFieldsValue({ saveBg: { w: data.w, h: data.h }, freePosList: recordData.posList.map((item, i) => i === index ? { x: data.x, y: data.y } : item) }); updateForm(); }} selectValue={selectKey} key={'record' + index} itemValue={index + 4} innerControl={(selectKey > index + 4) && (selectKey < index + 5)} width={values?.saveBg?.nWidth} height={values?.saveBg?.nHeight} w={recordData.bg[0]} h={recordData.bg[1]} x={pos.x} y={pos.y}>
                                <div draggable={false} className={style.recordItemView} style={values?.saveBg?.nUrl ? { backgroundImage: `url('${values?.saveBg?.nUrl}')` } : {}}>
                                    {!values?.saveBg?.nUrl && <div draggable={false} style={{ width: '100%', height: '100%' }} className={style.UIholder} />}
                                    <div draggable={false} className={style.otherControls} >
                                        <DragControl scale={scale} onChange={(saveImg) => { setFieldsValue({ saveImg }); updateForm() }} itemValue={index + 4.1} selectValue={selectKey} width={values?.saveImg?.width} height={values?.saveImg?.height} w={recordData?.img[0]} h={recordData?.img[1]} x={recordData?.img[2]} y={recordData?.img[3]} resizable>
                                            {values?.saveImg?.url ? <Image draggable={false} src={values?.saveImg?.url} alt="" width={values?.saveImg?.width} height={values?.saveImg?.height} /> : <div className={style.UIholder} />}
                                        </DragControl>
                                        <DragControl scale={scale} itemValue={index + 4.2} selectValue={selectKey} h={values?.chanpter?.fontSize} w={recordData?.chanpter[2]} x={recordData.chanpter[0]} y={recordData.chanpter[1]} resizable resizeHandler='horizontal' onChange={(data: any) => setFieldsValue({ chanpter: { x: data.x, y: data.y, w: data.w } })}>
                                            <div draggable={false} className={style.UITextarea}> <div draggable={false} className={classNames(style.UITextContent, style.textView)} style={{ ...getTextStyle('chanpter') }}>chapter {index + 1}</div>  </div>
                                        </DragControl>
                                        <DragControl scale={scale} itemValue={index + 4.3} selectValue={selectKey} h={values?.time?.fontSize} w={recordData?.date[2]} x={recordData.date[0]} y={recordData.date[1]} resizable resizeHandler='horizontal' onChange={(data: any) => setFieldsValue({ time: { x: data.x, y: data.y, w: data.w } })}>
                                            <div draggable={false} className={style.UITextarea}> <div draggable={false} className={classNames(style.UITextContent, style.textView)} style={{ ...getTextStyle('time') }}>2024-07-18</div>  </div>
                                        </DragControl>
                                        <DragControl scale={scale} itemValue={index + 4.4} selectValue={selectKey} h={values?.time?.fontSize} w={recordData?.time[2]} x={recordData.time[0]} y={recordData.time[1]} resizable resizeHandler='horizontal' onChange={(data: any) => setFieldsValue({ time: { x1: data.x, y1: data.y, w1: data.w } })}>
                                            <div draggable={false} className={style.UITextarea}>  <div draggable={false} className={classNames(style.UITextContent, style.textView)} style={{ ...getTextStyle('time') }}>15:30:30</div>  </div>
                                        </DragControl>
                                    </div>
                                </div>
                            </DragControl>)}
                            <DragControl scale={scale} itemValue={3.1} selectValue={selectKey} width={pageData.width} height={pageData.height} x={values?.pageText?.x} y={values?.pageText?.y} onChange={({ x, y }) => { setFieldsValue({ pageText: { x, y } }); updateForm() }}>
                                <div>
                                    <div draggable={false} className={style.uiRecordPaginationList} style={{
                                        width: pageData.width,
                                        height: pageData.height,
                                        fontSize: values?.pageText?.fontSize,
                                        color: values?.pageText?.color,
                                        fontFamily: values?.pageText?.fontFamily,
                                        fontWeight: values?.pageText?.bold ? 'bold' : 'normal',
                                        fontStyle: values?.pageText?.italic ? 'italic' : 'normal',
                                    }}>{pageData.list.map((item, i) => <div className={style.paginationItem} key={i}>{values?.pageImgN.url ? <div style={{ width: values?.pageImgN.width, height: values?.pageImgN.height, background: `url(${values.pageImgN.url}) center/100% 100%` }} className={style.paginationItemBg} /> : <div className={style.paginationItemBgHolder} />}<div className={style.paginationText}>{item}</div></div>)}</div>
                                </div>
                            </DragControl>
                        </div>
                    </DragControl>}
                    <DragControl scale={scale} itemValue={2} selectValue={selectKey} onChange={(close) => { setFieldsValue({ close }); updateForm() }} x={values?.close?.x} y={values?.close?.y} w={values?.close?.w} h={values?.close?.h} width={values?.close?.nWidth} height={values?.close?.nHeight} resizable>
                        {values?.close?.nUrl ? <Image draggable={false} src={values?.close?.nUrl} alt="" width={10} height={10} /> : <div className={style.UIholder} />}
                    </DragControl>
                </div>
            </EditorWindow>
        </div>
        <div className={style.uiEditorRight} style={{ width: rightWidth }}>
            <div className={`${style.formView}`}>
                <div className={style.topTitle}>{getFormTitle()}</div>
                <Form form={form} className={style.coverEditForm} initialValues={getInitData()}>
                    {selectKey === 0 && <Flex className={`${style.formItem} ${style.coverId}`}>
                        <div className={style.tl}>ID</div>
                        <div className='value'>{props.id}</div>
                    </Flex>}
                    {selectKey === 1 && <UIBackGroundFormItem componentflag='record' name='bgImg' onUpdate={updateForm} />}
                    <Form.Item noStyle className={`${style.formView}`} hidden={selectKey < 3 || selectKey === 3.1}>
                        {/* 档位样式 */}
                        <div className={`${style.formItem}`}>
                            <div className={style.tl}>{text.uiFormTitle20}</div>
                            <Flex wrap='wrap' style={{ margin: "20px -20px 0" }}>
                                {recordConfigList.map(item => getRecordStyleBlock(...item.layout, item.key, item.key === values?.record?.type))}
                                <Flex vertical align='center' className={style.recordStyleBlock} onClick={changeToFree}>
                                    <div className={`${style.recordStyleBox} ${isFree ? style.active : ''} ${style.free}`}><div className={style.recordStyleItem} /><div className={style.recordStyleItem} /><div className={style.recordStyleItem} /><div className={style.recordStyleItem} /></div>
                                    <div className={style.recordStyleText}>{text.uiFormTitle21}</div>
                                </Flex>
                            </Flex>
                        </div>
                        {/* 栏位数目 */}
                        {isFree && <Flex className={style.formItem} align='center'>
                            <div className={style.tl} style={{ width: 'auto' }}>{text.uiFormTitle22}</div>
                            <Select
                                value={values?.freePosList?.length || 4}
                                onChange={changeRecordNum}
                                options={[4, 5, 6, 7, 8, 9].map(value => ({ label: value, value }))}
                            />
                        </Flex>}
                        {/* 存档位背景图片 */}
                        <div className={style.formItem}>
                            <div className={style.tl}>{text.uiFormTitle23} {!isFree && <span className='desc'>({text.uiFormTitle24} {recordData?.bg[0]} * {recordData?.bg[1]})</span>}</div>
                            <UIFormImg canDel imgName={values?.saveBg?.nName} height={values?.saveBg?.nHeight} width={values?.saveBg?.nWidth} url={values?.saveBg?.nUrl} title={text.popupText45} onChange={({ height, id, name, url, width }) => { setFieldsValue({ saveBg: { nId: id, nHeight: height, nUrl: url, nName: name, nWidth: width, h: height, w: width } }); updateForm() }} />
                            <UIFormImg canDel imgName={values?.saveBg?.hName} height={values?.saveBg?.hHeight} width={values?.saveBg?.hWidth} url={values?.saveBg?.hUrl} title={text.popupText290} onChange={({ height, id, name, url, width }) => { setFieldsValue({ saveBg: { hId: id, hHeight: height, hUrl: url, hName: name, hWidth: width } }); updateForm() }} />
                            <UIFormImg canDel imgName={values?.saveBg?.aName} height={values?.saveBg?.aHeight} width={values?.saveBg?.aWidth} url={values?.saveBg?.aUrl} title={text.popupText46} onChange={({ height, id, name, url, width }) => { setFieldsValue({ saveBg: { aId: id, aHeight: height, aUrl: url, aName: name, aWidth: width } }); updateForm() }} />
                            {isFree && <UIFormWidthHeight height={values?.saveBg?.h} width={values?.saveBg?.w} lock onUpdate={updateForm} onWChange={(w) => setFieldsValue({ saveBg: { w, h: getInteger(getFieldValue(['saveBg', 'nHeight']) / getFieldValue(['saveBg', 'nWidth']) * w) } })} onHChange={(h) => setFieldsValue({ saveBg: { h, w: getInteger(getFieldValue(['saveBg', 'nWidth']) / getFieldValue(['saveBg', 'nHeight']) * h) } })} />}
                        </div>
                        {/* 存档位图片 */}
                        <div className={style.formItem}>
                            <div className={style.tl}>{text.uiFormTitle25} {!isFree && <span className='desc'>({text.uiFormTitle24} {recordData?.img[0]} * {recordData?.img[1]})</span>}</div>
                            <UIFormImg canDel imgName={values?.saveImg?.name} height={values?.saveImg?.height} width={values?.saveImg?.width} url={values?.saveImg?.url} onChange={({ height, id, name, url, width }) => { setFieldsValue({ saveImg: { h: height, w: width, height, width, id, name, url } }); updateForm() }} />
                            {isFree && <>
                                <UIFormWidthHeight height={values?.saveImg?.h} width={values?.saveImg?.w} lock onUpdate={updateForm} onWChange={(w) => setFieldsValue({ saveImg: { w, h: getInteger(getFieldValue(['saveImg', 'height']) / getFieldValue(['saveImg', 'width']) * w) } })} onHChange={(h) => setFieldsValue({ saveBg: { h, w: getInteger(getFieldValue(['saveImg', 'width']) / getFieldValue(['saveImg', 'height']) * h) } })} />
                                <UiFormXY onUpdate={updateForm} x={values?.saveImg?.x} y={values?.saveImg?.y} onChange={(saveImg) => setFieldsValue({ saveImg })} />
                            </>}
                        </div>
                        {/* 章节文字 */}
                        <TextFormItem title={text.uiFormTitle26} form={form} name='chanpter' onUpdate={updateForm} />
                        {/* 时间文字 */}
                        <TextFormItem title={text.uiFormTitle27} form={form} name='time' onUpdate={updateForm} />
                    </Form.Item>
                    <Form.Item noStyle className={`${style.formView}`} hidden={selectKey !== 3.1}>
                        {/* 翻页按钮图片 */}
                        <UiFormXY onUpdate={updateForm} x={values?.pageText?.x} y={values?.pageText?.y} onChange={(pageText) => setFieldsValue({ pageText })} />
                        <UIFormImg canDel {...values?.pageImgN} imgName={values?.pageImgN?.name} title={text.popupText45} onChange={(pageImgN) => { checkPageImg(pageImgN, (pageImgN) => { setFieldsValue({ pageImgN }); updateForm() }) }} />
                        <UIFormImg canDel {...values?.pageImgH} imgName={values?.pageImgH?.name} title={text.popupText290} onChange={(pageImgH) => { checkPageImg(pageImgH, (pageImgH) => { setFieldsValue({ pageImgH }); updateForm() }) }} />
                        <UIFormImg canDel {...values?.pageImgP} imgName={values?.pageImgP?.name} title={text.popupText46} onChange={(pageImgP) => { checkPageImg(pageImgP, (pageImgP) => { setFieldsValue({ pageImgP }); updateForm() }) }} />
                        <TextFormItem title={text.characters} form={form} name='pageText' onUpdate={updateForm} />
                        <Flex className={style.formItem} align='center'>
                            <div className={style.tl}>{text.uiFormTitle22}</div>
                            <Form.Item noStyle name={['pageText', 'num']}><AppInputNumber min={1} max={5} onBlur={updateForm} /></Form.Item>
                        </Flex>
                    </Form.Item>
                    {selectKey === 2 && <BtnFormItem closeFlag='record' name='close' onUpdate={updateForm} />}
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
    </div >
}
export default Record

//字符串生成
function getDataStr(inputData: RecordForm, recordConfigList:RecordConfig[]) {
    const type = inputData?.record?.type;
    /**为自由布局 */
    const isFree = type === -1
    /**选中的样式 */
    const recordData: RecordConfig | undefined = isFree ? getFreeRecord(inputData) : recordConfigList.find(item => item.key === inputData?.record?.type)
    let bgImgCode = ``;
    let closeImgCode = ``;

    inputData?.bgConditionImgs?.forEach((item: any, index: number) => {
        if(item.id) {
            bgImgCode += `await win.ui_createCom({
                in_node_name: null,
                tab: { com_type: UIComType.Image, name: "bg${index}" },
                node: {
                    active: true,
                    position: { x: ${getInteger(inputData?.bgImg?.x)}, y: ${getInteger(inputData.bgImg.y)}, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    scale: { x: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)}, y: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)}, z: 100 },
                    layer: Layers.Enum.UI_2D,
                    active_condition: { condition_func: ${item?.condition_func ? `()=> ${item.condition_func}` : `''` }},
                },
                transform: {
                    size: { width: ${getInteger(inputData?.bgImg?.width)}, height: ${getInteger(inputData?.bgImg?.height)} },
                    anchor: { x: 0.5, y: 0.5 }
                },
                sprite: {
                    color: "rgba(255, 255, 255, 1)",
                    sizeMode: Sprite.SizeMode.RAW,
                    type: Sprite.Type.SIMPLE,
                    trim: true,
                    opacity: 100,
                    horizontalFlip: false,
                    verticalFlip: false,
                    res_id: '${'$' + item.id}'
                },
                childs: []
            });\n`
        }
    })

    inputData?.closeConditionImgs?.forEach((item: any, index: number) => {
        if(item.nId) {
            closeImgCode += `await win.ui_createCom({
                in_node_name: '',
                tab: {
                    com_type: UIComType.Button,
                    name: 'btn_close${index}'
                },
                node: {
                    active: true,
                    position: { x: ${getInteger(inputData?.close?.x)}, y: ${getInteger(inputData?.close?.y)} },
                    scale: { x: ${getInteger(inputData.close.w / inputData.close.nWidth * 100)}, y: ${getInteger(inputData.close.w / inputData.close.nWidth * 100)} },
                    layer: Layers.Enum.UI_2D,
                    index: 0,
                    onClick: closeHD,
                    isSound: false,
                    click_sound_resId: '$',
                    click_sound_volume: 80,
                    active_condition: { condition_func: ${item?.condition_func ? `()=> ${item.condition_func}` : `''` }},
                },
                transform: {
                    size: { width: ${inputData?.close?.nWidth}, height: ${inputData?.close?.nHeight} },
                    anchor: { x: 0.5, y: 0.5 }
                },
                button: {
                    content: '',
                    contentStyle: 'global_text',
                    nRes_id: '${item?.nId ? '$'+ item?.nId : ''}',
                    pRes_id: '${item?.pId ? '$'+ item?.pId : ''}',
                    hRes_id: '${item?.hId ? '$'+ item?.hId : ''}',
                }
            });\n`
        }
    })

    const code = `async function data_getArchivesComplete(list) {
    await win.ui_createCom({
        in_node_name: null,
        tab: { com_type: UIComType.Image, name: "bg" },
        node: {
            active: true,
            position: { x: ${getInteger(inputData?.bgImg?.x)}, y: ${getInteger(inputData.bgImg.y)}, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            scale: { x: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)}, y: ${getInteger(inputData?.bgImg?.w / inputData?.bgImg?.width * 100)}, z: 100 },
            layer: Layers.Enum.UI_2D
        },
        transform: {
            size: { width: ${getInteger(inputData?.bgImg?.width)}, height: ${getInteger(inputData?.bgImg?.height)} },
            anchor: { x: 0.5, y: 0.5 }
        },
        sprite: {
            color: "rgba(255, 255, 255, 1)",
            sizeMode: Sprite.SizeMode.RAW,
            type: Sprite.Type.SIMPLE,
            trim: true,
            opacity: 100,
            horizontalFlip: false,
            verticalFlip: false,
            res_id: '${'$' + inputData?.bgImg?.id}'
        },
        childs: []
    });

    ${bgImgCode}

    async function page_itemClickHander(target = null, tg = null) {
        win.saveOrGetArchives(target, tg);
    }

    async function closeHD() {
        await win.ui_removeCurrentUI();
    }

    await win.ui_createCom({
        in_node_name: null,
        tab: { com_type: UIComType.PageView, name: "ArchivePageView" },
        node: {
            active: true,
            position: { x: ${getInteger(inputData?.record?.x)}, y: ${getInteger(inputData?.record?.y)}, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            scale: { x: 100, y: 100, z: 100 },
            layer: Layers.Enum.UI_2D
        },
        transform: {
            anchor: { x: 0.5, y: 0.5 }
        },
        pageView: {
            type: win.showData.type, 
            view_size: { width: ${getInteger(recordData?.box[0])}, height: ${getInteger(recordData?.box[1])} },
            page_prefab: "Page",
            page_item_prefab: "PageItem",
            page_item_size: { width: ${getInteger(recordData?.bg[0])}, height: ${getInteger(recordData?.bg[1])} },
            page_item_bg_resId: "${'$' + inputData?.saveBg?.nId}",
            page_item_bg_click_resId: "${'$' + inputData?.saveBg?.aId}",
            page_item_bg_hover_resId: "${'$' + inputData?.saveBg?.hId}",
            page_num: 5,
            indicatorBar_item_num: ${inputData?.pageText?.num},
            indicatorBar_item_num_space: 20,
            indicatorBar_pos: { x: ${inputData?.pageText?.x}, y: ${inputData?.pageText?.y} },
            indicatorBar_item_resId: '${inputData?.pageImgN.id ? '$' + inputData?.pageImgN.id : ''}',
            indicatorBar_item_hover_resId: '${inputData?.pageImgH.id ? '$' + inputData?.pageImgH.id : ''}',
            indicatorBar_item_click_resId: '${inputData?.pageImgP.id ? '$' + inputData?.pageImgP.id : ''}',
            logo: {
                size: { width: ${getInteger(recordData?.img[0])}, height: ${getInteger(recordData?.img[1])} },
                pos: { x: ${getInteger(recordData?.img[2])}, y: ${getInteger(recordData?.img[3])} },
                resId: "${'$' + inputData?.saveImg?.id}"
            },
            txt_title: {
                pos: { x: ${getInteger((recordData?.chanpter?.[0] || 0) - (recordData?.chanpter?.[2] || 0) / 2)}, y: ${getInteger(recordData?.chanpter[1])} },
                size: { width: ${recordData?.chanpter[2]}, height: ${inputData?.chanpter?.fontSize} },
                style: {
                    font: "${inputData?.chanpter?.fontFamily}",
                    bold: ${!!inputData?.chanpter?.bold},
                    italic: ${!!inputData?.chanpter?.italic},
                    fontSize: ${inputData?.chanpter?.fontSize},
                    color: "${inputData?.chanpter?.color}"
                }
            },
            txt_date: {
                pos: { x: ${getInteger((recordData?.date[0] || 0) - (recordData?.date[2] || 0) / 2)}, y: ${getInteger(recordData?.date[1]!)}},
                size: { width: ${recordData?.date[2]}, height: ${inputData?.time?.fontSize} },
                style: {
                    font: "${inputData?.time?.fontFamily}",
                    bold: ${!!inputData?.time?.bold},
                    italic: ${!!inputData?.time?.italic},
                    fontSize: ${inputData?.time?.fontSize},
                    color: "${inputData?.time?.color}"
                }
            },
            txt_time: {
                pos: { x: ${getInteger((recordData?.time[0] || 0) - (recordData?.time[2] || 0) / 2)}, y: ${getInteger(recordData?.time[1])}},
                size: { width: ${recordData?.time[2]}, height: ${inputData?.time?.fontSize} },
                style: {
                    font: "${inputData?.time?.fontFamily}",
                    bold: ${!!inputData?.time?.bold},
                    italic: ${!!inputData?.time?.italic},
                    fontSize: ${inputData?.time?.fontSize},
                    color: "${inputData?.time?.color}"
                }
            },
            txt_item: {
                pos: { x: 0, y: 0 },
                size: { width: 44, height: 44 },
                style: {
                    font: "${inputData?.pageText?.fontFamily}",
                    bold: ${!!inputData?.pageText?.bold},
                    italic: ${!!inputData?.pageText?.italic},
                    fontSize: ${inputData?.pageText?.fontSize},
                    color: "${inputData?.pageText?.color}"
                }
            },
            page_item_pos_list:[${recordData?.posList.map((pos) => `{ x: ${getInteger(pos.x)}, y: ${getInteger(pos.y)} }`).join(',')}]
        },
        itemsData: list,
        childs: [],
        itemClickHandler: page_itemClickHander
    });

    await win.ui_createCom({
        in_node_name: '',
        tab: {
            com_type: UIComType.Button,
            name: 'btn_close'
        },
        node: {
            active: true,
            position: { x: ${getInteger(inputData?.close?.x)}, y: ${getInteger(inputData?.close?.y)} },
            scale: { x: ${getInteger(inputData.close.w / inputData.close.nWidth * 100)}, y: ${getInteger(inputData.close.w / inputData.close.nWidth * 100)} },
            layer: Layers.Enum.UI_2D,
            index: 0,
            onClick: closeHD,
            isSound: false,
            click_sound_resId: '$',
            click_sound_volume: 80
        },
        transform: {
            size: { width: ${inputData?.close?.nWidth}, height: ${inputData?.close?.nHeight} },
            anchor: { x: 0.5, y: 0.5 }
        },
        button: {
            content: '',
            contentStyle: 'global_text',
            nRes_id: '${'$' + inputData?.close?.nId}',
            pRes_id: '${'$' + inputData?.close?.aId}',
            hRes_id: '${'$' + inputData?.close?.hId}',
        }
    });

    ${closeImgCode}
}

await win.data_getArchives(data_getArchivesComplete);`
    const obj = {
        data: inputData,
        code
    }
    console.log('-----读档保存代码', code)
    return JSON.stringify(obj)
}

/**图片表单项目 */
export function ImgFormItem(props: {
    onUpdate?: Function,
    /**表单实例 */
    form: FormInstance,
    /**数据form字段名 */
    name: string,
    /**隐藏表单 */
    hidden?: boolean,
    title?: ReactNode
}) {
    const { form, hidden, name, onUpdate, title } = props;
    const { setFieldsValue } = form
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    const values = Form.useWatch([], form);
    const value = values?.[name]
    return <>
        <Form.Item noStyle hidden={!!hidden}>
            {title && <Flex className={style.formItem} style={{ border: 'none' }}>
                <div className={style.tl}>{title}</div>
            </Flex>}
            <Flex className={style.formItem}>
                <Flex align='center' className={style.coverBtnFormItem}>
                    <div className={style.tl} />
                    {/*  eslint-disable-next-line @next/next/no-img-element */}
                    {value?.url && <img className={style.coverBtnImg} src={value.url} alt="" />}
                    <div className={style.coverBtnMsg}>
                        {value?.id && <>
                            <div className={style.coverBtnName}>{value?.name}</div>
                            <div className={style.coverBtnSize}>{value?.width}*{value?.height}</div>
                        </>}
                        <Button size='small' onClick={() => { setFlag(2); setOpen(true) }}>修改</Button>
                    </div>
                </Flex>
            </Flex>
        </Form.Item>
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                const { height, width, url, id } = data
                setFieldsValue({ [name]: { height, width, name: data.name, url, id, w: width, h: height } })
                onUpdate?.()
                setOpen(false)
            }} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
    </>
}
/**文本表单项目 */
export function TextFormItem(props: {
    /**表单实例 */
    form: FormInstance,
    /**数据form字段名 */
    name: string,
    /**隐藏表单 */
    hidden?: boolean,
    onUpdate?: Function,
    title?: ReactNode,
}) {
    const { form, name, onUpdate, title } = props;
    const { setFieldsValue, getFieldValue } = form

    const fontFamilyList = useAppSelector((state: RootState) => state.home.fontFamilyList);
    /**文字样式选项 */
    const fontStyleOptions = fontFamilyList.map(item => ({ value: item.name.split('.')[0], label: item.name.split('.')[0] }));
    /**字体大小选项 */
    const fontSizeOptions = [12, 14, 16, 18, 22, 24, 28, 30, 36, 48, 60, 72, 96,].map(value => ({ value, label: value + 'px' }))
    return <Space direction="vertical" className={`${style.formItem}`}>
        <div className={style.tl}>{title}</div>
        <Flex align='center'>
            <Space>
                <Form.Item noStyle name={[name, 'fontFamily']}>
                    <Select
                        onChange={() => onUpdate?.()}
                        style={{ width: 160 }}
                        options={fontStyleOptions}
                    />
                </Form.Item>
                <Form.Item noStyle name={[name, 'fontSize']}>
                    <Select
                        onChange={() => onUpdate?.()}
                        style={{ width: 80 }}
                        options={fontSizeOptions}
                    />
                </Form.Item>
            </Space>
        </Flex>
        <Space align='center' >
            <Space.Compact block>
                <Form.Item noStyle shouldUpdate>
                    {() => <Button type={getFieldValue([name, 'bold']) ? "primary" : "default"} onClick={() => {
                        setFieldsValue({ [name]: { bold: !getFieldValue([name, 'bold']) } }); onUpdate?.()
                    }}
                        style={{ fontWeight: "bold" }}
                    >B</Button>}
                </Form.Item>
                <Form.Item noStyle shouldUpdate>
                    {() => <Button type={getFieldValue([name, 'italic']) ? "primary" : "default"} onClick={() => {
                        setFieldsValue({ [name]: { italic: !getFieldValue([name, 'italic']) } }); onUpdate?.()
                    }}>/</Button>}
                </Form.Item>
            </Space.Compact>
            <Form.Item noStyle shouldUpdate>
                {() => <ColorPicker value={getFieldValue([name, 'color'])} onOpenChange={(open) => { !open && onUpdate?.() }} onChange={(e) => {
                    setFieldsValue({ [name]: { color: e.toRgbString() } });
                }} />}
            </Form.Item>
        </Space>
    </Space>
} 