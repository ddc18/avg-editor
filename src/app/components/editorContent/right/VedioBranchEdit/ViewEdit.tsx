import { Background, Connection, Edge, MiniMap, Node, Panel, ReactFlow, ReactFlowProps, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow } from "@xyflow/react"
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import WindowNode from "./components/WindowNode";
import VedioViewNode from "./components/VedioViewNode";
import { vedioBranchEventName } from "@/common/event";
import { Button, Dropdown, MenuProps } from "antd";
import VedioCoverNode from "./components/VedioCoverNode";
import '@xyflow/react/dist/style.css';
import VedioTextNode from "./components/VedioTextNode";
import ViewEdge from "./components/ViewEdge";
import VedioCloseBtnNode from "./components/viewNodeCloseBtn";
import ViewPercentageNode from "./components/ViewPercentageNode";
import { CloseBtnData, ConnectNode, NodeNameType, PercentageNode, ScrollBoxData, ScrollContentData, VideoDefaultNode, VideoNode } from "@/types/vedioBranchType";
import { defaultVideoNodeId, getLogicEdge, getVideoNodeData, getViewEdge, getViewPercentageNode, getViewToLogicEdge, getViewVideoNode, sendVideoEvent, useVideoEvent } from "./util";
import { LanguageContext } from "@/app/context/languageContext";
import ViewControls from "./components/ViewControls";
import BranchNode from "./components/branchNode";
import BranchEdge from "./components/branchEdge";
import ViewToLogicEdge from "./components/logicToViewEdge";
import { useAppSelector } from "@/lib/hooks";

const nodeTypes: ReactFlowProps['nodeTypes'] = {
    window: WindowNode,
    vedioView: VedioViewNode,
    vedioCover: VedioCoverNode,
    vedioText: VedioTextNode,
    closeBtn: VedioCloseBtnNode,
    percentage: ViewPercentageNode,
    branchStart: BranchNode,
    branchMiddle: BranchNode,
};

const edgeTypes: ReactFlowProps['edgeTypes'] = {
    viewEdge: ViewEdge,
    branchEdge: BranchEdge,
    viewToLogicEdge: ViewToLogicEdge
}
const proOptions = { hideAttribution: true };

interface ViewEditProps {
    /* eslint-disable no-unused-vars*/
    // nodesState: ReturnType<typeof useNodesState<any>>;
    // edgesState: ReturnType<typeof useEdgesState<any>>;

    /**视频节点数据 */
    videoNodes: { [key: string]: VideoNode | undefined }
    /**连接节点数据 */
    connectNodes: { [key: string]: ConnectNode | undefined }
    /**进度条节点数据 */
    percentageNodes: { [key: string]: PercentageNode | undefined }
    /**关闭按钮数据 */
    closeBtnData: CloseBtnData
    /**默认视频节点数据 */
    defaultVideoNodeData: VideoDefaultNode
    /**滚动视窗数据 */
    scrollBoxData: ScrollBoxData
    /**滚动内容数据 */
    scrollContentData: ScrollContentData
    /**选择节点 */
    onSelectNode: (id: string, type: NodeNameType) => void;
    /**删除节点 */
    onDelete: (params: { nodes: any[]; edges: any[]; }) => void
    /**保存 */
    updateForm: Function;
    setIsEditDefaultVideo: (isEdit: boolean) => void;
    isEditDefaultVideo: boolean;
    /**窗口视图是否隐藏 */
    hiddenWindow: boolean;
    /**切换隐藏显示窗口视图 */
    ToggleHiddenWindowView: (flag: boolean) => void;
    /**视频节点使用默认配置 */
    multiVideoNodesUseDefault: (ids: string[]) => void;
    onConnect: (params: { source: string, target: string, sourceHandle: string }) => void;
    /**切换逻辑节点编辑模式 */
    ToggleLogicEdit: (flag: boolean) => void;
    /**逻辑节点编辑模式 */
    isEditLogic: boolean;
    /* eslint-enable no-unused-vars*/
}

/**视图编辑
 * 
 * 统一管理reactflow的节点和边视图
 * 
 */
const Edit = (props: ViewEditProps) => {
    const { defaultVideoNodeData, videoNodes, connectNodes, percentageNodes, scrollBoxData, scrollContentData, closeBtnData, onConnect, onSelectNode, onDelete, updateForm, isEditDefaultVideo, setIsEditDefaultVideo, ToggleHiddenWindowView, hiddenWindow, multiVideoNodesUseDefault, ToggleLogicEdit, isEditLogic } = props
    const reactFlow = useReactFlow();
    const gameSize = useAppSelector(state => state.info.gameSize)

    /**是否为垂直滚动视窗 */
    const isVertical = useMemo(() => scrollBoxData.scrollType == 1, [scrollBoxData.scrollType])

    const text = useContext(LanguageContext);
    const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);

    const [DropDownOpen, setDropDownOpen] = useState(false)//右键菜单是否打开
    const [menuType, setMenuType] = useState(0)//右键菜单类型 0 空白处 1 进度条 2 视频节点 3 边


    const [multiSelectNodesId, setMultiSelectNodesId] = useState<string[]>([])

    /**获取窗口视图 */
    const getWindowView = () => {
        const hidden = hiddenWindow
        return {
            id: 'window',
            type: 'window',
            draggable: false,
            data: { hidden },
            style: {
                ...gameSize,
            },
            selectable: false,
            position: { x: 0, y: 0 },
            hidden: !!hidden
        }
    }

    /**获取滚动视窗视图 */
    const getScrollView = () => {
        const scrollBox = scrollBoxData
        const scrollContent = scrollContentData
        let backgroundList: string[] = []
        const hidden = hiddenWindow
        //滚动内容背景图
        if (scrollContent.bgList?.length) {
            //横向滚动排版
            if (scrollBox.scrollType != 1) {
                let left = 0
                backgroundList = scrollContent.bgList.map(item => {
                    const oLeft = left
                    left += item.width
                    return `url(${item.url}) no-repeat ${oLeft}px center/${item.width}px ${item.height}px`
                })
            }
            //纵向滚动排版
            if (scrollBox.scrollType == 1) {
                let top = 0
                backgroundList = scrollContent.bgList.map(item => {
                    const oTop = top
                    top += item.height
                    return `url(${item.url}) no-repeat center ${oTop}px/${item.width}px ${item.height}px`
                })
            }
        }
        return [{
            id: 'scrollContent',
            type: 'window',
            data: { hidden, background: backgroundList.join(','), scrollBox },
            style: {
                width: scrollContent.width,
                height: scrollContent.height,
            },
            // selectable: false,
            origin: scrollBox.scrollType != 1 ? [0, 0.5] : [0.5, 0],
            deletable: false,
            selectable: !hidden,
            draggable: false,
            position: scrollBox.scrollType != 1 ? { x: - scrollBox.width / 2, y: 0 } : { x: 0, y: - scrollBox.height / 2 }
        }, {
            id: 'scrollBox',
            type: 'window',
            data: { hidden },
            style: {
                ...scrollBox
            },
            deletable: false,
            // resizable:true,
            origin: [0, 0],
            selectable: !hidden,
            draggable: false,
            position: { x: 0, y: 0 },
            parentId: 'scrollContent',
            hidden: !!hidden
        }]
    }

    /**获取关闭按钮视图 */
    const getCloseBtnView = () => {
        const closeBtn = closeBtnData
        return {
            id: 'closeBtn',
            type: 'closeBtn',
            data: {
                imgn: closeBtn.imgn,
            },
            width: closeBtn.imgn.width * closeBtn.scale / 100,
            height: closeBtn.imgn.height * closeBtn.scale / 100,
            style: {
                width: closeBtn.imgn.width * closeBtn.scale / 100,
                height: closeBtn.imgn.height * closeBtn.scale / 100,
                background: closeBtn.imgn.url ? `url(${closeBtn.imgn.url}) no-repeat center/100% 100%` : ''
            },
            deletable: false, position: { x: closeBtn.x, y: closeBtn.y },
            draggable: !isEditLogic,
            selectable: !isEditLogic,
            zIndex: 1003,
        }
    }

    //重新渲染全部
    const reRender = (refresh?: boolean) => {
        //编辑默认视频节点时 不渲染
        if (isEditDefaultVideo) {
            const defaultNodes = getViewVideoNode({
                id: defaultVideoNodeId,
                data: { ...getVideoNodeData(), ...defaultVideoNodeData, title: text.videoBranch_testTitle },
                isEditLogicNodeMode: false,
                isdefault: true,
                multiSelectNodesId
            })
            if (refresh) {
                setNodes(oldList => {
                    return defaultNodes.map(item => {
                        const oldNode = oldList.find(item2 => item2.id === item.id)
                        if (oldNode) {
                            return { ...oldNode, ...item }
                        }
                        return item
                    })
                })
            } else {
                setNodes([...defaultNodes])
            }
            setEdges([])
            return
        }
        //视窗节点
        const baseNodes = [getWindowView(), ...getScrollView(), getCloseBtnView()]
        //视频节点
        const _videoNodes = Object.keys(videoNodes).reduce((arr, key) => {
            const node = videoNodes[key]
            if (node) {
                return [...arr, ...getViewVideoNode({
                    id: key, data: node, isEditLogicNodeMode: isEditLogic,
                    isVertical,
                    multiSelectNodesId
                })]
            }
            return arr
        }, ([] as any[]))
        //进度条节点
        const _percentageNodes = Object.keys(percentageNodes).reduce((arr, key) => {
            const node = percentageNodes[key]
            if (node) {
                return [...arr, getViewPercentageNode(key, node, isEditLogic)]
            }
            return arr
        }, ([] as any[]))

        //设置节点
        if (refresh) {
            setNodes(oldList => {
                return [...baseNodes, ..._videoNodes, ..._percentageNodes].map(item => {
                    const oldNode = oldList.find(item2 => item2.id === item.id)
                    if (oldNode) {
                        return { ...oldNode, ...item }
                    }
                    return item
                })
            })
        } else {
            setNodes([...baseNodes, ..._videoNodes, ..._percentageNodes])
        }

        //逻辑节点与视图节点的连接线 逻辑编辑开启时显示
        let viewToLogicEdges = isEditLogic ? Object.keys(videoNodes).reduce((arr, key) => {
            const node = videoNodes[key]
            if (node) {
                return [...arr, getViewToLogicEdge(key, node)]
            }
            return arr
        }, ([] as any[])) : []

        //视图边 开启逻辑节点编辑模式时 为视图边到逻辑边的转换
        const viewEdges = Object.keys(connectNodes).reduce((arr, key) => {
            const edge = connectNodes[key]
            if (edge && edge?.source && edge?.target) {
                return [...arr, isEditLogic ? getLogicEdge(key, edge) : getViewEdge(key, edge, isVertical)]
            }
            return arr
        }, ([] as any[]))

        //设置边
        if (refresh && isEditLogic) {
            setEdges(oldList => {
                return [...viewEdges, ...viewToLogicEdges].map(item => {
                    const oldEdge = oldList.find(item2 => item2.id === item.id)
                    if (oldEdge) {
                        return { ...oldEdge, ...item }
                    }
                    return item
                })
            })
        } else {
            setEdges([...viewEdges, ...viewToLogicEdges])
        }
    }


    /**缩放至最佳视图 */
    const fitView = () => {
        setTimeout(() => { reactFlow.fitView({ nodes: reactFlow.getNodes() }) }, 0)
    }

    //初始化渲染视图
    useEffect(() => {
        reRender()
        fitView()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditDefaultVideo])

    //编辑逻辑视图 隐藏窗口视图时 重新渲染
    useEffect(() => {
        reRender()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditLogic, hiddenWindow])
    const [reFreshFlag, setReFreshFlag] = useState(false)
    useEffect(() => {
        if (reFreshFlag) {
            reRender(true);
            setReFreshFlag(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reFreshFlag])
    //刷新视图
    useVideoEvent(vedioBranchEventName.reFresh, () => {
        setReFreshFlag(true)
    })
    /**右键菜单选项
     *  menuType 对应
     *  0 空白位
     *  1 进度条
     *  2 视频节点
     *  3 边
     *  key 对应
     *  1 创建数值条
     *  2 删除节点
     *  3 切换逻辑节点编辑模式
     *  4 退出编辑模式
     *  5 显示/隐藏窗口视图
     *  6 视频节点使用默认配置
     *  7 节点逻辑编辑进入/退出
     *  8-1 创建开始节点
     *  8-2 创建分支节点
     */
    const items: MenuProps['items'] = useMemo(() => {
        /**多选视频节点 */
        const multiSelectOption = [{
            label: text.videoBranch_mutliUseDefault,
            key: '6'
        }]
        /**退出编辑模式 */
        if (isEditDefaultVideo) return [{
            label: text.videoBranch_outEditMode,
            key: '4'
        }]
        //空白位
        if (menuType === 0) return [
            {
                label: text.videoBranch_createNumberSlider,//创建数值条
                key: '1',
            },
            {
                key: '8',
                label: text.videoBranch_createVideoNode,
                children: [
                    {
                        key: '8-1',
                        label: text.videoBranch_createStartNode,//创建开始节点,
                    },
                    {
                        key: '8-2',
                        label: text.videoBranch_createBranchNode,//创建分支节点,
                    },
                ],
            },
            {
                type: 'divider',
            },
            {
                label: text.videoBranch_editDefaultNodeOption,//编辑默认节点选项
                key: '3'
            }, {
                label: hiddenWindow ? text.showWindowView : text.hidenWindowView,
                key: '5'
            }, {
                label: isEditLogic ? text.videoBranch_outEditLogic : text.videoBranch_editLogic,
                key: '7'
            }, ...multiSelectNodesId.length ? multiSelectOption : []
        ]
        const deleteItem = {
            label: text.delete,
            key: '2',
        }
        //进度条
        if (menuType === 1) return [
            deleteItem
        ]
        //视频节点
        if (menuType === 2) return [
            ...multiSelectOption,
            deleteItem
        ]
        //边
        if (menuType === 3) return [
            deleteItem
        ]
    }, [menuType, text.delete, text.videoBranch_createNumberSlider, isEditDefaultVideo, text.videoBranch_editDefaultNodeOption, text.videoBranch_outEditMode, hiddenWindow, text.showWindowView, text.hidenWindowView, multiSelectNodesId.length, text.videoBranch_mutliUseDefault, isEditLogic, text.videoBranch_outEditLogic, text.videoBranch_editLogic, text.videoBranch_createStartNode, text.videoBranch_createBranchNode, text.videoBranch_createVideoNode]);

    /**dom */
    const ref = useRef<HTMLDivElement | null>(null)

    /**鼠标位置数据 */
    const mousePosRef = useRef({ x: 0, y: 0 })

    const onMove = useCallback(() => { setDropDownOpen(false) }, [])

    const contextSavePos = useCallback((e: any) => {
        // console.log('右键触发')
        // e.stopPropagation()
        // e.preventDefault()
        const obj = ref.current!.getBoundingClientRect()
        const viewPort = reactFlow.getViewport()
        const x = Math.round((e.clientX - obj.x - viewPort.x) / viewPort.zoom)
        const y = Math.round((-viewPort.y - obj.y + e.clientY) / viewPort.zoom)
        mousePosRef.current = { x, y }
    }, [reactFlow])


    /**空白位右键 */
    const onContextMenu = useCallback((e: any) => {
        if (e.nodeContext) return
        // console.log('空白位右键', e)
        setMenuType(0)
        contextSavePos(e)
    }, [contextSavePos])
    const [contextNodeId, setContextNodeId] = useState<string>('')

    /**节点右键 */
    const onNodeContextMenu = useCallback((e: any, node: Node) => {
        console.log('e', e)
        if (node.type === 'vedioView') {
            let needMulti = e.ctrlKey || multiSelectNodesId.includes(node.id)
            e.nodeContext = true
            // console.log('节点右键', node)
            setContextNodeId(node.id)
            setNodes(old => old.map(item => ({ ...item, selected: item.id === node.id || (needMulti ? multiSelectNodesId.includes(item.id) : false) })))
            setMenuType(2)
        }
        if (node.type === 'vedioCover') {
            let needMulti = e.ctrlKey || multiSelectNodesId.includes(node.id)
            e.nodeContext = true
            const id = node.id.replace('-cover', '')
            // console.log('节点右键', node)
            setContextNodeId(id)
            setNodes(old => old.map(item => ({ ...item, selected: item.id === id || (needMulti ? multiSelectNodesId.includes(item.id) : false) })))
            setMenuType(2)
        }
        if (node.type === 'vedioText') {
            let needMulti = e.ctrlKey || multiSelectNodesId.includes(node.id)
            e.nodeContext = true
            const id = node.id.replace('-text', '')
            // console.log('节点右键', node)
            setContextNodeId(id)
            setNodes(old => old.map(item => ({ ...item, selected: item.id === id || (needMulti ? multiSelectNodesId.includes(item.id) : false) })))
            setMenuType(2)
        }
        if (node.type === 'branchStart' || node.type === 'branchMiddle') {
            e.nodeContext = true
            const id = node.id.replace('-logic', '')
            setContextNodeId(id)
            setMenuType(2)
            setNodes(old => old.map(item => ({ ...item, selected: item.id === node.id })))
        }
        if (node.type === 'percentage') {
            e.nodeContext = true
            setContextNodeId(node.id)
            setMenuType(1)
            setNodes(old => old.map(item => ({ ...item, selected: item.id === node.id })))
        }
    }, [setNodes, multiSelectNodesId])

    /**边右键 */
    const onEdgeContextMenu = useCallback((e: any, node: Node) => {
        if (node.type === 'branchEdge') {
            e.nodeContext = true
            // contextNodeRef.current = node
            setContextNodeId(node.id)
            setMenuType(3)
            setNodes(old => old.map(item => ({ ...item, selected: false })))
            setEdges(old => old.map(item => ({ ...item, selected: item.id === node.id })))
        }

    }, [setNodes, setEdges])

    const onSelectionChange = useCallback((data: { nodes: Node[], edges: Edge[] }) => {
        const { nodes, edges } = data
        console.log('onSelectionChange1', nodes, edges)
        let arrList: string[] = []
        nodes.forEach(item => {
            if (item.type === 'vedioView' || item.type === 'vedioCover' || item.type === 'vedioText' || item.type === 'branchStart' || item.type === 'branchMiddle') {
                arrList.push((item as any).data.id)
            }
        })
        arrList = [...new Set(arrList)]
        setNodes(list => list.map(item => {
            let id = item.id
            if (item.type === 'vedioView' || item.type === 'vedioCover' || item.type === 'vedioText' || item.type === 'branchStart' || item.type === 'branchMiddle') { id = item.data.id }
            return { ...item, data: { ...item.data, multiSelect: arrList.includes(id) } }
        }))
        // onMultiSelect(arrList)
        setMultiSelectNodesId(arrList)
        const firstNode = nodes[0]
        const firstEdge = edges[0]
        if (firstNode) {
            let node1 = ''
            let type: NodeNameType = ''
            if (firstNode.type === 'percentage') {
                node1 = firstNode.id
                type = 'percentage'
            }
            if (firstNode.type === 'vedioView' || firstNode.type === 'vedioCover' || firstNode.type === 'vedioText' || firstNode.type === 'branchStart' || firstNode.type === 'branchMiddle') {
                node1 = (firstNode as any).data.id
                type = 'vedio'
            }
            onSelectNode(node1, type)
            return
        }
        if (firstEdge) {
            if (firstEdge.type === 'branchEdge') {
                return onSelectNode(firstEdge.id.replace('-logicEdge', ''), 'condition')
            }
        }
        onSelectNode('', '')

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])


    const OnViewConnect = (params: Connection) => {
        // debugger
        let { source, target, sourceHandle } = params;
        source = source.replace('-logic', '')
        target = target.replace('-logic', '')
        if (!sourceHandle) return
        onConnect({ source, target, sourceHandle })
    }

    return <Dropdown menu={{
        items, onClick: (e) => {
            if (e.key === '1') {
                sendVideoEvent(vedioBranchEventName.viewAddPercentage, mousePosRef.current)
            }
            if (e.key === '2') {
                if (contextNodeId) {
                    if (menuType === 3) {
                        onDelete({ nodes: [], edges: [contextNodeId] })

                    } else {
                        onDelete({ nodes: [contextNodeId], edges: [] })
                    }
                }
            }
            if (e.key === '3') {
                setIsEditDefaultVideo(true)
            }
            if (e.key === '4') {
                setIsEditDefaultVideo(false)
            }
            if (e.key === '5') {
                ToggleHiddenWindowView(!hiddenWindow)
            }
            if (e.key === '6') {
                multiVideoNodesUseDefault(multiSelectNodesId)
            }
            if (e.key === '7') {
                ToggleLogicEdit(!isEditLogic)
            }
            if (e.key === '8-1' || e.key === '8-2') {
                sendVideoEvent(vedioBranchEventName.addNode, { isRoot: e.key === '8-1', logicX: mousePosRef.current.x, logicY: mousePosRef.current.y })
            }
        }
    }} trigger={['contextMenu']} open={DropDownOpen} onOpenChange={(open) => {
        setDropDownOpen(open)
    }}><ReactFlow
        ref={ref}
        nodes={nodes}
        edges={edges}
        onContextMenu={onContextMenu}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={OnViewConnect}
        onMove={onMove}
        fitView
        onDelete={
            ({ nodes, edges }) => {
                // console.log('删除', nodes, edges)
                onDelete({
                    nodes: nodes.map(item => item.data?.id || item.id), edges: edges.map(item => {
                        return item.id.replace('-logicEdge', '')
                    })
                })
            }}
        onNodeContextMenu={onNodeContextMenu}
        attributionPosition="top-right"
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onEdgeContextMenu={onEdgeContextMenu}
        onSelectionChange={onSelectionChange}
        nodeOrigin={[0.5, 0.5]}
        onNodeDragStop={(_e, node, nodes) => {
            const videoArr: { id: string, data: Partial<VideoNode> }[] = []
            const percentArr: { id: string, data: Partial<PercentageNode> }[] = []
            nodes.forEach(node => {
                if (node.type === 'vedioView') {
                    videoArr.push({ id: (node as any).data.id, data: { x: node.position.x, y: node.position.y } })
                }
                if (node.type === 'vedioCover') {
                    videoArr.push({ id: (node as any).data.id, data: { coverX: node.position.x, coverY: node.position.y } })
                }
                if (node.type === 'vedioText') {
                    videoArr.push({ id: (node as any).data.id, data: { textX: node.position.x, textY: node.position.y } })
                }
                if (node.type === 'branchStart' || node.type === 'branchMiddle') {
                    videoArr.push({ id: (node as any).data.id, data: { logicX: node.position.x, logicY: node.position.y } })
                }
                if (node.type === 'percentage') {
                    percentArr.push({ id: node.id, data: { x: node.position.x, y: node.position.y } })
                }
                if (node.id === 'closeBtn') {
                    sendVideoEvent(vedioBranchEventName.closeNodesDataUpdate, { x: node.position.x, y: node.position.y })
                }
            })
            videoArr.length && sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: videoArr, needUpdate: true })
            percentArr.length && sendVideoEvent(vedioBranchEventName.percentageNodesDataUpdate, { arr: percentArr, needUpdate: true })
        }}
        minZoom={0.2}
        className="overview"
        proOptions={proOptions}
    // multiSelectionKeyCode={null}
    >
            <MiniMap zoomable pannable nodeClassName={(node) => node.type || ''} />
            {/* <Controls /> */}
            <Background />
            <ViewControls ToggleLogicEdit={ToggleLogicEdit} isEditLogic={isEditLogic} isEditDefaultVideo={isEditDefaultVideo} setIsEditDefaultVideo={setIsEditDefaultVideo} hiddenWindow={hiddenWindow} ToggleHiddenWindowView={ToggleHiddenWindowView} />
            {/* 保存 */}
            <Panel position="bottom-right"><Button onClick={() => updateForm()}>{text.save}</Button></Panel>
        </ReactFlow></Dropdown>
}

const ViewEdit = memo((props: ViewEditProps) => {
    return <ReactFlowProvider><Edit {...props} /></ReactFlowProvider>
})
ViewEdit.displayName = 'ViewEdit'
export default ViewEdit