// 接受自定义事件

import { useEffect, useMemo, useRef } from "react"
import { createUuid } from "."

const eventObj: any = {}

export function useMyEvent(_eventName: string, _callBack: (_data: any) => void) {
    const id = useMemo(() => createUuid(), [])
    const eventNameRef = useRef(_eventName)
    const name = eventNameRef.current
    if (!eventObj[name]) {
        eventObj[name] = {}
    }
    eventObj[name][id] = _callBack
    // const init = useRef(false)
    useEffect(() => {
        // if (!init.current) {
        //     init.current = true
        //     return

        // }
        return () => {
            // eslint-disable-next-line react-hooks/exhaustive-deps
            const name = eventNameRef.current
            // console.log('删除事件', name, id)
            delete eventObj[name][id]
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
}
export const sendMyEvent = (eventName: string, data: any) => {
    if (eventObj[eventName]) {
        // console.log('发送自定义事件', eventName, data, eventObj[eventName])
        Object.values(eventObj[eventName]).forEach((fn: any) => {
            try {
                fn(data)
            } catch (e) {
                console.log('自定义事件错误', e)
            }
        })
    }
}
/**ui控制开始 */
export const uiControlStartEventName = 'uiControlStart'
/**ui控制结束 */
export const uiControlEndEventName = 'uiControlEnd'
/**使用素材 */
export const useMaterialEventName = 'useMaterial'
/**导出当前剧情 */
export const exportCurrentPlayBookEventName = 'exportCurrentPlayBook'
/**视频分支事件 */
export const vedioBranchEventName = {
    /**新增节点 */
    addNode: 'vAddNode',
    /**逻辑节点条件删除 */
    logicConditionDel: 'vlogicConditionDel',
    /**逻辑节点条件增加 */
    logicConditionAdd: 'vlogicConditionAdd',
    /**视频节点数据变更 */
    videoNodesDataUpdate: 'vVideoNodesDataUpdate',
    /**进度条节点数据变更 */
    percentageNodesDataUpdate: 'vPercentageNodesDataUpdate',
    /**关闭按钮节点数据变更 */
    closeNodesDataUpdate: 'vCloseNodesDataUpdate',
    /**新增进度条控件 */
    viewAddPercentage: 'vViewAddPercentage',
    /**连接线编辑 */
    conditionEdit: 'vConditionEdit',
    /**窗口缩放中 */
    windowResize: 'vWindowResize',
    /**复位逻辑节点位置 */
    resetLogicNodePosition: 'vResetLogicNodePosition',
    /**刷新 */
    reFresh: 'vReFresh'
} as const