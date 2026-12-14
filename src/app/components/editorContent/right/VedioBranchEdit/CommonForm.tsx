import { ReactNode, SetStateAction, memo, useContext, useMemo, useState } from 'react'
import style from './index.module.scss'
import { Button, Collapse, ConfigProvider, Flex, Form, Modal, Select, Space } from 'antd'
import { LanguageContext } from '@/app/context/languageContext';
import AppInputNumber from '@/app/components/appInputNumber';
import { CloseBtnData, ScrollBoxData, ScrollContentData } from '@/types/vedioBranchType';
import { CloseCircleOutlined } from '@ant-design/icons';
import UITemplateModal from '../../top/UITemplateModal';
import { ImgSelectProps } from '@/types/modalType';
import { getdefaultImg, getScrollBoxInitSize, getScrollContentInitSize } from './util';
import UIModal from '../../top/UIModal';

interface Props {
    id: string;
    scrollBoxData: ScrollBoxData;
    scrollContentData: ScrollContentData;
    closeBtnData: CloseBtnData;
    // eslint-disable-next-line no-unused-vars
    setScrollDataFn: (data: {
        content?: Partial<ScrollContentData>;
        box?: Partial<ScrollBoxData>;
        needUpdate?: boolean;
    }) => void;
    // eslint-disable-next-line no-unused-vars
    setCloseBtnDataFn: (data: Partial<CloseBtnData>, needUpdate?: boolean) => void;
    // eslint-disable-next-line no-unused-vars
    setCloseBtnData: (value: SetStateAction<CloseBtnData>) => void
    updateForm: () => void;
}

/**基本信息表单 */
const CommonForm = (props: Props) => {
    const text = useContext(LanguageContext);
    const { id, scrollBoxData, scrollContentData, closeBtnData, setScrollDataFn, setCloseBtnDataFn, setCloseBtnData, updateForm } = props
    const [openUiSelect, setOpenUiSelect] = useState(false)

    /**滚动类型选项 */
    const typeOptions = useMemo(() => [
        { value: 0, label: text.popupText263 },//横向滚动
        { value: 1, label: text.popupText264 },//纵向滚动
    ], [text.popupText263, text.popupText264])

    /**设置滚动视窗大小 */
    const setScrollSizeFn = (data: Parameters<typeof setScrollDataFn>[0]) => {
        //横向滚动
        if (scrollBoxData.scrollType == 0) {
            //同时更改内容和视窗大小
            if (typeof data.content?.height === 'number' || typeof data.box?.height === 'number') {
                const height = data.content?.height || data.box?.height
                data = {
                    ...data,
                    content: {
                        ...data.content,
                        height
                    },
                    box: {
                        ...data.box,
                        height
                    }
                }
            }
        }
        //纵向滚动
        if (scrollBoxData.scrollType == 1) {
            //同时更改内容和视窗大小
            if (typeof data.content?.width === 'number' || typeof data.box?.width === 'number') {
                const width = data.content?.width || data.box?.width
                data = {
                    ...data,
                    content: {
                        ...data.content,
                        width
                    },
                    box: {
                        ...data.box,
                        width
                    }
                }
                setScrollDataFn(data)
            }
        }
        setScrollDataFn(data)
    }

    return <>
        <div className={style.formView}>
            <div className={style.topTitle}>{text.videoBranch_baseMsg}</div>
            <Flex align='center' className={`${style.formItem}`}>
                <div className={style.tl}>ID</div>
                <div>{id}</div>
            </Flex>
            <ConfigProvider theme={{ components: { Collapse: { contentPadding: 0 } } }}>
                <Collapse defaultActiveKey={['0', '1', '2', '3']} items={[
                    {
                        key: '0',
                        label: text.scrollBox,
                        children: <>
                            {/* 滚动类型 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.videoBranch_scrollType}</div>
                                <Select className='w100p'
                                    options={typeOptions}
                                    value={scrollBoxData.scrollType}
                                    onChange={(scrollType) => {

                                        setScrollDataFn({ box: { scrollType, ...getScrollBoxInitSize() }, content: getScrollContentInitSize(scrollType == 1), needUpdate: true })
                                    }} />
                            </Flex>
                            {/* 视窗大小 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.windowSize}</div>
                                <Space align='start' className='flex1'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber value={scrollBoxData.width} onBlur={updateForm} min={0} precision={0} onChange={(width) => {
                                            if (typeof width !== 'number') return
                                            setScrollSizeFn({ box: { width } })
                                        }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber value={scrollBoxData.height} onBlur={updateForm} min={0} precision={0} onChange={(height) => {
                                            if (typeof height !== 'number') return
                                            setScrollSizeFn({ box: { height } })
                                        }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 滚动视窗 - 背景图 */}
                            <Flex className={`${style.formItem}`} vertical>
                                <div className={style.tl}>{text.videoBranch_scrollViewContent} {text.popupText191}</div>
                                <FormImg {...scrollBoxData.bg} onChange={(bg) => {
                                    setScrollDataFn({ box: { bg }, needUpdate: true })
                                    // setCloseBtnData(old => ({ ...old, imgh })); updateForm();
                                }} />
                            </Flex>
                            {/* 内容大小 */}
                            <Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.contentSize}</div>
                                <Space align='start'>
                                    <Flex align='center' vertical>
                                        <AppInputNumber onBlur={updateForm} value={scrollContentData.width} min={0} precision={0} onChange={(width) => {
                                            setScrollSizeFn({ content: { width } })
                                        }} suffix='px' />
                                        {text.width}
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber onBlur={updateForm} value={scrollContentData.height} min={0} precision={0} onChange={(height) => {
                                            setScrollSizeFn({ content: { height } })
                                        }} suffix='px' />
                                        {text.height}
                                    </Flex>
                                </Space>
                            </Flex>
                            {/* 滚动视窗内容 - 背景图 */}
                            <FormImgs list={scrollContentData.bgList} title={`${text.videoBranch_scrollViewContent} ${text.popupText191}`} onChange={(bgList) => {
                                setScrollDataFn({ content: { bgList }, needUpdate: true })
                            }} />
                        </>
                    }, {
                        key: '1',
                        label: text.uiFormTitle13,//关闭按钮
                        children: <>
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.location}</div>
                                <Space>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} onBlur={updateForm} value={closeBtnData.x} onChange={(x) => setCloseBtnDataFn({ x })} suffix='px' />
                                        X
                                    </Flex>
                                    <Flex align='center' vertical>
                                        <AppInputNumber precision={0} onBlur={updateForm} value={closeBtnData.y} onChange={(y) => setCloseBtnDataFn({ y })} suffix='px' />
                                        Y
                                    </Flex>
                                </Space>
                            </Flex >
                            < Flex className={`${style.formItem}`}>
                                <div className={style.tl}>{text.codeText3}</div>
                                <AppInputNumber precision={0} min={0} value={closeBtnData.scale} onBlur={updateForm} onChange={(scale) => setCloseBtnDataFn({ scale })} suffix='%' />
                            </Flex >
                            <FormImg {...closeBtnData.imgn} title={text.popupText45} onChange={(imgn) => {
                                if (!imgn.id) {
                                    imgn.width = 30
                                    imgn.height = 30
                                }
                                setCloseBtnDataFn({ imgn, scale: 100 }, true)
                            }} />
                            <FormImg {...closeBtnData.imgp} title={text.popupText46} onChange={(imgp) => {
                                setCloseBtnData(old => ({ ...old, imgp })); updateForm();
                            }} />
                            <FormImg {...closeBtnData.imgh} title={text.popupText290} onChange={(imgh) => {
                                setCloseBtnData(old => ({ ...old, imgh })); updateForm();
                            }} />
                            {/* 点击事件 */}
                            < Flex className={`${style.formItem}`} align="center">
                                <div className={style.tl}>{text.clickAction}</div>
                                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                                    <Button block className="" onClick={() => {
                                        setOpenUiSelect(true)
                                    }}>{closeBtnData.onClick ? <div className="ellipsis">
                                        {closeBtnData.onClick.type === 0 && text.insert + 'UI'}
                                        {closeBtnData.onClick.type === 1 && text.replace + 'UI'}
                                        {closeBtnData.onClick.type === 2 && text.close + 'UI'}
                                        {' ' + closeBtnData.onClick.id}
                                    </div> : <span style={{ opacity: 0.5 }} >{text.not}</span>}
                                    </Button>
                                    {closeBtnData.onClick && <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                                        setCloseBtnData(old => ({ ...old, onClick: null })); updateForm();
                                    }} />}
                                </div>
                            </Flex >
                        </>
                    }
                ]} />
            </ConfigProvider>
        </div>
        {openUiSelect && <SelectUiModal onCancel={() => { setOpenUiSelect(false) }} type={closeBtnData.onClick?.type} id={closeBtnData.onClick?.id} onOk={(onClick) => { setCloseBtnData(old => ({ ...old, onClick })); setOpenUiSelect(false); updateForm() }} />}
    </>
}

export default memo(CommonForm)
function FormImg(props: {
    url?: string,
    /**图片名 */
    name?: string,
    width?: number | string,
    height?: number | string,
    /**图片更换回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: ImgSelectProps) => void,
    /**图片表单标题 */
    title?: ReactNode
}) {
    const { title, url, name: imgName, height, width, onChange } = props;
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    return <>
        <Flex className={style.formItem}>
            <Flex align='center' className={style.coverBtnFormItem}>
                <div className={style.tl} >{title}</div>
                {/*  eslint-disable-next-line @next/next/no-img-element */}
                {url && <div className={style.coverBtnImg} style={{ backgroundImage: `url(${url})` }}>
                    <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                        onChange?.(getdefaultImg())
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
        </Flex>
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                onChange?.({ ...data, id: '$' + data.id });
                setOpen(false)
            }} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
    </>
}

function FormImgs(props: {
    /**图片更换回调 */
    list?: ImgSelectProps[]
    // eslint-disable-next-line no-unused-vars
    onChange?: (list: ImgSelectProps[]) => void,
    /**图片表单标题 */
    title?: ReactNode
}) {
    const { title, list, onChange } = props;
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [index, setIndex] = useState(-1);//当前编辑的图片索引
    const [add, setAdd] = useState(false)
    const close = () => {
        setAdd(false)
        setIndex(-1)

    }
    return <>
        <Flex className={style.formItem}>
            <Flex align='flex-start' className={style.coverBtnFormItem} vertical>
                <div className={style.tl} >{title}</div>
                <div className='w100p'>
                    {list?.map((item, i) => <Flex key={i} align="center">
                        {/*  eslint-disable-next-line @next/next/no-img-element */}
                        {item.url && <div className={style.coverBtnImg} style={{ backgroundImage: `url(${item.url})` }}>
                            <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                                const nlist = [...list || []]
                                const nlist1 = [...nlist.slice(0, i), ...nlist.slice(i + 1)]
                                onChange?.(nlist1)
                            }} />
                        </div>}
                        <div className={style.coverBtnMsg}>
                            {item.id && <>
                                <div className={style.coverBtnName}>{item.name}</div>
                                <div className={style.coverBtnSize}>{item.width}*{item.height}</div>
                            </>}
                            <Button size='small' onClick={() => { setIndex(i) }}>{text.modify}</Button>
                        </div>
                    </Flex>)}
                    <Button block onClick={() => { setAdd(true) }}>{text.add}</Button>
                </div>
            </Flex>
        </Flex>
        {
            (add || index !== -1) && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                const nData = { ...data, id: '$' + data.id }
                if (add) {
                    onChange?.([...list || [], nData])
                }
                if (index !== -1) {
                    const nlist = [...list || []]
                    const nlist1 = [...nlist.slice(0, index), nData, ...nlist.slice(index + 1)]
                    onChange?.(nlist1)
                }
                close()
            }} open onOk={close} onCancel={close} />
        }
    </>
}


interface SelectUiModalProps {
    onCancel: Function
    type?: number
    id?: string
    // eslint-disable-next-line no-unused-vars
    onOk: (data: { type: number, id: string } | null) => void
}
function SelectUiModal(props: SelectUiModalProps) {
    const { onCancel, onOk } = props
    const text = useContext(LanguageContext);
    const handleTypeOptions = useMemo(() => [
        { value: 0, label: text.insert + 'UI' },
        { value: 1, label: text.replace + 'UI' },
        { value: 2, label: text.close + 'UI' }
    ], [text.close, text.insert, text.replace])
    const [type, setType] = useState(props.type || 0)
    const [id, setId] = useState(props.id || '')
    const [isUIModalOpen, setIsUIModalOpen] = useState(false)
    return <><Modal
        width={400}
        open
        centered
        maskClosable={false}
        title={text.selectUI}
        cancelText={text.cancel}
        okText={text.confirm}
        onOk={() => {
            if (type === 2) {
                return onOk({ type, id: '' })
            }
            if (!id) {
                return onOk(null)
            }
            onOk({ type, id })
        }}
        onCancel={() => { onCancel() }}>
        <Form labelCol={{ span: 6 }}>
            <Form.Item label={text.dataBtn14}>
                <Select value={type} onChange={setType} options={handleTypeOptions}></Select>
            </Form.Item>
            {
                type !== 2 && <>
                    <Form.Item required={true} label='ID'>
                        <Flex align="center">
                            <Button onClick={() => setIsUIModalOpen(true)}>{text.select + 'UI'}</Button>
                            <p className={`${style.uiId} ellipsis`}>{id}</p>
                        </Flex>
                    </Form.Item>
                </>
            }
        </Form>
    </Modal>
        {isUIModalOpen && <UIModal title={text.selectUI} open onClose={() => setIsUIModalOpen(false)} onSelect={({ id }) => { setId(id); setIsUIModalOpen(false) }} />}
    </>
}