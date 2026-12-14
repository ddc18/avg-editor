import style from './page.module.scss';
import { LanguageContext } from "@/app/context/languageContext";
import { ImgSelectProps, ModalProps, OpenDialogData, TabData } from '@/types/modalType';
import { Flex, Modal, Input, Space, Button, Dropdown, message, TableProps, Select, Table } from "antd";
import { DragEvent, memo, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { OpenDialogDefaultData, audioDefaultData, imageDefaultData, } from '@/common/defaultData';
import { read, utils, write } from "xlsx";
import UITemplateModal from './UITemplateModal';
import classNames from 'classnames';
import { CloseCircleFilled } from '@ant-design/icons';
import { useUITabContext } from '@/app/context/uiTabContext';
import { getAllUiDataApi } from '@/app/api/UI';
import { getDialogContentText, getEventsList, getUiDialogInitData, insertUniqueName, uiDialogToCocosDialog } from '@/common';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import { removeEditData, setEditInsertEvents } from '@/lib/features/edit/editSlice';
import { getAllStoryDataApi } from '@/app/api/story';
import { exportCurrentPlayBookEventName } from '@/common/event';
const { TextArea } = Input;
type TableRowSelection<T extends object = object> = TableProps<T>['rowSelection'];
const accpectExt = ['xlsx', 'xls', 'xlsb', 'xlsm', 'csv', 'txt']

interface PlaybookTableItem {
    id: number;
    dialog: string;
    roleName: string;
    content: string;
    bgImg?: ImgSelectProps;
    bgMusic?: ImgSelectProps;
}

interface PlaybookModalProps extends Pick<ModalProps, 'onCancel'> {
    mode: string;
    tabActiveKey: string;
}

function PlaybookModal(props: PlaybookModalProps) {
    const text = useContext(LanguageContext);
    const { mode, onCancel, tabActiveKey } = props
    const { gameSize, info } = useAppSelector(state => state.info)
    const plotTreeListStr = useAppSelector((state) => state.home.plotTreeList);
    const { plotId, insertEvents, currentExportDialogsList } = useAppSelector((state) => state.edit);
    const diapatch = useAppDispatch()
    const { list: uiList } = useUITabContext();

    const [loading, setLoading] = useState(false)
    const [textareaValue, setTextareaValue] = useState('')//导入文本框内容
    const [checkboxRoleName, setCheckboxRoleName] = useState('')//批量对话框角色名
    const [importPlaybookList, setImportPlaybookList] = useState<PlaybookTableItem[] | null>(null)
    const [openImport, setOpenImport] = useState(false)//打开导入素材弹窗
    const [flag, setFlag] = useState(2);//素材类型
    const [selectMsg, setSelectMsg] = useState<{ key: keyof PlaybookTableItem | '', index: number }>({ key: '', index: -1 })//添加素材所属键、索引
    const [isCheckBoxMode, setIsCheckBoxMode] = useState(false);//选择状态 
    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([])

    /**关闭素材选择弹窗回调 */
    const closeSelect = useCallback(() => setSelectMsg({ key: '', index: -1 }), [])

    /**剧情列表 */
    const plotList = useMemo(() => {
        if (!plotTreeListStr) return []
        try {
            return JSON.parse(plotTreeListStr) as TabData[]
        } catch (e) { console.error(e) }
        return []
    }, [plotTreeListStr])

    /**当前选中剧情 */
    const currentNode = useMemo(() => {
        if (!plotId) return undefined
        try {
            const findNode = (list: TabData[]): TabData | undefined => {
                for (let i = 0; i < list.length; i++) {
                    const item = list[i]
                    if (item.key === plotId) {
                        return item
                    }
                    if (item.children?.length) {
                        const res = findNode(item.children)
                        if (res) {
                            return res
                        }
                    }
                }
            }
            return findNode(plotList)
        } catch (e) {
            return undefined
        }
    }, [plotId, plotList])

    /**导出选择 */
    const [exportMode, setExportMode] = useState('0')

    /**导出选项 0当前 1全部 */
    const exportOptions = useMemo(() => {
        const list = [{ label: text.popupText320, value: '1' }]
        if (tabActiveKey === '3' && currentNode) { list.unshift({ label: text.popupText321, value: '0' }) }
        return list
    }, [currentNode, text.popupText320, text.popupText321, tabActiveKey])

    /**导出默认值变更 */
    useEffect(() => {
        setExportMode(exportOptions[0].value)
    }, [exportOptions])

    /**对话框选项,默认项 */
    const dialogData = useMemo(() => {
        const list = uiList.find(item => item.key === '0-2')?.children?.filter(item => !item.children && item.key) || []
        return { options: list.map(item => ({ value: item.key, label: item.title })), default: list.find(item => item.isDefault)?.key || list[0]?.key || '' }
    }, [uiList])

    /**获取模板数据 */
    const getTemplateData = useCallback(() => [1, 2].map(num => ({ roleName: `${text.roleName}${num}`, content: `${text.popupText317}${num}` })), [text.popupText317, text.roleName])

    /**关闭导入素材弹窗 */
    const importModalCancel = () => { setOpenImport(false); onCancel?.() }

    /**剧本分析弹窗关闭 */
    const playbookAnalyseCancel = () => {
        if (!loading) {
            setImportPlaybookList(null)
            setIsCheckBoxMode(false)
            setSelectedRowKeys([])
        }
    }
    const downloadTxt = (data: any[], fileName: string) => {
        try {
            const text = data.map(item => `【${item.roleName || ''}】${item.content || ''}`).join('\n')
            const blob = new Blob([text], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const downloadLink = document.createElement('a');
            downloadLink.href = url;
            downloadLink.download = fileName + '.txt';
            downloadLink.click();
        } catch (e) {
            console.error(e)
        }
    }
    const downloadXlsx = (list: { data: any[], sheetName: string }[], fileName: string) => {
        try {
            const workbook = utils.book_new();
            const nameList: string[] = []
            list.forEach(item => {
                const { data, sheetName } = item
                let name = sheetName || 'Sheet'
                if (nameList.includes(name)) {
                    name = insertUniqueName(nameList, sheetName || 'Sheet')
                }
                nameList.push(name)
                const header = ['roleName', 'content'];
                const worksheet = utils.json_to_sheet(data, { header });
                utils.book_append_sheet(workbook, worksheet, name);
            })
            const excelBlob = new Blob([write(workbook, { type: 'array', bookType: 'xlsx' })], { type: 'application/octet-stream' });
            const downloadLink = document.createElement('a');
            downloadLink.href = URL.createObjectURL(excelBlob);
            downloadLink.download = fileName + '.xlsx';
            downloadLink.click();
        } catch (e) {
            console.error(e)
        }
    }
    const formatTxt = useCallback((str: string): PlaybookTableItem[] => {
        str = str.trim()
        if (!str) return []
        const arr = str.split('\n');
        return arr.map((item, id) => {
            const reg = /^【(.*?)】(.*?)$/
            const match = item.trim().match(reg)
            if (match) {
                return { roleName: (match[1] || '').trim(), content: (match[2] || '').trim(), id, dialog: dialogData.default }
            }
            return { roleName: '', content: item.trim(), id, dialog: dialogData.default }
        })
    }, [dialogData.default])

    /**读取文件 */
    const readFile = (file: File) => {
        const extName = (file.name.split('.').pop() || '').toLocaleLowerCase()
        if (!accpectExt.includes(extName)) {
            return message.error(text.errorMsg3001)
        }
        const fileReader = new FileReader()
        if (extName === 'txt') {
            fileReader.onload = function (data) {
                if (data?.target?.result) {
                    const text = data.target.result as string;
                    setImportPlaybookList(formatTxt(text))
                }
            };
            fileReader.readAsText(file);
        } else {
            fileReader.onload = (data) => {
                try {
                    if (data?.target?.result) {
                        // 二进制数据
                        const workbook = read(data.target.result, { type: 'buffer' })
                        // 获取 Excel 文件的第一个表格数据
                        const sheetName = workbook.SheetNames[0];
                        const sheet = workbook.Sheets[sheetName];
                        if (sheet) {
                            // 将表格数据转换为 JSON 格式
                            const jsonData = utils.sheet_to_json(sheet,);
                            setImportPlaybookList(jsonData.map((item: any, id) => ({ roleName: `${item?.roleName || ''}`, content: `${item?.content || ''}`, id, dialog: dialogData.default })))
                        }
                    }
                } catch (e) {
                    console.error(e)
                }
            }
            fileReader.readAsArrayBuffer(file)
        }
    }
    const onDrop = (e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.files[0] && readFile(e.dataTransfer.files[0])
    }

    /**更新导入剧本列表 */
    const updateList = (data: Partial<PlaybookTableItem>, ...indexs: number[]) => {
        if (!indexs.length) return
        setImportPlaybookList((list) => list ? list.map((item, index) => indexs.includes(index) ? { ...item, ...data } : item) : null)
    }

    /**插入剧本 */
    const insertPlaybook = async () => {
        if (loading || !importPlaybookList?.length) return
        setLoading(true)
        try {
            let uiObj: any = {}
            if (importPlaybookList.filter(item => item.dialog).length) {
                const res = await getAllUiDataApi()
                uiObj = res.data
            }
            const arr: { type: string, data: any }[] = []
            importPlaybookList.forEach((item) => {
                //背景图
                if (item.bgImg) {
                    const data = JSON.parse(JSON.stringify(imageDefaultData));
                    const addMaterial = item.bgImg
                    arr.push({ type: data.myType, data: { ...data, tab: { ...data.tab }, transform: { ...data.transform, size: { width: addMaterial.width, height: addMaterial.height } }, sprite: { ...data.sprite, res_id: '$' + addMaterial.id, isBg: true } } })
                }
                //背景音乐
                if (item.bgMusic) {
                    const data = JSON.parse(JSON.stringify(audioDefaultData));
                    const addMaterial = item.bgMusic
                    arr.push({ type: data.myType, data: { ...data, res_id: '$' + addMaterial.id } })
                }
                //对话框
                let uiDialog = getUiDialogInitData(gameSize)
                //解析失败或者为空则使用默认
                try {
                    if (uiObj[item.dialog]) {
                        uiDialog = (JSON.parse(uiObj[item.dialog])).data
                    }
                } catch (e) {
                    console.error('dialog parse error', e)
                }
                //无角色名设置不显示角色名模式
                if (!item.roleName) { uiDialog.mode = uiDialog.mode.filter(item => item !== 'name') }
                let dialogData: OpenDialogData = JSON.parse(JSON.stringify(OpenDialogDefaultData));
                dialogData = { ...dialogData, res_id: item.dialog, dialogContent: { ...dialogData.dialogContent, label: { ...dialogData.dialogContent.label, string: getDialogContentText(item.content) } }, roleNameContent: { ...dialogData.roleNameContent, label: { ...dialogData.roleNameContent.label, string: item.roleName } }, }
                const data = uiDialogToCocosDialog(uiDialog, dialogData)
                if (!item.roleName) {
                    data.hasRoleName = false
                }
                arr.push({ type: dialogData.myType, data })
            })
            diapatch(setEditInsertEvents(arr))
        } catch (e) {
            console.error(e)
            setLoading(false)
        }
    }

    /**分析剧本表格配置 */
    const columns: TableProps<PlaybookTableItem>['columns'] = [
        {
            title: text.plotName,//剧情名
            render: () => currentNode?.title,
            width: '12.5%',
            align: 'center',

        },
        {
            title: isCheckBoxMode ? <Flex gap={10} align='center'> <div className='ellipsis' style={{ flexShrink: 0 }}>{text.dialogs}</div><Select onChange={(dialog) => { updateList({ dialog }, ...selectedRowKeys) }} defaultValue={dialogData.default} style={{ width: '100%' }} options={dialogData.options} /> </Flex> : text.dialogs,//对话框
            render: (_, record, index) => (<Select onChange={(dialog) => { updateList({ dialog }, index) }} value={record.dialog} style={{ width: '100%' }} options={dialogData.options} />
            ),
            width: isCheckBoxMode ? '25%' : '12.5%',
            align: 'center',
        },
        {
            title: isCheckBoxMode ? <Flex gap={10} align='center'><div className='ellipsis' style={{ flexShrink: 0 }}>{text.roleName}</div><Input value={checkboxRoleName} onChange={({ target: { value } }) => { setCheckboxRoleName(value) }} /><Button onClick={() => { updateList({ roleName: checkboxRoleName }, ...selectedRowKeys) }}>{text.apply}</Button></Flex> : text.roleName,//角色名
            width: isCheckBoxMode ? '25%' : '12.5%',
            render: (_, record, index) => <Input value={record.roleName} onChange={({ target: { value: roleName } }) => { updateList({ roleName }, index) }} />,
            align: 'center',
        },
        {
            title: text.popupText180,//文本内容
            width: isCheckBoxMode ? '12.5%' : '37.5%',
            render: (_, record, index) => (<Input value={record.content} onChange={({ target: { value: content } }) => { updateList({ content }, index) }} />),
            align: 'center',
        },
        {
            title: text.popupText191,//背景图
            width: '12.5%',
            render: (_, record, index) => {
                const clickFn = () => { setSelectMsg({ key: 'bgImg', index }); setFlag(2) }
                return !record.bgImg ? <Button type='link' onClick={clickFn}>{text.insert}</Button> : <div className={style.selectCell}><div title={record.bgImg.name} className={classNames('ellipsis', style.cellText)} onClick={clickFn}>{record.bgImg.name}</div> <CloseCircleFilled className={style.cellDel} onClick={() => { updateList({ bgImg: undefined }, index) }} /></div>
            },
            align: 'center',
        },
        {
            title: text.bgMusic,//背景音乐
            width: '12.5%',
            render: (_, record, index) => {
                const clickFn = () => { setSelectMsg({ key: 'bgMusic', index }); setFlag(5) }
                return !record.bgMusic ? <Button type='link' onClick={clickFn}>{text.insert}</Button> : <div className={style.selectCell}><div title={record.bgMusic.name} className={classNames('ellipsis', style.cellText)} onClick={clickFn}>{record.bgMusic.name}</div> <CloseCircleFilled className={style.cellDel} onClick={() => { updateList({ bgMusic: undefined }, index) }} /></div>
            },
            align: 'center',
        },
    ];

    //导入剧本设置成功，关闭弹窗
    useEffect(() => {
        if (!insertEvents && openImport && importPlaybookList?.length) {
            message.success(text.popupText324)
            onCancel()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [insertEvents])

    //当前剧情导出
    useEffect(() => {
        if (!currentExportDialogsList) return
        if (mode === '1' && exportMode === '0' && currentExportDialogsList.length) {
            let list = JSON.parse(JSON.stringify(currentExportDialogsList)) as any[]
            const nList = list.map(item => ({
                roleName: item?.roleNameContent?.label?.string ? `${item.roleNameContent.label.string}` : '',
                content: item?.dialogContent?.label?.string ? `${item.dialogContent.label.string}` : ''
            }))
            downloadXlsx([{ sheetName: currentNode?.title || '', data: nList }], info.gameName)
            onCancel()
            message.success(text.popupText323)
        }
        diapatch(removeEditData())
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentExportDialogsList])


    /**导出全部剧本 */
    const exportAllPlaybook = async () => {
        if (loading) return
        setLoading(true)
        try {
            const { data: resData } = await getAllStoryDataApi()
            const playbookList: { data: any[], sheetName: string }[] = []
            const getPlaybook = (plotList: TabData[]) => {
                for (let i = 0; i < plotList.length; i++) {
                    const item = plotList[i]
                    if (item.children) {
                        item.children.length && getPlaybook(item.children)
                        continue;
                    }
                    const data = resData[item.key]
                    let playbookData: any[] = []
                    if (data) {
                        try {
                            const eventList = handlecomNameArrFn(['sysdialog_On'], getEventsList(data))
                            const playbookData1 = eventList.map(item => ({
                                roleName: item?.roleNameContent?.label?.string ? `${item.roleNameContent.label.string}` : '',
                                content: item?.dialogContent?.label?.string ? `${item.dialogContent.label.string}` : ''
                            }))
                            playbookData1.length && (playbookData = playbookData1)
                        } catch (error) {
                            console.error({ msg: 'export parse.error', error })
                        }
                    }
                    playbookList.push({ sheetName: item.title, data: playbookData })
                }
            }
            getPlaybook(plotList)
            downloadXlsx(playbookList, info.gameName)
            onCancel()
            message.success(text.popupText323)
        } catch (e) { console.error(e) }
        setLoading(false)
    }

    const rowSelection: TableRowSelection<PlaybookTableItem> = {
        selectedRowKeys,
        onChange: (e: any) => {
            setSelectedRowKeys(e)
        },
    };

    return <>
        {/* 导入确认弹窗 */}
        <Modal
            onOk={() => { setOpenImport(true) }}
            open={!openImport && mode === '0'}
            centered
            destroyOnClose
            okText={text.popupText309}
            cancelText={text.cancel}
            maskClosable={false}
            title={text.tip}
            onCancel={() => { onCancel?.() }}
        >
            <Flex align='center' justify='center' vertical className={style.playbookTipsModal}  >
                <Flex justify='center' className={style.content}>{text.popupText307}</Flex>
                <Flex justify='center' className={style.desc}>{text.popupText308}</Flex>
            </Flex>
        </Modal>
        {/* 导入剧本弹窗 */}
        <Modal
            className={style.playbookimprotModal}
            width={880}
            open={openImport && !importPlaybookList}
            destroyOnClose
            centered
            maskClosable={false}
            title={text.importPlaybook}
            onCancel={importModalCancel}
            footer={<Flex justify='flex-end'>
                <Space>
                    <Dropdown menu={{
                        items: [{ label: 'excel', key: '0' }, { label: 'txt', key: '1' }],
                        onClick: ({ key }) => {
                            key === '0' && downloadXlsx([{ sheetName: '', data: getTemplateData() }], text.popupText318)
                            key === '1' && downloadTxt(getTemplateData(), text.popupText318)
                        }
                    }} trigger={['click']}>
                        <Button type='link'>{text.popupText316}</Button>
                    </Dropdown>
                    <Button onClick={() => {
                        let input: HTMLInputElement | null = document.createElement('input');
                        input.type = 'file';
                        input.accept = accpectExt.map(item => `.${item}`).join(',');
                        input.onchange = (e) => {
                            const inp = e.target as HTMLInputElement
                            if (inp.files?.[0]) {
                                readFile(inp.files[0])
                            }
                            input = null
                        }
                        input.oncancel = () => {
                            input = null
                        }
                        input.click()
                    }} >{text.popupText315}</Button>
                    <Button onClick={importModalCancel}>{text.cancel}</Button>
                    <Button type='primary' onClick={() => { setImportPlaybookList(formatTxt(textareaValue)) }}>{text.popupText309}</Button>
                </Space>
            </Flex >}
        >
            <div style={{ paddingLeft: 10 }}>{text.popupText313}</div>
            <div
                onDrop={onDrop}
            >
                <TextArea className={style.textarea} value={textareaValue} onChange={(e) => { setTextareaValue(e.target.value) }} />
            </div>
            <div className={style.desc}>{text.popupText314}<br />【{text.roleName}】{text.popupText317}</div>
        </Modal >
        {/* 剧本分析弹窗 */}
        <Modal
            className={style.playbookAnalyseModal}
            open={!!importPlaybookList}
            centered
            width={1130}
            title={text.popupText319}
            destroyOnClose
            okText={text.confirm}
            onCancel={playbookAnalyseCancel}
            cancelText={text.cancel}
            maskClosable={false}
            footer={
                <Flex justify='flex-end'>
                    <Space>
                        {isCheckBoxMode && <Button onClick={() => { setIsCheckBoxMode(false) }}>{text.finish}</Button>}
                        {!isCheckBoxMode && <>
                            <Button disabled={loading} onClick={() => { setIsCheckBoxMode(true); setSelectedRowKeys([]) }}>{text.popupText325}</Button>
                            <Button disabled={loading} onClick={playbookAnalyseCancel}>{text.cancel}</Button>
                            <Button loading={loading} disabled={!importPlaybookList?.length} type='primary' onClick={() => { !loading && insertPlaybook() }}>{text.confirm}</Button>
                        </>}
                    </Space>
                </Flex >
            }
        >
            <div style={{ minHeight: 500 }}>
                <Table rowSelection={isCheckBoxMode ? rowSelection : undefined} loading={loading} pagination={false} rowKey='id' columns={columns} dataSource={importPlaybookList || []} scroll={{ y: 445 }} />
            </div>
        </Modal >
        {/* 导出确认弹窗 */}
        <Modal
            open={mode === '1'}
            centered
            destroyOnClose
            okText={text.popupText312}
            cancelText={text.cancel}
            maskClosable={false}
            title={text.tip}
            onCancel={() => { !loading && onCancel?.() }}
            onOk={() => {
                if (loading) return
                if (exportMode === '0') {
                    onCancel?.()
                    const customEvent = new CustomEvent(exportCurrentPlayBookEventName);
                    customEvent.customData = {
                        exportFn: (currentExportDialogsList: any[]) => {
                            let list = JSON.parse(JSON.stringify(currentExportDialogsList)) as any[]
                            const nList = list.map(item => ({
                                roleName: item?.roleNameContent?.label?.string ? `${item.roleNameContent.label.string}` : '',
                                content: item?.dialogContent?.label?.string ? `${item.dialogContent.label.string}` : ''
                            }))
                            downloadXlsx([{ sheetName: currentNode?.title || '', data: nList }], info.gameName)
                            message.success(text.popupText323)
                        }
                    }
                    document.dispatchEvent(customEvent)
                }
                exportMode === '1' && exportAllPlaybook()
            }}
            cancelButtonProps={{ disabled: loading }}
            okButtonProps={{ loading }}
        >
            <Flex align='center' justify='center' vertical className={style.playbookTipsModal} style={{ height: "auto" }} >
                <Flex justify='center' className={style.content}>{text.popupText310}</Flex>
                <Flex justify='center' className={style.desc}>{text.popupText311}</Flex>
                <Select style={{ width: 276, height: 40, marginTop: 20 }} labelRender={(props) => <Flex style={{ width: '100%' }} align="center" justify="center">{props?.label}</Flex>} options={exportOptions} value={exportMode} onChange={(value) => { setExportMode(value) }} />
                <Flex justify='center' className={style.desc}>*{text.popupText322}</Flex>
            </Flex>
        </Modal>
        {/* 素材选择弹窗 */}
        {selectMsg.key && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
            const { key, index } = selectMsg
            updateList({ [key]: data }, index)
            closeSelect()
        }} open onOk={closeSelect} onCancel={closeSelect} />}
    </>
}
export default memo(PlaybookModal)

// 获取含层级的组件
const handlecomNameArrFn = (componentNameArr: string[], list: any[]) => {

    let arr: any[] = [];

    function getHasIndexComponents(obj: any) {
        // 检查当前对象
        if (componentNameArr.indexOf(obj.myType) > -1) {
            arr.push(obj);
        }
        // 检查当前对象的children属性并递归调用
        if (obj.children && Array.isArray(obj.children)) {
            obj.children.forEach((child: any) => getHasIndexComponents(child));
        }

        // 检查ifBranch, elIfBranch, elseBranch并递归调用
        ['ifBranch', 'elIfBranch', 'elseBranch'].forEach(branchKey => {
            if (obj[branchKey]) {
                getHasIndexComponents(obj[branchKey]);
            }
        });
    }

    list.forEach(item => {
        return getHasIndexComponents(item)
    });

    return arr;
}