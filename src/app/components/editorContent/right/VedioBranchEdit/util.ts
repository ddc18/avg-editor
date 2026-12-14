import { createUuid } from "@/common"
import { sendMyEvent, useMyEvent, vedioBranchEventName } from "@/common/event"
import { store } from "@/lib/store"
import { ImgSelectProps } from "@/types/modalType"
import { ConnectNode, VideoNode, PercentageNode, VideoDefaultNode, CloseBtnData, ScrollBoxData } from "@/types/vedioBranchType"

export const defaultVideoNodeId = 'defaultVideoNode'
/**获取滚动视窗初始尺寸 */
export const getScrollBoxInitSize = (): { width: number, height: number } => {
    const gameSize = store.getState().info.gameSize
    return {
        width: Math.floor(gameSize.width * 0.8),
        height: Math.floor(gameSize.height * 0.8)
    }
}

/**获取滚动视窗内容初始尺寸 */
export const getScrollContentInitSize = (isVertical?: boolean): { width: number, height: number } => {
    const size = getScrollBoxInitSize();
    isVertical = typeof isVertical === 'boolean' ? isVertical : size.height > size.width
    if (isVertical) {
        size.height += 1000
    } else {
        size.width += 1000
    }
    return size
}

/**获取逻辑 视频节点 */
export const getLogicNode = (id: string, data: VideoNode) => {
    const { isRoot, outPutList, logicX, logicY, title, to_resId } = data
    return {
        id,
        type: isRoot ? 'branchStart' : 'branchMiddle',
        data: { outPutList, title, to_resId },
        position: { x: logicX, y: logicY },
        zIndex: 1003,
    }
}

/**获取逻辑 边节点 */
export const getLogicEdge = (id: string, data: ConnectNode) => {
    // console.log('边', id, data)
    const { condition, source, target } = data
    return {
        id: `${id}-logicEdge`,
        source: `${source}-logic`,
        target: `${target}-logic`,
        data: { condition },
        type: 'branchEdge',
        sourceHandle: id,
        targetHandle: 'logicTarget',
        zIndex: 1003,
    }
}

/**视频节点 背景视图节点data */
export type ViewVideoBgData = Pick<VideoNode, 'bgLn' | 'bgWn' | 'bgUn' | 'hasBg'> & { id: string, isVertical: boolean, multiSelect: boolean }

/**视频节点 封面视图节点data */
export type ViewVideoCoverData = Pick<VideoNode, 'coverLn' | 'coverWn' | 'coverUn'> & { id: string, multiSelect: boolean }

/**视频节点 标题视图节点data */
export type ViewVideoTitleData = Pick<VideoNode, 'title' | 'fontFamily' | 'fontSize' | 'color' | 'bold' | 'italic' | 'textVerticalAlign' | 'textHorizontalAlign'> & { id: string, multiSelect: boolean }

/**视频节点 视图逻辑节点data */
export type ViewVideoLogicData = Pick<VideoNode, 'outPutList' | 'title' | 'to_resId'> & { id: string, isVertical: boolean, multiSelect: boolean }

/**获取显示 视频节点 */
export const getViewVideoNode = (params: {
    id: string;
    data: VideoNode;
    isEditLogicNodeMode: boolean;
    isdefault?: boolean,
    isVertical?: boolean,
    multiSelectNodesId?: string[]
}) => {
    let { id, data, isEditLogicNodeMode, isdefault, isVertical, multiSelectNodesId } = params
    multiSelectNodesId = multiSelectNodesId || []
    const { textVerticalAlign, textHorizontalAlign, isRoot, outPutList, to_resId, logicX, logicY, height, width, hasBg, x, y, coverH, coverW, textH, textW, textX, textY, title, coverX, coverY, fontFamily, fontSize, color, bold, italic, coverLn, coverWn, coverUn, bgLn, bgWn, bgUn, useDefault } = data
    const multiSelect = multiSelectNodesId.includes(id)
    const bgData: ViewVideoBgData = {
        bgLn, bgWn, bgUn, hasBg, id, isVertical: !!isVertical, multiSelect
    }
    const coverData: ViewVideoCoverData = {
        coverLn, coverWn, coverUn, id, multiSelect
    }
    const titleData: ViewVideoTitleData = {
        title, fontFamily, fontSize, color, bold, italic, textVerticalAlign, textHorizontalAlign, id, multiSelect
    }
    const logicData: ViewVideoLogicData = {
        outPutList, title, to_resId, id, isVertical: !!isVertical, multiSelect
    }
    return [{
        id,
        data: bgData, style: { width, height },
        position: { x, y }, parentId: isdefault ? '' : 'scrollContent', selectable: !isEditLogicNodeMode, deletable: false, type: 'vedioView', draggable: !isdefault && !isEditLogicNodeMode, zIndex: 1002
    }, {
        id: `${id}-cover`,
        data: coverData, style: { width: coverW, height: coverH },
        position: { x: coverX, y: coverY }, parentId: id, deletable: false, type: 'vedioCover', draggable: !isEditLogicNodeMode && (isdefault || !useDefault), selectable: !isEditLogicNodeMode && (isdefault || !useDefault),
    }, {
        id: `${id}-text`,
        data: titleData, style: { width: textW, height: textH },
        position: { x: textX, y: textY }, parentId: id, deletable: false, type: 'vedioText', draggable: !isEditLogicNodeMode && (isdefault || !useDefault), selectable: !isEditLogicNodeMode && (isdefault || !useDefault),
    }, ...(id !== defaultVideoNodeId && isEditLogicNodeMode ? [{
        id: `${id}-logic`,
        type: isRoot ? 'branchStart' : 'branchMiddle',
        data: logicData,
        position: { x: logicX, y: logicY },
        zIndex: 1003,
        parentId: 'scrollContent'
    }] : [])
    ]
}


/**获取显示 边节点 */
export const getViewEdge = (id: string, data: ConnectNode, isVertical: boolean) => {
    const { source, target } = data
    return {
        id,
        source,
        target,
        data: {},
        type: 'viewEdge',
        deletable: false,
        selectable: false,
        zIndex: 1001,
        sourceHandle: isVertical ? 'viewSource-vertical' : 'viewSource-horizontal',
        targetHandle: isVertical ? 'viewTarget-vertical' : 'viewTarget-horizontal'
    }
}

/**获取显示 边节点 */
export const getViewToLogicEdge = (id: string, data: VideoNode) => {
    const { isRoot } = data
    return {
        id,
        source: id,
        target: `${id}-logic`,
        data: {
            isRoot
        },
        type: 'viewToLogicEdge',
        zIndex: 1001,
        deletable: false,
        selectable: false,
        sourceHandle: 'viewToLogicSource',
        targetHandle: 'viewToLogicTarget'
    }
}

/**获取显示  数值条节点 */
export const getViewPercentageNode = (id: string, data: PercentageNode, isEditLogicNodeMode: boolean) => {
    const { bg: { height, width, url }, x, y, inScroll } = data
    return {
        id, type: 'percentage', style: { width, height, background: url ? `url(${url}) no-repeat center/100% 100%` : '' }, data: {
        }, position: { x, y }, parentId: inScroll ? 'scrollContent' : '', deletable: false,
        draggable: !isEditLogicNodeMode,
        selectable: !isEditLogicNodeMode,
        zIndex: 1003,
    }
}

/**获取默认图片数据 */
export const getdefaultImg = (): ImgSelectProps => ({ height: 0, width: 0, url: '', id: '', name: '', size: 0, time: 0 })


export const getVideoNodeData = (data?: Partial<VideoNode>): VideoNode => ({
    textW: 100,
    textH: 22,
    textX: 50,
    textY: 110,
    to_resId: '',
    title: '',
    outPutList: [],
    logicX: 0,
    logicY: 0,
    isRoot: true,
    height: 100,
    width: 100,
    hasTitle: true,
    hasBg: true,
    coverH: 80,
    coverW: 80,
    coverX: 50,
    coverY: 50,
    styleId: createUuid(),
    fontFamily: 'AlibabaPuHuiTi',
    fontSize: 22,
    color: '#000000',
    conditionL: '',
    conditionU: '',
    conditionW: '',
    x: 0,
    y: 0,
    bold: false,
    italic: false,
    coverLn: getdefaultImg(),
    coverLp: getdefaultImg(),
    coverLh: getdefaultImg(),

    coverUn: getdefaultImg(),
    coverUp: getdefaultImg(),
    coverUh: getdefaultImg(),

    coverWn: getdefaultImg(),
    coverWp: getdefaultImg(),
    coverWh: getdefaultImg(),

    bgLn: getdefaultImg(),
    bgLp: getdefaultImg(),
    bgLh: getdefaultImg(),

    bgUn: getdefaultImg(),
    bgUp: getdefaultImg(),
    bgUh: getdefaultImg(),

    bgWn: getdefaultImg(),
    bgWp: getdefaultImg(),
    bgWh: getdefaultImg(),
    textVerticalAlign: 'VerticalTextAlignment.CENTER',
    textHorizontalAlign: 'HorizontalTextAlignment.CENTER',
    useDefault: true,
    ...data
})

/**视频节点默认配置 */
export const getVideoDefaultNodeData = (): VideoDefaultNode => ({
    textW: 100,
    textH: 22,
    textX: 50,
    textY: 110,
    height: 100,
    width: 100,
    hasTitle: true,
    hasBg: true,
    coverH: 80,
    coverW: 80,
    coverX: 50,
    coverY: 50,
    fontFamily: 'AlibabaPuHuiTi',
    fontSize: 22,
    color: '#000000',
    bold: false,
    italic: false,
    textVerticalAlign: 'VerticalTextAlignment.CENTER',
    textHorizontalAlign: 'HorizontalTextAlignment.CENTER',
    bgLn: getdefaultImg(),
    bgLp: getdefaultImg(),
    bgLh: getdefaultImg(),

    bgUn: getdefaultImg(),
    bgUp: getdefaultImg(),
    bgUh: getdefaultImg(),

    bgWn: getdefaultImg(),
    bgWp: getdefaultImg(),
    bgWh: getdefaultImg(),
})


/* eslint-disable no-redeclare */
export interface VideoEventData1 extends Pick<VideoNode, 'isRoot' | 'logicX' | 'logicY'> { }
export interface VideoEventData2 {
    arr: {
        id: string;
        data: Partial<VideoNode>;
    }[],
    needUpdate?: boolean
}
export interface VideoEventData3 extends Partial<CloseBtnData> { }
export interface VideoEventData4 { nodeId: string, outputId: string }
export interface VideoEventData5 { id: string, data: Partial<ConnectNode> }
export interface VideoEventData6 extends Pick<PercentageNode, 'x' | 'y'> { }
export interface VideoEventData7 { arr: { id: string, data: Partial<PercentageNode> }[], needUpdate?: boolean }
export interface VideoEventData8 extends Pick<ScrollBoxData, 'width' | 'height'> { }

//视频事件订阅 //函数重载
export function useVideoEvent(_eventName: typeof vedioBranchEventName.addNode, _callBack: (_data: VideoEventData1) => void): void;//新增视频节点
export function useVideoEvent(_eventName: typeof vedioBranchEventName.videoNodesDataUpdate, _callBack: (_data: VideoEventData2) => void): void;//视频节点数据变更
export function useVideoEvent(_eventName: typeof vedioBranchEventName.reFresh, _callBack: () => void): void;//视频节点数据变更
export function useVideoEvent(_eventName: typeof vedioBranchEventName.closeNodesDataUpdate, _callBack: (_data: VideoEventData3) => void): void;//关闭按钮节点数据变更
export function useVideoEvent(_eventName: typeof vedioBranchEventName.logicConditionDel, _callBack: (_data: VideoEventData4) => void): void;//删除输出分支
export function useVideoEvent(_eventName: typeof vedioBranchEventName.logicConditionAdd, _callBack: (_data: string) => void): void;//增加输出分支
export function useVideoEvent(_eventName: typeof vedioBranchEventName.conditionEdit, _callBack: (_data: VideoEventData5) => void): void;//编辑输出分支
export function useVideoEvent(_eventName: typeof vedioBranchEventName.viewAddPercentage, _callBack: (_data: VideoEventData6) => void): void;//新增进度条
export function useVideoEvent(_eventName: typeof vedioBranchEventName.percentageNodesDataUpdate, _callBack: (_data: VideoEventData7) => void): void;//进度条节点数据变更
export function useVideoEvent(_eventName: typeof vedioBranchEventName.windowResize, _callBack: (_data: VideoEventData8) => void): void;//窗口缩放
export function useVideoEvent(_eventName: typeof vedioBranchEventName.resetLogicNodePosition, _callBack: () => void): void;//复位逻辑节点位置
export function useVideoEvent(_eventName: string, _callBack: (_data: any) => void) { return useMyEvent(_eventName, _callBack) }

//视频事件发送 //函数重载
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.addNode, _data: VideoEventData1): void;//新增视频节点
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.videoNodesDataUpdate, _data: VideoEventData2): void;//视频节点数据变更
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.reFresh): void;//视频节点数据变更
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.closeNodesDataUpdate, _data: VideoEventData3): void;//关闭按钮节点数据变更
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.logicConditionDel, _data: VideoEventData4): void;//删除输出分支
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.logicConditionAdd, _data: string): void;//增加输出分支
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.conditionEdit, _data: VideoEventData5): void;//编辑输出分支
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.viewAddPercentage, _data: VideoEventData6): void;//新增进度条
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.percentageNodesDataUpdate, _data: VideoEventData7): void;//进度条节点数据变更
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.windowResize, _data: VideoEventData8): void;//窗口缩放
export function sendVideoEvent(_eventName: typeof vedioBranchEventName.resetLogicNodePosition): void;//复位逻辑节点位置
export function sendVideoEvent(_eventName: string, _data?: any) { sendMyEvent(_eventName, _data) }
/* eslint-enable no-redeclare */