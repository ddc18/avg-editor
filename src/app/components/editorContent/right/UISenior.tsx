import Image from 'next/image';
import { copyUIApi, createUIApi, deleteUIApi, setMallEntranceApi } from "@/app/api/UI";
import { LanguageContext } from "@/app/context/languageContext";
import { TabData } from "@/types/modalType";
import { CaretLeftOutlined, CaretRightOutlined, CheckOutlined, CloseCircleFilled, CopyOutlined, DeleteOutlined, DiffOutlined, EditOutlined, FileAddFilled, HomeFilled, HomeOutlined, PlusCircleOutlined, ShopOutlined } from "@ant-design/icons";
import { Dropdown, Flex, Input, MenuProps, Modal, Space, message } from "antd";
import { memo, useContext, useMemo, useState } from "react";
import classNames from "classnames";
import style from '../page.module.scss';
import Right from "./Code";
import VedioBranchEdit from "./VedioBranchEdit";
import { useAppSelector } from '@/lib/hooks';
import { isSelectNodeFn, isTakeUpModal } from "@/common";
interface UISeniorProps {
    list: TabData[];
    // eslint-disable-next-line no-unused-vars
    updateList: (list: TabData[]) => void;
    // eslint-disable-next-line no-unused-vars
    setCover: (id: string) => void;
    /**是否为商品UI列表 */
    isGoodsList?: boolean;
    /**是否为视频分支列表 */
    isVideoBranchList?: boolean;
}


/**高级UI */
function UISenior(props: UISeniorProps) {
    const { updateList, setCover, isGoodsList, isVideoBranchList } = props
    const [modal, contextHolder] = Modal.useModal();

    const [loading, setLoading] = useState(false)
    const text = useContext(LanguageContext);

    /**显示列表数据 */
    const uiList = useMemo(() => props.list.filter(item => !item.children), [props.list])
    const [selectNode, setSelectNode] = useState<TabData | null>(uiList[0] || null)//选中的UI节点
    const [copyNode, setCopyNode] = useState<TabData | null>(null)//需要复制的UI节点
    const [renameNode, setRenameNode] = useState<TabData | null>(null)//重命名的UI节点
    const [renameStr, setRenameStr] = useState<string>('')//重命名
    const [openList, setOpenList] = useState(true);
    const loockNodes = useAppSelector((state) => state.action.loockNodes);
    const myInfo = useAppSelector((state) => state.info.teamData);
    /**获取新标题 */
    function getTitle() {
        let index = 1;
        const baseTitle = isGoodsList ? text.goodsDetail : text.newUI
        const nameList = uiList.map(item => item.title)
        while (nameList.includes(baseTitle + index)) {
            index++
        }
        return baseTitle + index
    }

    /**增加UI */
    async function addUI(id: string) {
        if (loading) return;
        setLoading(true)
        try {
            const { data: key } = await createUIApi();
            const title = getTitle()
            const addItem: TabData = { key, title }
            const i = uiList.findIndex(item => item.key === id) + 1
            let nList: TabData[] = []
            if (i !== 0) {
                nList = [...uiList.slice(0, i), addItem, ...uiList.slice(i)]
            } else {
                nList = [...uiList, addItem]
            }
            setSelectNode(addItem)
            updateList(nList)
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**删除UI */
    async function deleteUI(data: TabData) {
        if (loading) return;
        modal.confirm({
            title: text.delete + 'UI',
            okText: text.delete,
            cancelText: text.cancel,
            content: `${text.uiText7} "${data.title}"`,
            centered: true,
            onOk: async () => {
                setLoading(true)
                try {
                    await deleteUIApi(data.key)
                    const nList = uiList.filter(item => item.key !== data.key)
                    updateList(nList)
                    setSelectNode(nList[0] || null)
                    setCopyNode(node => node?.key === data.key ? null : node)
                } catch (e) {
                    console.error(e)
                }
                setLoading(false)
            }
        })
    }

    /**重命名 */
    function rename(data: TabData) {
        let errorStr = ''
        //不能为空
        if (!renameStr) { errorStr = text.versionMsg1 }
        //不能重名
        const nameList = uiList.filter(item => item.key !== data.key).map(item => item.title)
        if (nameList.includes(renameStr)) { errorStr = text.controlText2 }
        if (errorStr) {
            //校验失败提示
            message.error(errorStr)
        } else {
            //有更改则更新列表
            renameStr !== data.title && updateList(uiList.map(item => item.key === data.key ? { ...item, title: renameStr } : item))
        }
        //关闭重命名
        setRenameNode(null)
    }

    /**粘贴UI */
    async function stickupUI(data: TabData) {
        if (loading || !copyNode) return;
        setLoading(true)
        try {
            const { data: key } = await copyUIApi(copyNode.key);
            const title = getTitle()
            const addItem: TabData = { key, title }
            const i = uiList.findIndex(item => item.key === data.key) + 1
            let nList: TabData[] = []
            if (i !== 0) {
                nList = [...uiList.slice(0, i), addItem, ...uiList.slice(i)]
            } else {
                nList = [...uiList, addItem]
            }
            setSelectNode(addItem)
            updateList(nList)
        } catch (e) {
            console.error(e)
        }
        setLoading(false)

    }

    /**复制ID */
    async function copyId(data: TabData) {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(data.key);
            } else {
                const copyInput = document.createElement('input');
                copyInput.readOnly = true
                copyInput.value = data.key;
                copyInput.style.opacity = '0';
                document.body.appendChild(copyInput);
                copyInput.select();
                document.execCommand('copy');
                document.body.removeChild(copyInput);
            }
            message.success(text.personMetaText5)
        } catch (e) {
            console.error(e);
        }
    }

    /**设置商城主页面 */
    async function setHostMall(data: TabData) {
        if (loading) return;
        setLoading(true)
        try {
            await setMallEntranceApi(data.key)
            const nList: TabData[] = uiList.map(item => {
                const nItem: TabData = { ...item }
                delete nItem.isHostMall
                if (item.key === data.key) { nItem.isHostMall = true }
                return nItem
            })
            updateList(nList)
        } catch (e) {
            console.error(e)
        }
        setLoading(false)

    }

    const handleSelectNode = async (item: TabData) => {
        console.log('------选中', item);
        const canProceed = await isTakeUpModal(loockNodes, item.key, myInfo.authority);
        
        if (!canProceed) return;
        setSelectNode(item);
    }

    /**右键列表选项 */
    const getContextMenu = (data: TabData): MenuProps['items'] => [
        {
            label: text.copy, //复制
            key: '0',
            icon: <CopyOutlined />
        },
        {
            label: text.stickup, //粘贴
            key: '1',
            icon: <DiffOutlined />,
            disabled: !copyNode
        },
        {
            label: text.add, // 新增
            key: '2',
            icon: <PlusCircleOutlined />
        },
        {
            label: text.rename, //重命名
            key: '3',
            icon: <EditOutlined />
        },
        {
            label: text.delete,//删除
            key: '4',
            icon: <DeleteOutlined />,
            disabled: !!data.isHostMall
        },
        !data.isCover ? {
            label: text.uiText2,//设为封面
            key: '5',
            icon: <HomeOutlined />,
        } : {
            label: text.uiText8,//取消设为封面
            key: '6',
            icon: <HomeOutlined />,
        }, {
            label: text.copy + 'ID',//复制ID
            key: '7',
            icon: <CopyOutlined />
        }, ...isGoodsList ? [{
            label: text.uiText12,//设为商城主页面,
            key: '8',
            icon: data.isHostMall ? <CheckOutlined /> : <ShopOutlined />,
            disabled: !!data.isHostMall
        }] : []
    ];


    /**右键列表选项点击 */
    function ContextMenuClick(key: string, data: TabData) {
        if(key === '3' || key === '4') {
            if(isSelectNodeFn(loockNodes, data.key)) {
                message.warning(text.message40)
                return false;
            }
        }
        if (key === '0') { setCopyNode(data) }
        if (key === '1') { stickupUI(data) }
        if (key === '2') { addUI(data.key) }
        if (key === '3') { setRenameStr(data.title); setRenameNode(data) }
        if (key === '4') {
            if (data.isCover) {
                modal.info({
                    centered: true,
                    icon: <></>,
                    title: text.tip, okText: text.confirm, content: <Space style={{ width: '100%' }} direction="vertical" align='center'>
                        <CloseCircleFilled style={{ fontSize: 35, color: '#FA6D8F' }} />
                        <p>{text.uiText9}</p>
                        <p>{text.uiText10}</p>
                    </Space>,
                })
            } else {
                deleteUI(data)
            }
        }
        if (key === '5') { setCover(data.key) }
        if (key === '6') { setCover('') }
        if (key === '7') { copyId(data) }
        if (key === '8') { setHostMall(data) }
    }
    return <>
        {!openList && <Flex className={style.controllerShowBtn} align='center' justify='center' onClick={() => { setOpenList(true) }} ><CaretRightOutlined /></Flex>}
        <Flex vertical className={classNames(style.left, style.small, { [style.active]: openList })}>
            <div className={style.controller}>
                <Flex className={style.controllerLeft} align='center'>
                    {/* <LeftSquareOutlined onClick={() => { setOpenList(false) }} /> */}
                    <Flex className={style.controllerHiddenBtn} onClick={() => { setOpenList(false) }} justify='center'>
                        <CaretLeftOutlined />
                    </Flex>
                </Flex>
                {openList && <Flex className={style.controllerRight} align='center'>
                    <Flex className={style.controllerHiddenBtn} onClick={() => addUI('')} justify='center'>
                        <FileAddFilled />
                    </Flex>
                </Flex>}
            </div>
            <ul className={style.itemList} >
                {uiList.map(item =>
                    <Dropdown key={item.key} menu={{ items: getContextMenu(item), onClick: (e) => { ContextMenuClick(e.key, item) } }} trigger={['contextMenu']}>
                        <Flex vertical align='center' className={classNames(style.item, { [style.active]: selectNode?.key === item.key }, { [style.copy]: copyNode?.key === item.key })} key={item.key} onClick={() => handleSelectNode(item)}>
                            {
                                loockNodes.some((child)=>child.id === item.key) 
                                && <span className={style.loockIcon}>
                                {loockNodes?.find((child) => child.id === item.key)?.userAvatar && (
                                    <Image src={loockNodes.find((child) => child.id === item.key)!.userAvatar} alt='#' width={20} height={20} />
                                )}
                                </span>
                            }
                            <div className={style.uiCoverPreview} style={{ height: 40, width: 70, backgroundColor: '#F7F7F7' }} />
                            {renameNode?.key !== item.key ? <p>{item.title}</p> : <Input autoFocus onKeyDown={(e) => { e.key === 'Enter' && rename(item) }} onBlur={() => rename(item)} style={{ height: 20, width: 100 }} value={renameStr} onChange={e => setRenameStr(e.target.value.trim())} />}
                            {item.isCover && <Flex align='center' justify='center' className={style.coverIcon}><HomeFilled style={{ position: 'relative', top: -1 }} /></Flex>}
                            {item.isHostMall && <Flex align='center' justify='center' style={{ top: 25 }} className={style.coverIcon}><ShopOutlined style={{ position: 'relative', top: -1 }} /></Flex>}
                        </Flex>
                    </Dropdown>)}
            </ul>
            {contextHolder}
        </Flex>
        <div className={style.middle}>
            {selectNode && <>
                {!isVideoBranchList && <Right key={selectNode.key} selectNode={selectNode} tabActiveKey='1' />}
                {!!isVideoBranchList && <VedioBranchEdit key={selectNode.key} id={selectNode.key}/>}
            </>
            }
        </div>
    </>
}

export default memo(UISenior)