import { memo, useCallback, useContext, useEffect, useLayoutEffect, useState } from "react"
import style from './index.module.scss'
import './index.scss'
import { Flex, Spin } from "antd"
import { editUIApi, queryUIApi } from "@/app/api/UI"
import { Position, getSmoothStepPath } from '@xyflow/react';
import { LanguageContext } from "@/app/context/languageContext";
import ViewEdit from "./ViewEdit";
// import BranchEdit from "./BranchEdit";
import BranchFormNode from "./BranchFormNode"
import { useAppSelector } from "@/lib/hooks"
import {  vedioBranchEventName } from "@/common/event"
import { createUuid, getCodeString } from "@/common"
import ViewFormNode from "./ViewFormNode"
import { ImgSelectProps } from "@/types/modalType"
import ViewFormPercentage from "./ViewFormPercentage"
import { CloseBtnData, ConnectNode, NodeNameType, PercentageNode, ScrollBoxData, ScrollContentData, VideoDefaultNode, VideoNode } from "@/types/vedioBranchType"
import { getdefaultImg, getVideoNodeData, getVideoDefaultNodeData, useVideoEvent, getScrollContentInitSize, getScrollBoxInitSize, defaultVideoNodeId, sendVideoEvent } from "./util"
import BranchFormCondition from "./BranchFormCondition"
import CommonForm from "./CommonForm"
import ViewFormDefaultNode from "./ViewFormDefaultNode"

interface VedioBranchEditProps {
    id: string
}


// 视频分支
const VedioBranchEdit = (props: VedioBranchEditProps) => {
    const { id } = props
    const text = useContext(LanguageContext);

    const [updateFlag, setUpdateFlag] = useState(false);
    const [loading, setLoading] = useState(false)
    const gameSize = useAppSelector(state => state.info.gameSize)

    const [videoNodes, setVideoNodes] = useState<{ [key: string]: VideoNode | undefined }>({});//视频节点数据
    const [connectNodes, setConnectNodes] = useState<{ [key: string]: ConnectNode | undefined }>({});//连接节点数据
    const [percentageNodes, setPercentageNodes] = useState<{ [key: string]: PercentageNode | undefined }>({});//进度条节点数据

    const [scrollBoxData, setScrollBoxData] = useState<ScrollBoxData>({ ...getScrollBoxInitSize(), bg: getdefaultImg(), scrollType: 0 })
    const [scrollContentData, setScrollContentData] = useState<ScrollContentData>({ ...getScrollContentInitSize(), bgList: ([] as ImgSelectProps[]) })
    const [closeBtnData, setCloseBtnData] = useState<CloseBtnData>({
        x: gameSize.width / 2 - 15,
        y: -gameSize.height / 2 + 15,
        scale: 100,
        imgn: { ...getdefaultImg(), width: 30, height: 30 },
        imgh: getdefaultImg(),
        imgp: getdefaultImg(),
        onClick: (null as (null | { type: number, id: string }))
    })//关闭按钮数据
    const [defaultVideoNodeData, setDefaultVideoNodeData] = useState<VideoDefaultNode>(getVideoDefaultNodeData())//默认视频节点数据

    const [isEditDefaultVideo, setIsEditDefaultVideo] = useState(false)//是否编辑默认节点
    const [isEditLogic, setIsEditLogic] = useState(false)//是否编辑逻辑节点

    const [hiddenWindow, setHiddenWindow] = useState(true)

    /**设置滚动视窗数据,触发视图更新 */
    const setScrollDataFn = (data: { content?: Partial<ScrollContentData>, box?: Partial<ScrollBoxData>, needUpdate?: boolean }) => {
        const nContent = { ...scrollContentData, ...data.content };
        const nBox = { ...scrollBoxData, ...data.box };
        setScrollContentData(nContent);
        setScrollBoxData(nBox);
        sendVideoEvent(vedioBranchEventName.reFresh);
        data.needUpdate && isUpdateFn();
    }

    /**切换隐藏窗口视图 */
    const ToggleHiddenWindowView = (flag: boolean) => {
        if (flag !== hiddenWindow) {
            setHiddenWindow(flag)
        }
    }

    /**切换逻辑节点编辑模式 */
    const ToggleLogicEdit = (flag: boolean) => {
        setIsEditLogic(flag);
        // !isEditDefaultVideo && setViews(scrollBoxData, scrollContentData, closeBtnData, flag)
    }

    /**设置关闭按钮数据,触发视图更新 */
    const setCloseBtnDataFn = (data: Partial<CloseBtnData>, needUpdate?: boolean) => {
        const nCloseBtn = { ...closeBtnData, ...data };
        setCloseBtnData(nCloseBtn);
        sendVideoEvent(vedioBranchEventName.reFresh);
        needUpdate && isUpdateFn();
    }

    const [isInit, setIsInit] = useState(true)
    // const [tabKey, setTabKey] = useState('0')
    const [selectNodeMsg, setSelectNodeMsg] = useState<{ id: string, type: NodeNameType } | null>(null) //选中的节点信息




    // useLayoutEffect(() => {
    //     selectNodeMsg && setNodeObjFn()
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [selectNodeMsg])

    useLayoutEffect(() => {
        updateFlag && updateForm()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [updateFlag])

    /**默认节点数据变更 */
    const updateDefaultVideoData = (inpData: { data: Partial<VideoDefaultNode>, needUpdate?: boolean }) => {
        const { data, needUpdate } = inpData
        const nData: VideoDefaultNode = { ...defaultVideoNodeData, ...data }
        setVideoNodes(prev => {
            const newState = { ...prev }
            for (let k in newState) {
                const node = newState[k]
                if (node?.useDefault) {
                    const nNode = JSON.parse(JSON.stringify(nData))
                    newState[k] = { ...node, ...nNode }
                }
            }
            return newState
        })
        setDefaultVideoNodeData(nData)
        sendVideoEvent(vedioBranchEventName.reFresh);
        needUpdate && isUpdateFn()
    }


    /**切换默认节点编辑模式 */
    const editDefaultVideoNodeFn = (flag: boolean) => {
        setIsEditDefaultVideo(flag)
    }

    const initData = async (id: string) => {
        try {
            const { data: resData } = await queryUIApi(id)
            if (resData && resData !== 'null') {
                try {
                    const { data } = JSON.parse(resData)
                    let { videoDatas,
                        connectDatas,
                        percentageDatas, scrollBoxData, scrollContentData, closeBtnData, defaultVideoNodeData } = data

                    closeBtnData && setCloseBtnData(closeBtnData)
                    scrollBoxData && setScrollBoxData(scrollBoxData)
                    scrollContentData && setScrollContentData(scrollContentData)
                    videoDatas && setVideoNodes(JSON.parse(JSON.stringify(videoDatas)))
                    connectDatas && setConnectNodes(JSON.parse(JSON.stringify(connectDatas)))
                    percentageDatas && setPercentageNodes(JSON.parse(JSON.stringify(percentageDatas)))
                    defaultVideoNodeData && setDefaultVideoNodeData(defaultVideoNodeData)
                    // setViews(scrollBoxData, scrollContentData, closeBtnData)
                } catch (e) {
                    console.error(e)
                }
            } else {
                // viewNodesState[1](getBaseView())
            }
            setIsInit(false)
        } catch (e) {
            console.error(e)
            // viewNodesState[1](getBaseView())
            setIsInit(false)
        }
    }
    useEffect(() => {
        initData(id)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    // const totalNodeRef = useRef

    /**删除节点或连线 */
    const onDelete = (params: { nodes: string[]; edges: string[]; }) => {
        console.log('删除3', params)
        const { nodes, edges } = params
        // if (nodes.some(item => item === selectNodeMsg?.id)) {
        //     setSelectNodeMsg(null)
        // }
        nodes.forEach(id => {
            if (percentageNodes[id]) {
                setPercentageNodes(prev => {
                    const newState = { ...prev }
                    delete newState[id]
                    return newState
                })
                isUpdateFn()
                sendVideoEvent(vedioBranchEventName.reFresh)
            }
            if (videoNodes[id]) {
                const node = videoNodes[id]
                setVideoNodes(prev => {
                    const newState = { ...prev }
                    delete newState[id]
                    return newState
                })
                node?.outPutList.forEach(outId => {
                    setConnectNodes(prev => {
                        const newState = { ...prev }
                        delete newState[outId]
                        return newState
                    })
                })
                isUpdateFn()
                sendVideoEvent(vedioBranchEventName.reFresh)
            }
        })
        if (edges.length) {
            const ids = edges
            ids.forEach(id => {
                if (connectNodes[id]) {
                    setConnectNodes(prev => {
                        const newState = { ...prev }
                        const connect = newState[id]
                        if (connect) {
                            connect.target = ''
                        }
                        return newState
                    })
                    isUpdateFn()
                    sendVideoEvent(vedioBranchEventName.reFresh)
                }
            })
        }
    }

    /**编辑api */
    async function update(data: string) {
        setLoading(true)
        try {
            await editUIApi({ data, id: props.id, type: 1 })
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }

    /**更新数据 */
    async function updateForm() {
        const videoDatas = videoNodes;
        const connectDatas = connectNodes;
        const percentageDatas = percentageNodes;
        const isVertical = scrollBoxData.scrollType === 1
        let bgStart = 0

        const code = `await win.createVideoBranch({
                    bgResId: [${scrollContentData.bgList?.length ? scrollContentData.bgList.map((item) => {
            let str = ''
            if (!isVertical) {
                const y = scrollContentData.height / 2
                str = `{
                            position: { x:${bgStart + item.width / 2},y:${y} },
                            res_id: '${item.id}'
                        }`
                bgStart += item.width
            } else {
                const x = scrollContentData.width / 2
                str = `{
                            position: { x:${x},y:${bgStart + item.height / 2} },
                            res_id: '${item.id}'
                        }`
                bgStart += item.height
            }

            return str
        }).join(',') : ''}],
                    closeBtn: {
                        tab: {
                            com_type: UIComType.Button,
                            name: 'button2'
                        },
                        node: {
                            active: true,
                            position: { x: ${closeBtnData.x}, y: ${closeBtnData.y} },
                            scale: { x: ${closeBtnData.scale}, y: ${closeBtnData.scale} },
                            layer: Layers.Enum.UI_2D,
                            index: 0,
                            isSound: false,
                            active_condition: { condition: '' },
                            onClick: ${closeBtnData.onClick ? `()=>{
                                ${(() => {
                    const { type, id } = closeBtnData.onClick;
                    if (type === 2) return `win.ui_removeCurrentUI();`
                    return `win.${type === 0 ? 'ui_callUI' : 'ui_repalceUI'}({
                              name: '${id}',
                              uiId: '${id}'
                            });`})()}}` : 'null'}
                        },
                        transform: {
                            anchor: { x: 0.5, y: 0.5 }
                        },
                        button: {
                            content: '',
                            contentStyle: 'global_text',
                            nRes_id: ${getCodeString(closeBtnData.imgn.id)},
                            pRes_id: ${getCodeString(closeBtnData.imgp.id)},
                            hRes_id: ${getCodeString(closeBtnData.imgh.id)},
                        }
                    },
                    scrollView: {
                        in_node_name: '',
                        tab: {
                            com_type: UIComType.ScrollView,
                            name: 'scrollView'
                        },
                        node: {
                            active: true,
                            position: { x: 0, y: 0 },
                            layer: Layers.Enum.UI_2D,
                            index: 0
                        },
                        transform: {
                            size: { width: ${scrollBoxData.width}, height: ${scrollBoxData.height} },
                            anchor: { x: 0.5, y: 0.5 }
                        },
                        scrollView: {
                            horizontal: true,
                            vertical: true,
                        },
                        content_Tf: {
                            size: { width: ${scrollContentData.width}, height: ${scrollContentData.height} }
                        },
                        content_pos: {
                            position: { x: ${(scrollContentData.width - scrollBoxData.width) / 2}, y: 0, z: 0 }
                        },
                        sprite: { 
                            sizeMode: Sprite.SizeMode.CUSTOM,
                            type: Sprite.Type.SIMPLE, 
                            opacity: 100,
                            horizontalFlip: false,
                            verticalFlip: false,
                            res_id: ${getCodeString(scrollBoxData.bg.id, 1)},
                            isBg: false,
                            isLoop: true,
                            rigidBody: '',
                        }, 
                        childs: []
                    },
                    percentages: [${Object.keys(percentageDatas).reduce((str, key) => {
                        const node = percentageDatas[key]
                        if (!node) return str
                        return str + `{
            in_node_name: '${node.inScroll ? 'scrollView' : ''}',
            tab: { name: '${key}' },
            node: {
                active: true,
                position: { x: ${node.x}, y: ${node.y} },
                scale: { x: 100, y: 100 },
                index: 0
            },
            transform: {
                size: { width: ${node.bg.width}, height: ${node.bg.height} },
                anchor: { x: 0.5, y: 0.5 }
            },
            sprite: { res_id: '${node.bg.id}' },
            maxNum: { obj: ${node.maxNum.obj ? node.maxNum.obj : "''"}, key: ${typeof node.maxNum.key === 'number' ? node.maxNum.key : getCodeString(node.maxNum.key)} },
            minNum: { obj:${node.minNum.obj ? node.minNum.obj : "''"} , key: ${typeof node.minNum.key === 'number' ? node.minNum.key : getCodeString(node.minNum.key)} },
            num: { obj: ${node.num.obj ? node.num.obj : "''"} , key: ${typeof node.num.key === 'number' ? node.num.key : getCodeString(node.num.key)} },
        },`
                    }, '')}],
                    videoNodeDatas: [${Object.keys(videoDatas).reduce((str, key) => {
                        const node = videoDatas[key]
                        // console.log('node', node)
                        if (!node) return str
                        const childs = node.outPutList.reduce((str, outId) => {
                            const connect = connectDatas[outId]
                            if (connect?.target) {
                                const { target, condition } = connect
                                const tNode = videoDatas[target]
                                let path = ''
                                if (tNode) {
                                    path = !isVertical ? getSmoothStepPath({
                                        sourceX: node.x + node.width / 2,
                                        sourceY: node.y,
                                        sourcePosition: Position.Right,
                                        targetX: tNode.x - tNode.width / 2,
                                        targetY: tNode.y,
                                        targetPosition: Position.Left
                                    })[0] : getSmoothStepPath({
                                        sourceX: node.x,
                                        sourceY: node.y + node.height / 2,
                                        sourcePosition: Position.Bottom,
                                        targetX: tNode.x,
                                        targetY: tNode.y - tNode.height / 2,
                                        targetPosition: Position.Top
                                    })[0]
                                }

                                return str + `{
                             name:'${target}',
                             path: ${getCodeString(path, 1)},
                             condition: ${condition ? `() => ${condition}` : "''"},
                         },`
                            }
                            return str
                        }, '')
                        return str + `{
                                name: "${key}",
                                isRoot:${node.isRoot},
                                to_resId: "${node.to_resId ? '$' + node.to_resId : ''}",
                                childs: [${childs}],
                                position: { x: ${node.x}, y: ${node.y} },
                                size: { width: ${node.width}, height: ${node.height} },
                                coverPosition: { x: ${node.coverX - node.width / 2}, y: ${node.coverY - node.height / 2} },
                                coverSize: { width: ${node.coverW}, height: ${node.coverH} },
                                status: [${[node.conditionL, node.conditionU, node.conditionW].map(status => status ? `()=>${status}` : "''").join(',')}],
                                coverResId: [
                                    {
                                        nRes_id: '${node.coverLn.id}',
                                        pRes_id: '${node.coverLp.id}',
                                        hRes_id: '${node.coverLh.id}',
                                    },
                                    {
                                        nRes_id: '${node.coverUn.id}',
                                        pRes_id: '${node.coverUp.id}',
                                        hRes_id: '${node.coverUh.id}',
                                    },
                                    {
                                        nRes_id: '${node.coverWn.id}',
                                        pRes_id: '${node.coverWp.id}',
                                        hRes_id: '${node.coverWh.id}',
                                    }
                                ],
                                hasBg: ${!!node.hasBg},
                                bgResId: [
                                    {
                                        nRes_id: '${node.bgLn.id}',
                                        pRes_id: '${node.bgLp.id}',
                                        hRes_id: '${node.bgLh.id}',
                                    },
                                    {
                                        nRes_id: '${node.bgUn.id}',
                                        pRes_id: '${node.bgUp.id}',
                                        hRes_id: '${node.bgUh.id}',
                                    },
                                    {
                                        nRes_id: '${node.bgWn.id}',
                                        pRes_id: '${node.bgWp.id}',
                                        hRes_id: '${node.bgWh.id}',
                                    }],
                                hasTitle: ${!!node.hasTitle},
                                title: {
                                    position: { x: ${node.textX - node.width / 2}, y: ${node.textY - node.height / 2} },
                                    size: { width: ${node.textW}, height: ${node.textH} },
                                    string: '<tag style="${node.styleId}">${node.title}</tag>',
                                    verticalAlign: ${node.textVerticalAlign},
                                    horizontalAlign: ${node.textHorizontalAlign}
                                },
                                style: {
                                    name: '${node.styleId}',
                                    font: '${node.fontFamily}',
                                    bold: ${!!node.bold},
                                    italic: ${!!node.italic},
                                    fontSize: ${node.fontSize},
                                    color: '${node.color}',
                                    speed: 1,
                                }
                            },`}, '')}],
                });`
        console.log('保存代码', { code })
        try {
            const data = JSON.stringify({
                data: {
                    videoDatas,
                    connectDatas,
                    percentageDatas, scrollBoxData, scrollContentData, closeBtnData, defaultVideoNodeData
                },
                code
            })
            await update(data)
        } catch (e) {
            console.error(e)
        }
        setUpdateFlag(false)
    }

    const isUpdateFn = useCallback(() => { setUpdateFlag(true) }, [])
    //增加节点
    useVideoEvent(vedioBranchEventName.addNode, (data) => {
        const { isRoot, logicX, logicY } = data
        const x = scrollBoxData.width / 2 + logicX
        const y = scrollBoxData.height / 2 + logicY
        const id = createUuid()
        const node = getVideoNodeData({
            isRoot,
            logicX: x,
            logicY: y,
            x,
            y,
            ...defaultVideoNodeData,
        })
        setVideoNodes(prev => ({ ...prev, [id]: node }))
        sendVideoEvent(vedioBranchEventName.reFresh)
        isUpdateFn()
    });

    //关闭按钮节点更新提交
    useVideoEvent(vedioBranchEventName.closeNodesDataUpdate, (data) => {
        setCloseBtnData(old => ({ ...old, ...data }))
        sendVideoEvent(vedioBranchEventName.reFresh)
        isUpdateFn()
    });

    //逻辑节点删除条件
    useVideoEvent(vedioBranchEventName.logicConditionDel, (data) => {

        const { nodeId, outputId } = data
        const list = Object.values(videoNodes).reduce((list, item) => {
            if (item?.outPutList) {
                list = [...list, ...item.outPutList]
            }
            return list
        }, [] as string[]).filter(item => item !== outputId)
        setConnectNodes(prev => {
            const newConnectNodes = { ...prev }
            for (let k in newConnectNodes) {
                if (!list.includes(k)) {
                    delete newConnectNodes[k]
                }
            }
            return newConnectNodes
        })

        const node = videoNodes[nodeId]
        if (node && node.outPutList.includes(outputId)) {
            setVideoNodes(prev => {
                const newVideoNodes = { ...prev }
                const node = newVideoNodes[nodeId]
                if (node) {
                    newVideoNodes[nodeId] = { ...node, outPutList: node.outPutList.filter(output => output !== outputId) }
                }
                return newVideoNodes
            })
            sendVideoEvent(vedioBranchEventName.reFresh)
            isUpdateFn()
        }
        // setNodeObjFn()

    });

    //条件节点变更
    useVideoEvent(vedioBranchEventName.conditionEdit, (e) => {
        const { id, data } = e
        const node = connectNodes[id]
        if (node) {
            setConnectNodes(prev => {
                const newConnectNodes = { ...prev }
                const connect = newConnectNodes[id]
                if (connect) {
                    newConnectNodes[id] = { ...connect, ...data }
                }
                return newConnectNodes
            })
            sendVideoEvent(vedioBranchEventName.reFresh)
            isUpdateFn()
        }
        // setNodeObjFn()

    })

    //视频节点数据变更
    useVideoEvent(vedioBranchEventName.videoNodesDataUpdate, (inpData) => {
        const { arr, needUpdate } = inpData

        //视频默认节点
        if (isEditDefaultVideo) {
            const obj: Partial<VideoDefaultNode> = {}
            arr.filter(item => item.id === defaultVideoNodeId).forEach(({ data }) => {
                typeof data.coverX === 'number' && (obj.coverX = data.coverX)
                typeof data.coverY === 'number' && (obj.coverY = data.coverY)
                typeof data.coverH === 'number' && (obj.coverH = data.coverH)
                typeof data.coverW === 'number' && (obj.coverW = data.coverW)
                typeof data.textX === 'number' && (obj.textX = data.textX)
                typeof data.textY === 'number' && (obj.textY = data.textY)
                typeof data.textW === 'number' && (obj.textW = data.textW)
                typeof data.textH === 'number' && (obj.textH = data.textH)
            })
            setVideoNodes(prev => {
                const newVideoNodes = { ...prev }
                for (let k in prev) {
                    const node = prev[k]!
                    if (node.useDefault) {
                        const nNode = JSON.parse(JSON.stringify(obj))
                        newVideoNodes[k] = { ...node, ...nNode }
                    }
                }
                return newVideoNodes
            })
            setDefaultVideoNodeData(prev => ({ ...prev, ...obj }))
            // 更新视图
            needUpdate && isUpdateFn()
            sendVideoEvent(vedioBranchEventName.reFresh);

            return
        }
        //视频节点
        if (arr.length) {
            arr.forEach(item => {
                const { id, data } = item
                const node = videoNodes[id]
                // console.log('获取到节点数据', node)
                if (node) {
                    let nNode: VideoNode = { ...node, ...data }
                    if (typeof data.x === 'number') {
                        nNode.logicX += data.x - node.x
                    }
                    if (typeof data.y === 'number') {
                        nNode.logicY += data.y - node.y
                    }
                    if (typeof data.useDefault === 'boolean' && !!data.useDefault) {
                        nNode = { ...nNode, ...defaultVideoNodeData }
                    }
                    setVideoNodes(prev => {
                        const newVideoNodes = { ...prev }
                        newVideoNodes[id] = nNode
                        return newVideoNodes
                    })
                }
            })
            sendVideoEvent(vedioBranchEventName.reFresh);
            needUpdate && isUpdateFn()
        }
        // setNodeObjFn()
    })

    //进度条节点数据变更
    useVideoEvent(vedioBranchEventName.percentageNodesDataUpdate, (inpData) => {
        const { arr, needUpdate } = inpData
        if (arr.length) {
            arr.forEach(item => {
                const { id, data } = item
                const node = percentageNodes[id]
                // console.log('获取到节点数据', node)
                if (node) {
                    if (typeof data.inScroll === 'boolean' && data.inScroll !== node.inScroll) {
                        if (data.inScroll) {
                            data.x = scrollBoxData.width / 2 + node.x
                            data.y = scrollBoxData.height / 2 + node.y
                        } else {
                            data.x = node.x - scrollBoxData.width / 2
                            data.y = node.y - scrollBoxData.height / 2
                        }

                    }
                    const nNode = { ...node, ...data }
                    setPercentageNodes(prev => {
                        const newPercentageNodes = { ...prev }
                        if (newPercentageNodes[id]) {
                            newPercentageNodes[id] = nNode
                        }
                        return newPercentageNodes
                    })
                    sendVideoEvent(vedioBranchEventName.reFresh);

                }
            })
            needUpdate && isUpdateFn()
        }
        // setNodeObjFn()
    })

    useVideoEvent(vedioBranchEventName.logicConditionAdd, (id) => {
        const node = videoNodes[id]
        if (node) {
            const outputId = createUuid()
            setVideoNodes(prev => {
                const newVideoNodes = { ...prev }
                const node = newVideoNodes[id]
                if (node) {
                    newVideoNodes[id] = { ...node, outPutList: [...node.outPutList, outputId] }
                }
                return newVideoNodes
            })
            setConnectNodes(prev => ({ ...prev, [outputId]: { condition: '', source: id, target: '' } }))
            sendVideoEvent(vedioBranchEventName.reFresh)
            isUpdateFn()
        }
        // setNodeObjFn()
    });

    /**新增进度条 */
    useVideoEvent(vedioBranchEventName.viewAddPercentage, (data) => {
        const width = 120
        const height = 20
        const id = createUuid()
        setPercentageNodes(prev => ({
            ...prev, [id]: {
                bg: { ...getdefaultImg(), width, height },
                ...data,
                maxNum: { obj: '', key: '', type: 1 },
                minNum: { obj: '', key: '', type: 1 },
                num: { obj: '', key: '', type: 1 },
                inScroll: false,
            }
        }))
        sendVideoEvent(vedioBranchEventName.reFresh)
        isUpdateFn()
    })

    useVideoEvent(vedioBranchEventName.resetLogicNodePosition, () => {
        setVideoNodes(prev => {
            const newVideoNodes = { ...prev }
            for (let k in newVideoNodes) {
                const node = newVideoNodes[k]
                if (node) {
                    newVideoNodes[k] = { ...node, logicX: node.x, logicY: node.y }
                }
            }
            return newVideoNodes
        })
        sendVideoEvent(vedioBranchEventName.reFresh)
        isUpdateFn()
    })
    const onConnect = (params: { source: string, target: string, sourceHandle: string }) => {
        // debugger
        let { source, target, sourceHandle } = params;
        if (!sourceHandle) return
        const node = connectNodes[sourceHandle]

        // console.log('连接', params, node)
        if (!node || !!node.target) return

        const nNode = { ...node, target, source }
        setConnectNodes(prev => ({ ...prev, [sourceHandle]: nNode }))
        sendVideoEvent(vedioBranchEventName.reFresh)
        isUpdateFn()
    };

    const selectNodeFn = useCallback((id: string, type?: NodeNameType) => {
        setSelectNodeMsg(data => {
            if (!id || !type) return null
            if (data?.id === id) return data
            return { id, type }
        })
    }, [])

    const multiVideoNodesUseDefault = (arr: string[]) => {
        if (arr.length) {
            setVideoNodes((prev) => {
                const newVideoNodes = { ...prev }
                for (let k in newVideoNodes) {
                    const node = newVideoNodes[k]
                    if (arr.includes(k) && node) {
                        newVideoNodes[k] = { ...node, ...defaultVideoNodeData }
                    }
                }
                return newVideoNodes
            })
            sendVideoEvent(vedioBranchEventName.reFresh)
            isUpdateFn()
        }
    }

    return <>
        <Flex className={style.vedioEditor}>
            {!isInit && <>
                <Flex className={style.editorLeft} vertical>
                    <div className={style.editWindow}>
                        <ViewEdit
                            videoNodes={videoNodes}
                            connectNodes={connectNodes}
                            percentageNodes={percentageNodes}
                            closeBtnData={closeBtnData}
                            defaultVideoNodeData={defaultVideoNodeData}
                            scrollBoxData={scrollBoxData}
                            scrollContentData={scrollContentData}
                            ToggleLogicEdit={ToggleLogicEdit}
                            isEditLogic={isEditLogic}
                            onConnect={onConnect}
                            multiVideoNodesUseDefault={multiVideoNodesUseDefault}
                            hiddenWindow={hiddenWindow}
                            ToggleHiddenWindowView={ToggleHiddenWindowView}
                            setIsEditDefaultVideo={editDefaultVideoNodeFn}
                            isEditDefaultVideo={isEditDefaultVideo}
                            updateForm={isUpdateFn}
                            onDelete={onDelete}
                            onSelectNode={selectNodeFn}
                        />
                    </div>
                </Flex>
                <div className={style.editorRight}>
                    {
                        isEditDefaultVideo ? <ViewFormDefaultNode updateForm={isUpdateFn} data={defaultVideoNodeData} onChange={updateDefaultVideoData} editMode={() => { editDefaultVideoNodeFn(false) }} /> : <>
                            {selectNodeMsg ? <>
                                {selectNodeMsg.type === 'vedio' && videoNodes[selectNodeMsg.id] && (isEditLogic ? <BranchFormNode
                                    nodeData={videoNodes[selectNodeMsg.id]!}
                                    outputList={videoNodes[selectNodeMsg.id]?.outPutList.map(id => ({ id, condition: connectNodes[id]?.condition || '' }))}
                                    nodeId={selectNodeMsg.id}
                                    updateForm={isUpdateFn}
                                /> : <ViewFormNode
                                    nodeData={videoNodes[selectNodeMsg.id]!}
                                    nodeId={selectNodeMsg.id}
                                    updateForm={isUpdateFn} />)}
                                {selectNodeMsg.type === 'percentage' && percentageNodes[selectNodeMsg.id] && <ViewFormPercentage
                                    nodeData={percentageNodes[selectNodeMsg.id]!}
                                    nodeId={selectNodeMsg.id}
                                    updateForm={isUpdateFn}
                                />}
                                {selectNodeMsg.type === 'condition' && connectNodes[selectNodeMsg.id] && <BranchFormCondition
                                    nodeData={connectNodes[selectNodeMsg.id]!}
                                    nodeId={selectNodeMsg.id}
                                    updateForm={isUpdateFn}
                                />}
                            </> : <CommonForm
                                updateForm={isUpdateFn}
                                closeBtnData={closeBtnData}
                                id={id}
                                scrollBoxData={scrollBoxData}
                                scrollContentData={scrollContentData}
                                setCloseBtnData={setCloseBtnData}
                                setCloseBtnDataFn={setCloseBtnDataFn}
                                setScrollDataFn={setScrollDataFn}
                            />
                            }
                        </>
                    }

                </div>
            </>}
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
        </Flex></>
}

const Provider = (props: VedioBranchEditProps) => {
    return <VedioBranchEdit {...props} />
}
export default memo(Provider)
