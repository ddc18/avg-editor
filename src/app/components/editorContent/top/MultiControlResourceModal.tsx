import { LanguageContext } from "@/app/context/languageContext";
import { Button, Checkbox, Flex, Form, List, Modal, Select, Space, Spin, message } from "antd"
import { memo, useContext, useEffect, useMemo, useRef, useState } from "react"
import style from './page.module.scss'
import { getResourceListApi, resourceDeleteApi, resourceMoveApi } from "@/app/api/resource";
import { ImgSelectProps } from "@/types/modalType";
import { FileOutlined } from "@ant-design/icons";
import { useModalContext } from "@/app/context/modalHooksContext";
import { getLabelTextFn } from "@/common";

interface MultiControlResourceModalProps {
    // eslint-disable-next-line no-unused-vars
    onCancel: (hasChange: boolean) => void;
    flag: number | undefined;
    groupSelectName: string;
}
/**批量管理素材弹窗 */
const MultiControlResourceModal = (props: MultiControlResourceModalProps) => {
    const text = useContext(LanguageContext);
    const { onCancel, flag, groupSelectName } = props
    const { modal } = useModalContext();

    const hasChange = useRef(false);//是否有修改

    const [initLoading, setInitLoading] = useState(false)//初始化loading
    const [loading, setLoading] = useState(false)//loading
    const [list, setList] = useState<{ label: string, children: ImgSelectProps[], key: string, isAll: boolean }[]>([])//全部列表
    const [selectCatalog, setSelectCatalog] = useState(groupSelectName)//当前选中的分组
    const [openMoveModal, setOpenMoveModal] = useState(false)//是否打开移动弹窗


    /**当前展示列表 */
    const showList = useMemo(() => list.find(item => item.key === selectCatalog)?.children || [], [list, selectCatalog])

    /**多选列表 */
    const [selectList, setSelectList] = useState<string[]>([])

    /**全选状态 */
    const selectAll = useMemo(() => {
        if (showList.length === 0) return false
        return showList.every(item => selectList.includes(item.id))
    }, [selectList, showList])

    /**素材分组选项 */
    const selectOptions = useMemo(() => {
        if(flag !== 9) return list.map(item => ({ label: item.label, value: item.key }))
        
        return list.filter(item => !item.isAll).map(item => ({ label: getLabelTextFn(item.label), value: item.key }))
    }, [flag, list])

    /**移动到选择项 */
    const [moveCatalog, setMoveCatalog] = useState('')
    /**移动到分组选项 */
    const moveOptions = useMemo(() => {
        return list.filter(item => !item.isAll).map(item => ({ label: flag !== 9 ? item.label : getLabelTextFn(item.label), value: item.key }))
    }, [flag, list])

    /**非图片 */
    const notImg = flag === 5 || flag === 6

    /**初始化 */
    const init = async (flag: number) => {
        setInitLoading(true)
        try {
            setSelectList([])
            const { data: resData } = await getResourceListApi(flag)
            const data = JSON.parse(resData) as typeof list
            const nlist: typeof list = []
            let children: ImgSelectProps[] = []
            data.forEach(item => {
                let label = item.label
                if (label === 'default') {
                    label = text.myself
                }
                const nChildren = item.children.map(item => ({ ...item, id: item.spineId || item.id }))
                nlist.push({ key: item.label, label, isAll: false, children: nChildren })
                children = [...children, ...nChildren]
            })
            nlist.unshift({ key: '', label: text.all, isAll: true, children })
            nlist.every(item => item.key !== selectCatalog) && setSelectCatalog('')
            setMoveCatalog(data?.[0]?.label || '')
            setList(nlist)
        } catch (e) {
            console.error(e)
        }
        setInitLoading(false)
    }

    /**移动素材 */
    const moveFn = async () => {
        if (!moveCatalog || !selectList.length || typeof flag !== 'number' || loading) return
        setLoading(true)
        try {
            await resourceMoveApi({ catalog: moveCatalog, imageIds: selectList.join(','), type: flag })
            message.success(text.popupText294)
            setOpenMoveModal(false)
            hasChange.current = true
            init(flag)
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**删除素材 */
    const deleteFn = async () => {
        if (!selectList.length || typeof flag !== 'number' || loading) return
        setLoading(true)
        try {
            await resourceDeleteApi({ imageIds: selectList.join(','), type: flag })
            message.success(text.message5)
            setOpenMoveModal(false)
            hasChange.current = true
            init(flag)
        } catch (e) {
            console.error(e)
        }
        setLoading(false)

    }

    /**进入初始化 */
    useEffect(() => {
        typeof flag === 'number' && init(flag)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const onCancelFn = () => {
        !initLoading && onCancel(hasChange.current)
    }
    return <>
        <Modal
            okText={text.UIDemoBtn11}
            open
            centered
            title={text.UIDemoBtn15}
            maskClosable={false}
            onCancel={onCancelFn}
            onOk={onCancelFn}
            cancelButtonProps={{ style: { display: 'none' } }}
            okButtonProps={{ disabled: initLoading }}
            width={1024}
        >
            <div className={style.multiControlResourceModalContent}>
                <Flex align="center" justify="space-between" style={{ padding: '10px 0' }}>
                    <Flex align="center">
                        <Checkbox checked={selectAll} onChange={(e) => {
                            if (showList.length === 0) return
                            const flag = e.target.checked
                            if (flag) {
                                setSelectList(showList.map(item => item.id))
                            } else {
                                setSelectList([])
                            }
                        }} >{text.UIDemoBtn16}</Checkbox>
                        <div style={{ opacity: 0.5 }}>{text.UIDemoBtn17}{selectList.length}{text.UIDemoBtn18}</div>
                    </Flex>
                    <Flex align="center">
                        <Space>
                            <Select value={selectCatalog} options={selectOptions} style={{ width: 150 }} onChange={(value) => { setSelectCatalog(value); setSelectList([]) }}></Select>
                            <Button type="primary" disabled={selectList.length === 0} onClick={() => { setOpenMoveModal(true) }}>{text.UIDemoBtn19}</Button>
                            <Button type="primary" disabled={selectList.length === 0} onClick={() => {

                                const { update } = modal.confirm({
                                    centered: true,
                                    okText: text.confirm,
                                    cancelText: text.cancel,
                                    maskClosable: false,
                                    content: text.UIDemoBtn21,
                                    okButtonProps: {},
                                    cancelButtonProps: {},
                                    onOk: async () => {
                                        update({ okButtonProps: { loading: true }, cancelButtonProps: { disabled: true } })
                                        await deleteFn()
                                    },
                                })
                            }}>{text.delete}</Button>
                        </Space>
                    </Flex>
                </Flex>
                <div style={{ height: 400, overflow: 'auto' }}>
                    {showList.length ? <Checkbox.Group style={{ width: '100%' }} value={selectList} onChange={setSelectList}>{showList.map(item => {
                        return <div key={item.id} className={style.imgItem}>
                            <Checkbox value={item.id} className={style.checkboxItem}>
                                <div className={style.imgBox} style={{ ...(!notImg && item.url) ? { backgroundImage: `url(${item.url})` } : null }}>
                                    {notImg && <FileOutlined className={style.icon} />}
                                </div>
                            </Checkbox>
                            <div className="ellipsis" title={item.name}>{item.name}</div>
                        </div>
                    })}</Checkbox.Group> : <List />}
                </div>
                {initLoading && <Flex style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#fff' }} align="center" justify="center">
                    <Spin size="large" />
                </Flex>}
            </div >
        </Modal >
        <Modal
            title={text.UIDemoBtn20}
            open={openMoveModal}
            centered
            maskClosable={false}
            okText={text.confirm}
            cancelText={text.cancel}
            onCancel={() => { !loading && setOpenMoveModal(false) }}
            okButtonProps={{ loading, disabled: !moveCatalog }}
            cancelButtonProps={{ disabled: loading }}
            onOk={() => { moveFn() }}
        >
            <Form.Item label={text.move}><Select options={moveOptions} value={moveCatalog} onChange={setMoveCatalog} /></Form.Item>
        </Modal>
    </>
}

export default memo(MultiControlResourceModal)