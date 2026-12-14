import { BaseEdge, EdgeProps, getStraightPath } from "@xyflow/react"
import { CSSProperties, memo, useMemo } from "react"   

/**分支逻辑边 */
const ViewToLogicEdge = (props: EdgeProps) => {
    const {
        sourceX,
        sourceY,
        targetX,
        targetY,
        style = {},
        data,
        markerEnd } = props

    const [edgePath] = useMemo(() => getStraightPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
    }), [sourceX,
        sourceY,
        targetX,
        targetY,
    ])

    const style1: CSSProperties = useMemo(() => ({
        strokeWidth: 1,
        stroke: data?.isRoot ? '#79461D' : '#2B652B'
    }), [data?.isRoot])

    return <>
        <BaseEdge path={edgePath} markerEnd={markerEnd} style={{ ...style1, ...style }} />
    </>
}

export default memo(ViewToLogicEdge)